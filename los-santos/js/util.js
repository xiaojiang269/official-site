/* util.js — 基础工具、几何合并、碰撞网格 */
(function () {
  const G = window.G || (window.G = {});

  G.U = {
    clamp(v, a, b) { return v < a ? a : v > b ? b : v; },
    lerp(a, b, t) { return a + (b - a) * t; },
    damp(a, b, lambda, dt) { return b + (a - b) * Math.exp(-lambda * dt); },
    rnd(a, b) { return a + Math.random() * (b - a); },
    pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; },
    sign(v) { return v < 0 ? -1 : 1; },
    wrapAngle(a) { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; },
    angleLerp(a, b, t) { return a + G.U.wrapAngle(b - a) * t; },
    money(n) {
      const neg = n < 0;
      n = Math.abs(Math.round(n));
      return (neg ? '-$' : '$') + n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    },
    /** mulberry32 可复现随机 */
    rng(seed) {
      let s = seed >>> 0;
      return function () {
        s = (s + 0x6D2B79F5) >>> 0;
        let t = s;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    },
    dist2(ax, az, bx, bz) { const dx = ax - bx, dz = az - bz; return dx * dx + dz * dz; }
  };

  /* 合并 BoxGeometry 列表（保留 group 材质索引），用于把整座城市压成少量 draw call */
  G.mergeGeos = function (geos) {
    let vCount = 0, iCount = 0;
    for (const g of geos) { vCount += g.attributes.position.count; iCount += g.index ? g.index.count : g.attributes.position.count; }
    const pos = new Float32Array(vCount * 3);
    const nor = new Float32Array(vCount * 3);
    const uv = new Float32Array(vCount * 2);
    const col = new Float32Array(vCount * 3);
    const idx = vCount > 65535 ? new Uint32Array(iCount) : new Uint16Array(iCount);
    let vo = 0, io = 0, vBase = 0;
    const merged = new THREE.BufferGeometry();
    let hasColor = false;
    for (const g of geos) if (g.attributes.color) hasColor = true;
    for (const g of geos) {
      const p = g.attributes.position, n = g.attributes.normal, t = g.attributes.uv;
      pos.set(p.array, vo * 3);
      nor.set(n.array, vo * 3);
      uv.set(t.array, vo * 2);
      if (hasColor) {
        const c = g.attributes.color;
        for (let i = 0; i < p.count; i++) {
          if (c) { col[(vo + i) * 3] = c.getX(i); col[(vo + i) * 3 + 1] = c.getY(i); col[(vo + i) * 3 + 2] = c.getZ(i); }
          else { col[(vo + i) * 3] = 1; col[(vo + i) * 3 + 1] = 1; col[(vo + i) * 3 + 2] = 1; }
        }
      }
      const gi = g.index ? g.index.array : null;
      const cnt = gi ? gi.length : p.count;
      for (let i = 0; i < cnt; i++) idx[io + i] = (gi ? gi[i] : i) + vBase;
      const groups = g.groups && g.groups.length ? g.groups : [{ start: 0, count: cnt, materialIndex: 0 }];
      for (const gr of groups) merged.addGroup(io + gr.start, gr.count, gr.materialIndex);
      io += cnt; vo += p.count; vBase += p.count;
    }
    merged.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    merged.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    merged.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    if (hasColor) merged.setAttribute('color', new THREE.BufferAttribute(col, 3));
    merged.setIndex(new THREE.BufferAttribute(idx, 1));
    merged.computeBoundingSphere();
    return merged;
  };

  /* 让 box 的 UV 按真实尺寸平铺，保证窗户大小一致 */
  G.scaleBoxUV = function (geo, w, h, d, unit) {
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      const face = Math.floor(i / 4);
      let su = 1, sv = 1;
      if (face === 0 || face === 1) { su = d / unit; sv = h / unit; }      // ±X
      else if (face === 2 || face === 3) { su = w / unit; sv = d / unit; } // ±Y 顶/底
      else { su = w / unit; sv = h / unit; }                               // ±Z
      uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv);
    }
    uv.needsUpdate = true;
    return geo;
  };

  /* 碰撞网格：建筑等静态 AABB，按 24 单位分桶 */
  G.ColliderGrid = function (cell) {
    this.cell = cell || 24;
    this.buckets = new Map();
    this.all = [];
  };
  G.ColliderGrid.prototype.key = function (cx, cz) { return cx + ',' + cz; };
  G.ColliderGrid.prototype.add = function (minX, minZ, maxX, maxZ, minY, maxY, meta) {
    const b = { minX, minZ, maxX, maxZ, minY: minY || 0, maxY: maxY || 99, meta: meta || null, id: this.all.length };
    this.all.push(b);
    const c = this.cell;
    for (let x = Math.floor(minX / c); x <= Math.floor(maxX / c); x++) {
      for (let z = Math.floor(minZ / c); z <= Math.floor(maxZ / c); z++) {
        const k = this.key(x, z);
        let arr = this.buckets.get(k);
        if (!arr) { arr = []; this.buckets.set(k, arr); }
        arr.push(b);
      }
    }
    return b;
  };
  G.ColliderGrid.prototype.query = function (x, z, r) {
    const c = this.cell, out = [];
    const x0 = Math.floor((x - r) / c), x1 = Math.floor((x + r) / c);
    const z0 = Math.floor((z - r) / c), z1 = Math.floor((z + r) / c);
    for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) {
      const arr = this.buckets.get(this.key(i, j));
      if (!arr) continue;
      for (const b of arr) if (out.indexOf(b) === -1) out.push(b);
    }
    return out;
  };
  /* 圆形体推出建筑；返回是否发生碰撞 */
  G.ColliderGrid.prototype.resolve = function (obj, x, z, r) {
    const bs = this.query(x, z, r + 1), hit = [];
    for (const b of bs) {
      const cx = G.U.clamp(x, b.minX, b.maxX), cz = G.U.clamp(z, b.minZ, b.maxZ);
      const dx = x - cx, dz = z - cz, d2 = dx * dx + dz * dz;
      if (d2 < r * r) {
        const d = Math.sqrt(d2) || 0.0001;
        const push = r - d;
        const nx = dx / d, nz = dz / d;
        obj.x += nx * push; obj.z += nz * push;
        hit.push({ n: { x: nx, z: nz }, push, box: b });
      }
    }
    return hit;
  };

  /* 简易对象池 */
  G.Pool = function (make, reset) {
    this.make = make; this.reset = reset; this.free = [];
  };
  G.Pool.prototype.get = function () { const o = this.free.pop() || this.make(); return o; };
  G.Pool.prototype.put = function (o) { if (this.reset) this.reset(o); this.free.push(o); };
})();
