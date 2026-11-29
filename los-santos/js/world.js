(function () {
const G = window.G;
const U = G.U;
const CELL = 132;
const ROAD = 22;
const BLOCK = CELL - ROAD;
const B = 4;
const HALF = B * CELL;
const GROUND = 800;
const SIDEWALK = 3.2;
const NAMES_A = ['NEON ROW', 'OCEAN DRIVE', 'PALM AVENUE', 'CORAL WAY', 'MARINA', 'DOWNTOWN', 'SUNSET STRIP', 'SEABREEZE'];
const NAMES_B = ['BLVD', 'AVE', 'ST', 'DR'];
G.World = class {
constructor(scene, renderer) {
this.scene = scene;
this.renderer = renderer;
this.colliders = new G.ColliderGrid(24);
this.blocks = [];
this.cell = CELL; this.road = ROAD; this.half = HALF;
this.start = { x: 9.5, z: 150, heading: Math.PI };
this.sunDir = new THREE.Vector3(0.62, 0.22, 0.46).normalize();
}
roadNames(x, z) {
const ix = Math.round(x / CELL), iz = Math.round(z / CELL);
let idx = ((Math.abs(ix) * 7 + Math.abs(iz) * 3) % 8);
return NAMES_A[idx] + ' ' + NAMES_B[(Math.abs(ix + iz)) % 4];
}
makeGroundTexture() {
const S = 3072;
const c = document.createElement('canvas');
c.width = c.height = S;
const ctx = c.getContext('2d');
const px = (v) => (v + GROUND) / (GROUND * 2) * S;
const sc = S / (GROUND * 2);
ctx.fillStyle = '#6f6a4f';
ctx.fillRect(0, 0, S, S);
for (let i = 0; i < 30000; i++) {
const a = Math.random() * 0.12;
ctx.fillStyle = Math.random() > 0.5 ? 'rgba(120,118,90,' + a + ')' : 'rgba(70,66,46,' + a + ')';
ctx.fillRect(Math.random() * S, Math.random() * S, 2 + Math.random() * 6, 2 + Math.random() * 6);
}
const beachX = px(430);
const sandGrad = ctx.createLinearGradient(beachX - 40 * sc, 0, S, 0);
sandGrad.addColorStop(0, '#8b8163');
sandGrad.addColorStop(0.25, '#d9c9a2');
sandGrad.addColorStop(1, '#e2d3ad');
ctx.fillStyle = sandGrad;
ctx.fillRect(beachX, 0, S - beachX, S);
const rnd = U.rng(20261021);
for (let bx = -B; bx < B; bx++) {
for (let bz = -B; bz < B; bz++) {
const cx = (bx + 0.5) * CELL, cz = (bz + 0.5) * CELL;
const inner = px(cx - BLOCK / 2), innerY = px(cz - BLOCK / 2);
const w = BLOCK * sc;
const near = Math.abs(cx) + Math.abs(cz);
let type;
if (near < 2.2 * CELL) type = rnd() > 0.25 ? 'downtown' : 'park';
else if (near < 3.2 * CELL) type = rnd() > 0.55 ? 'midrise' : 'residential';
else type = rnd() > 0.55 ? 'residential' : (rnd() > 0.4 ? 'industrial' : 'parking');
if (cx > 340) type = rnd() > 0.5 ? 'residential' : 'park';
this.blocks.push({ bx, bz, cx, cz, type, inner });
ctx.fillStyle = '#d3c9b6';
ctx.fillRect(inner - SIDEWALK * sc, innerY - SIDEWALK * sc, w + SIDEWALK * 2 * sc, w + SIDEWALK * 2 * sc);
if (type === 'park') {
ctx.fillStyle = '#3f7a45';
ctx.fillRect(inner, innerY, w, w);
for (let i = 0; i < 160; i++) {
ctx.fillStyle = 'rgba(' + (60 + Math.random() * 40) + ',' + (90 + Math.random() * 50) + ',50,.5)';
ctx.fillRect(inner + Math.random() * w, innerY + Math.random() * w, 3, 3);
}
if (rnd() > 0.4) {
ctx.fillStyle = '#8d8a80';
ctx.fillRect(inner + w * 0.45, innerY, w * 0.1, w);
ctx.fillRect(inner, innerY + w * 0.45, w, w * 0.1);
}
} else if (type === 'parking') {
ctx.fillStyle = '#4a4a49';
ctx.fillRect(inner, innerY, w, w);
ctx.strokeStyle = 'rgba(230,230,210,.55)';
ctx.lineWidth = Math.max(1, 0.16 * sc);
for (let i = 1; i < 6; i++) {
ctx.beginPath();
ctx.moveTo(inner + i * w / 6, innerY + w * 0.12);
ctx.lineTo(inner + i * w / 6, innerY + w * 0.47);
ctx.stroke();
ctx.beginPath();
ctx.moveTo(inner + i * w / 6, innerY + w * 0.53);
ctx.lineTo(inner + i * w / 6, innerY + w * 0.88);
ctx.stroke();
}
} else if (type === 'industrial') {
ctx.fillStyle = '#64615a';
ctx.fillRect(inner, innerY, w, w);
for (let i = 0; i < 70; i++) {
ctx.fillStyle = 'rgba(30,30,28,.25)';
ctx.fillRect(inner + Math.random() * w, innerY + Math.random() * w, 6 + Math.random() * 20, 2);
}
} else {
ctx.fillStyle = '#8f8578';
ctx.fillRect(inner, innerY, w, w);
}
}
}
for (let k = -B; k <= B; k++) {
const r0 = px(k * CELL - ROAD / 2), r1 = px(k * CELL + ROAD / 2);
ctx.fillStyle = '#34383b';
ctx.fillRect(r0, 0, r1 - r0, S);
ctx.fillRect(0, r0, S, r1 - r0);
}
ctx.save();
ctx.globalAlpha = 0.5;
for (let i = 0; i < 40000; i++) {
ctx.fillStyle = Math.random() > 0.5 ? 'rgba(90,92,90,.3)' : 'rgba(20,20,20,.3)';
ctx.fillRect(Math.random() * S, Math.random() * S, 2, 2);
}
ctx.restore();
const tex = new THREE.CanvasTexture(c);
tex.encoding = THREE.sRGBEncoding;
tex.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
return tex;
}
buildBuildings() {
const rnd = U.rng(777001);
const facadeGeos = [[], []], glassGeos = [], roofGeos = [], detailGeos = [];
const paint = (geo, r, g, b) => {
const n = geo.attributes.position.count;
const arr = new Float32Array(n * 3);
for (let i = 0; i < n; i++) { arr[i * 3] = r; arr[i * 3 + 1] = g; arr[i * 3 + 2] = b; }
geo.setAttribute('color', new THREE.BufferAttribute(arr, 3));
};
const TINTS = [
[1.0, 0.93, 0.94], [0.98, 0.88, 0.8], [0.86, 0.95, 0.9],
[0.93, 0.87, 1.0], [0.98, 0.96, 0.88], [0.86, 0.92, 0.99],
[0.99, 0.9, 0.86], [0.9, 0.9, 0.86]
];
const pushBuilding = (cx, cz, w, d, h, glass) => {
const geo = new THREE.BoxGeometry(w, h, d);
const tint = TINTS[Math.floor(rnd() * TINTS.length)];
paint(geo, tint[0] * (0.95 + rnd() * 0.1), tint[1] * (0.95 + rnd() * 0.1), tint[2] * (0.95 + rnd() * 0.1));
G.scaleBoxUV(geo, w, h, d, 16);
geo.translate(cx, h / 2, cz);
for (let gi = 0; gi < geo.groups.length; gi++) {
geo.groups[gi].materialIndex = (gi === 2 || gi === 3) ? 1 : 0;
}
if (glass) glassGeos.push(geo); else facadeGeos[rnd() > 0.72 ? 1 : 0].push(geo);
if (h > 12) {
const bays = Math.min(9, Math.max(2, Math.round(h / 7)));
for (let i = 1; i < bays; i++) {
const ly = (h / bays) * i, lw = w + 0.34, ld = d + 0.34;
const s1 = new THREE.BoxGeometry(lw, 0.22, 0.52);
paint(s1, 0.72, 0.70, 0.66);
s1.translate(cx, ly, cz + d / 2 + 0.05);
detailGeos.push(s1);
const s2 = new THREE.BoxGeometry(lw, 0.22, 0.52);
paint(s2, 0.72, 0.70, 0.66);
s2.translate(cx, ly, cz - d / 2 - 0.05);
detailGeos.push(s2);
if (i % 2 === 0) {
const s3 = new THREE.BoxGeometry(0.52, 0.22, ld);
paint(s3, 0.68, 0.66, 0.62);
s3.translate(cx + w / 2 + 0.05, ly, cz);
detailGeos.push(s3);
const s4 = new THREE.BoxGeometry(0.52, 0.22, ld);
paint(s4, 0.68, 0.66, 0.62);
s4.translate(cx - w / 2 - 0.05, ly, cz);
detailGeos.push(s4);
}
}
const cap = new THREE.BoxGeometry(w + 0.6, 0.4, d + 0.6);
paint(cap, 0.62, 0.60, 0.56);
cap.translate(cx, h - 0.2, cz);
detailGeos.push(cap);
}
this.colliders.add(cx - w / 2, cz - d / 2, cx + w / 2, cz + d / 2, 0, h, 'building');
let topH = h;
if (h > 40 && rnd() > 0.18) {
const shrink = 0.66 + rnd() * 0.12;
const tw = w * shrink, td = d * shrink, th = 5 + rnd() * 11;
const tgeo = new THREE.BoxGeometry(tw, th, td);
paint(tgeo, tint[0] * 1.02, tint[1] * 1.02, tint[2] * 1.02);
G.scaleBoxUV(tgeo, tw, th, td, 16);
tgeo.translate(cx, h + th / 2, cz);
for (let gi = 0; gi < tgeo.groups.length; gi++) tgeo.groups[gi].materialIndex = (gi === 2 || gi === 3) ? 1 : 0;
if (glass) glassGeos.push(tgeo); else facadeGeos[0].push(tgeo);
topH = h + th;
if (topH > 96 && rnd() > 0.4) {
const s2 = 0.6 + rnd() * 0.14;
const w2 = tw * s2, d2 = td * s2, h2 = 4 + rnd() * 10;
const g2 = new THREE.BoxGeometry(w2, h2, d2);
paint(g2, tint[0] * 1.04, tint[1] * 1.04, tint[2] * 1.04);
G.scaleBoxUV(g2, w2, h2, d2, 16);
g2.translate(cx, topH + h2 / 2, cz);
for (let gi = 0; gi < g2.groups.length; gi++) g2.groups[gi].materialIndex = (gi === 2 || gi === 3) ? 1 : 0;
if (glass) glassGeos.push(g2); else facadeGeos[0].push(g2);
topH += h2;
}
if (rnd() > 0.55) {
const ah = 4 + rnd() * 7;
const ant = new THREE.CylinderGeometry(0.12, 0.2, ah, 6);
paint(ant, 0.5, 0.5, 0.52);
ant.translate(cx, topH + ah / 2, cz);
for (let gi = 0; gi < ant.groups.length; gi++) ant.groups[gi].materialIndex = 1;
roofGeos.push(ant);
}
}
const units = 1 + Math.floor(rnd() * 3);
for (let i = 0; i < units; i++) {
const uw = Math.min(w * 0.3, 3 + rnd() * 5), ud = Math.min(d * 0.3, 3 + rnd() * 5), uh = 0.6 + rnd() * 1.6;
const u = new THREE.BoxGeometry(uw, uh, ud);
paint(u, 0.62, 0.6, 0.57);
u.translate(cx + (rnd() - 0.5) * (w - uw - 2), h + uh / 2, cz + (rnd() - 0.5) * (d - ud - 2));
for (let gi = 0; gi < u.groups.length; gi++) u.groups[gi].materialIndex = 1;
roofGeos.push(u);
}
if (h < 40 && rnd() > 0.6) {
const tw = 1.8 + rnd() * 1.2;
const tank = new THREE.CylinderGeometry(tw, tw, 2.6 + rnd() * 1.4, 10);
paint(tank, 0.72, 0.55, 0.42);
tank.translate(cx + (rnd() - 0.5) * (w * 0.5), topH + 1.9, cz + (rnd() - 0.5) * (d * 0.5));
for (let gi = 0; gi < tank.groups.length; gi++) tank.groups[gi].materialIndex = 1;
roofGeos.push(tank);
}
};
for (const blk of this.blocks) {
const inner = BLOCK - 12;
const half = inner / 2;
if (blk.type === 'park' || blk.type === 'parking') continue;
if (blk.type === 'downtown') {
const split = rnd() > 0.45 ? 2 : 1;
for (let i = 0; i < split; i++) {
for (let j = 0; j < split; j++) {
const lw = inner / split - 6, ld = inner / split - 6;
const off = split === 2 ? inner / 4 : 0;
const cx = blk.cx + (split === 2 ? (i ? off : -off) : 0);
const cz = blk.cz + (split === 2 ? (j ? off : -off) : 0);
const h = 66 + rnd() * 96;
pushBuilding(cx, cz, lw, ld, h, rnd() > 0.45);
}
}
} else if (blk.type === 'midrise') {
const n = 2 + Math.floor(rnd() * 2);
for (let i = 0; i < n; i++) {
const w = 18 + rnd() * 14, d = 18 + rnd() * 14;
const cx = blk.cx + (rnd() - 0.5) * (inner - w), cz = blk.cz + (rnd() - 0.5) * (inner - d);
pushBuilding(cx, cz, w, d, 16 + rnd() * 26, rnd() > 0.7);
}
} else if (blk.type === 'industrial') {
const n = 1 + Math.floor(rnd() * 2);
for (let i = 0; i < n; i++) {
const w = 28 + rnd() * 26, d = 24 + rnd() * 30;
const cx = blk.cx + (rnd() - 0.5) * (inner - w) * 0.8;
const cz = blk.cz + (rnd() - 0.5) * (inner - d) * 0.8;
pushBuilding(cx, cz, w, d, 9 + rnd() * 9, false);
}
} else {
const cols = 3, rows = 3;
for (let i = 0; i < cols; i++) {
for (let j = 0; j < rows; j++) {
if (rnd() > 0.86) continue;
const w = 12 + rnd() * 6, d = 12 + rnd() * 6;
const cx = blk.cx - half + (i + 0.5) * (inner / cols) + (rnd() - 0.5) * 2;
const cz = blk.cz - half + (j + 0.5) * (inner / rows) + (rnd() - 0.5) * 2;
pushBuilding(cx, cz, w, d, 7 + rnd() * 9, false);
}
}
}
}
const facadeTex = G.Tex.facade(2026, 'wall');
const brickTex = G.Tex.facade(4411, 'brick');
const glassTex = G.Tex.facade(8801, 'glass');
glassTex.repeat.set(1, 1);
const roofTex = G.Tex.concrete('#6f6a61', 33);
const mkMat = (map, tint, rough, metal) => new THREE.MeshStandardMaterial({
map, color: tint, roughness: rough, metalness: metal, envMapIntensity: 0.6,
vertexColors: true
});
const mats = [
mkMat(facadeTex, 0xffffff, 0.86, 0.04),
mkMat(brickTex, 0xdcd0c6, 0.9, 0.03),
mkMat(roofTex, 0x8f8a80, 0.95, 0.02),
mkMat(glassTex, 0xdff0f8, 0.28, 0.5)
];
const addMesh = (geos, matIndexArr) => {
if (!geos.length) return null;
const merged = G.mergeGeos(geos);
const mesh = new THREE.Mesh(merged, matIndexArr);
mesh.castShadow = true; mesh.receiveShadow = true;
mesh.matrixAutoUpdate = false;
this.scene.add(mesh);
return mesh;
};
addMesh(facadeGeos[0], [mats[0], mats[2]]);
addMesh(facadeGeos[1], [mats[1], mats[2]]);
addMesh(glassGeos, [mats[3], mats[2]]);
addMesh(roofGeos, [mats[2], mats[2]]);
if (detailGeos.length) addMesh(detailGeos, [mats[2], mats[2]]);
this.buildingCount = facadeGeos[0].length + facadeGeos[1].length + glassGeos.length;
}
buildStreet() {
const TS = G.Tex;
if (!TS._roadSet) TS._roadSet = TS.roadSet();
if (!TS._paverSet) TS._paverSet = TS.paverSet();
const road = TS._roadSet, pav = TS._paverSet;
const GRID = HALF * 2 + ROAD;
road.map.repeat.set(GRID / 9, GRID / 9);
road.normalMap.repeat.copy(road.map.repeat);
const roadMat = new THREE.MeshStandardMaterial({
map: road.map, normalMap: road.normalMap,
normalScale: new THREE.Vector2(0.6, 0.6),
roughness: 0.8, metalness: 0.1
});
const deck = new THREE.Mesh(new THREE.PlaneGeometry(GRID, GRID), roadMat);
deck.rotation.x = -Math.PI / 2;
deck.receiveShadow = true;
this.scene.add(deck);
const pw = BLOCK + SIDEWALK * 2, H = 0.13;
pav.map.repeat.set(1, 1); pav.normalMap.repeat.set(1, 1);
const paverMat = new THREE.MeshStandardMaterial({
map: pav.map, normalMap: pav.normalMap,
normalScale: new THREE.Vector2(0.5, 0.5), roughness: 0.88, metalness: 0.03
});
const curbMat = new THREE.MeshStandardMaterial({ color: 0xb4ada1, roughness: 0.92, metalness: 0 });
const blockMat = [curbMat, curbMat, paverMat, curbMat, curbMat, curbMat];
const grassTex = G.Tex.grass();
grassTex.repeat.set(1, 1);
const grassMat = new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.96, metalness: 0 });
const lotMat = new THREE.MeshStandardMaterial({ map: road.map, roughness: 0.88, metalness: 0.06, color: 0x9a9a9a });
const yardTex = G.Tex.concrete('#938b7f');
const yardMat = new THREE.MeshStandardMaterial({ map: yardTex, roughness: 0.94, metalness: 0.02 });
const scaleUV = (geo, w, h, unit) => {
const uv = geo.attributes.uv;
for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / unit, uv.getY(i) * h / unit);
return geo;
};
this.blocks.forEach((b) => {
const box = new THREE.BoxGeometry(pw, H * 2, pw);
G.scaleBoxUV(box, pw, H * 2, pw, 4);
const slab = new THREE.Mesh(box, blockMat);
slab.position.set(b.cx, 0, b.cz);
slab.receiveShadow = true; slab.castShadow = false;
this.scene.add(slab);
const inner = BLOCK - SIDEWALK * 2;
if (b.type === 'park') {
const pg = scaleUV(new THREE.PlaneGeometry(inner, inner), inner, inner, 4);
const pm = new THREE.Mesh(pg, grassMat);
pm.rotation.x = -Math.PI / 2;
pm.position.set(b.cx, H + 0.004, b.cz);
pm.receiveShadow = true;
this.scene.add(pm);
} else if (b.type === 'parking') {
const pg = scaleUV(new THREE.PlaneGeometry(inner, inner), inner, inner, 9);
const pm = new THREE.Mesh(pg, lotMat);
pm.rotation.x = -Math.PI / 2;
pm.position.set(b.cx, H + 0.004, b.cz);
pm.receiveShadow = true;
this.scene.add(pm);
} else if (b.type === 'residential' || b.type === 'industrial') {
const pg = scaleUV(new THREE.PlaneGeometry(inner, inner), inner, inner, 6);
const pm = new THREE.Mesh(pg, yardMat);
pm.rotation.x = -Math.PI / 2;
pm.position.set(b.cx, H + 0.004, b.cz);
pm.receiveShadow = true;
this.scene.add(pm);
}
});
}
buildMarkings() {
const white = [], yellow = [], Y = 0.03;
const quad = (arr, x0, z0, x1, z1) => {
arr.push(x0, Y, z0, x1, Y, z1, x1, Y, z0);
arr.push(x0, Y, z0, x0, Y, z1, x1, Y, z1);
};
const segs = (fn) => {
for (let k = -B; k <= B; k++) {
for (let a = -B; a < B; a++) fn(k * CELL, a * CELL + ROAD / 2 + 2.2, (a + 1) * CELL - ROAD / 2 - 2.2);
}
};
segs((c, t0, t1) => {
for (let t = t0; t < t1 - 2; t += 13) {
const len = Math.min(6.5, t1 - t);
quad(yellow, c - 0.16, t, c + 0.16, t + len);
quad(yellow, t, c - 0.16, t + len, c + 0.16);
}
});
[-5.5, 5.5].forEach((o) => segs((c, t0, t1) => {
for (let t = t0; t < t1 - 2; t += 13) {
const len = Math.min(3.4, t1 - t);
quad(white, c + o - 0.11, t, c + o + 0.11, t + len);
quad(white, t, c + o - 0.11, t + len, c + o + 0.11);
}
}));
const band = 3.3, half = ROAD / 2;
for (let ix = -B; ix <= B; ix++) {
for (let iz = -B; iz <= B; iz++) {
const cx = ix * CELL, cz = iz * CELL;
for (let t = -half + 0.9; t < half - 0.6; t += 1.25) {
quad(white, cx + t, cz - half, cx + t + 0.62, cz - half + band);
quad(white, cx + t, cz + half - band, cx + t + 0.62, cz + half);
quad(white, cx - half, cz + t, cx - half + band, cz + t + 0.62);
quad(white, cx + half - band, cz + t, cx + half, cz + t + 0.62);
}
}
}
const mk = (arr, color) => {
const g = new THREE.BufferGeometry();
g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3));
g.computeVertexNormals();
const m = new THREE.MeshStandardMaterial({
color, roughness: 0.72, metalness: 0, side: THREE.DoubleSide,
polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2
});
const mesh = new THREE.Mesh(g, m);
mesh.receiveShadow = false;
this.scene.add(mesh);
};
if (white.length) mk(white, 0xf4f4ee);
if (yellow.length) mk(yellow, 0xf2ce72);
}
buildEnvironment() {
const groundTex = this.makeGroundTexture();
const g = new THREE.Mesh(
new THREE.PlaneGeometry(GROUND * 2, GROUND * 2, 1, 1),
new THREE.MeshStandardMaterial({ map: groundTex, roughness: 1, metalness: 0 })
);
g.rotation.x = -Math.PI / 2;
g.position.y = -0.10;
g.receiveShadow = true;
this.scene.add(g);
this.ground = g;
this.buildStreet();
this.buildMarkings();
const waterMat = new THREE.MeshStandardMaterial({
color: 0x1d8fa8, roughness: 0.12, metalness: 0.55, transparent: true, opacity: 0.92
});
const water = new THREE.Mesh(new THREE.PlaneGeometry(1400, 2200, 1, 1), waterMat);
water.rotation.x = -Math.PI / 2;
water.position.set(1000, -1.1, 0);
this.scene.add(water);
this.water = water;
const skyGeo = new THREE.SphereGeometry(2000, 32, 16);
const skyMat = new THREE.ShaderMaterial({
side: THREE.BackSide, depthWrite: false, fog: false,
uniforms: {
top: { value: new THREE.Color(0x17325c) },
mid: { value: new THREE.Color(0x4a78a8) },
bot: { value: new THREE.Color(0xd9b494) },
sunDir: { value: this.sunDir.clone() },
uTime: { value: 0 }
},
vertexShader: `varying vec3 vW; void main(){ vW = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
fragmentShader: `
uniform vec3 top; uniform vec3 mid; uniform vec3 bot; uniform vec3 sunDir; uniform float uTime;
varying vec3 vW;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vnoise(vec2 p){
vec2 i = floor(p), f = fract(p);
f = f * f * (3.0 - 2.0 * f);
float a = hash(i), b = hash(i + vec2(1.0, 0.0));
float c = hash(i + vec2(0.0, 1.0)), d = hash(i + vec2(1.0, 1.0));
return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}
float fbm(vec2 p){
float s = 0.0, a = 0.5;
for (int i = 0; i < 5; i++) { s += a * vnoise(p); p *= 2.03; a *= 0.5; }
return s;
}
void main(){
float h = clamp(vW.y * 0.5 + 0.5, 0.0, 1.0);
vec3 col = mix(bot, mid, smoothstep(0.16, 0.44, h));
col = mix(col, top, smoothstep(0.40, 0.92, h));
float sun = pow(max(dot(normalize(vW), normalize(sunDir)), 0.0), 48.0);
col += vec3(1.0, 0.72, 0.42) * sun * 0.9;
float halo = pow(max(dot(normalize(vW), normalize(sunDir)), 0.0), 6.0);
col += vec3(1.0, 0.6, 0.3) * halo * 0.18;
float hy = vW.y;
if (hy > 0.015) {
vec2 uv = vW.xz / (hy + 0.34) * 0.8;
uv.x += uTime;
uv.y += uTime * 0.35;
float f = fbm(uv * 1.5 + 3.2);
float cov = smoothstep(0.46, 0.78, f) * smoothstep(0.015, 0.26, hy);
float lit = 0.55 + 0.45 * smoothstep(0.5, 0.92, f);
vec3 cloudCol = mix(vec3(0.60, 0.58, 0.64), vec3(1.0, 0.94, 0.87), lit);
float cs = pow(max(dot(normalize(vW), normalize(sunDir)), 0.0), 10.0);
cloudCol += vec3(1.0, 0.72, 0.44) * cs * 0.55;
col = mix(col, cloudCol, cov * 0.7);
}
gl_FragColor = vec4(col, 1.0);
}`
});
this.sky = new THREE.Mesh(skyGeo, skyMat);
this.scene.add(this.sky);
const hillMat = new THREE.MeshStandardMaterial({ color: 0x9aa8ad, roughness: 1, flatShading: true });
for (let i = 0; i < 10; i++) {
const a = (i / 10) * Math.PI * 2 + 0.3;
const r = 1560 + Math.random() * 260;
const con = new THREE.Mesh(new THREE.ConeGeometry(320 + Math.random() * 220, 70 + Math.random() * 90, 11, 1), hillMat);
con.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
con.rotation.y = Math.random() * 3;
this.scene.add(con);
}
}
buildLights() {
const hemi = new THREE.HemisphereLight(0xa8c4ff, 0x8a5f6a, 0.38);
this.scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffb072, 1.02);
sun.position.copy(this.sunDir).multiplyScalar(260);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
const d = 130;
sun.shadow.camera.left = -d; sun.shadow.camera.right = d;
sun.shadow.camera.top = d; sun.shadow.camera.bottom = -d;
sun.shadow.camera.near = 1; sun.shadow.camera.far = 900;
sun.shadow.bias = -0.0012;
sun.shadow.normalBias = 0.6;
this.scene.add(sun);
this.scene.add(sun.target);
this.sun = sun;
const amb = new THREE.AmbientLight(0xffc9d2, 0.1);
this.scene.add(amb);
this.scene.fog = new THREE.Fog(0xcdbdb0, 520, 1750);
}
updateSun(pos) {
if (!this.sun) return;
this.sun.position.set(pos.x + this.sunDir.x * 260, this.sunDir.y * 260, pos.z + this.sunDir.z * 260);
this.sun.target.position.set(pos.x, 0, pos.z);
this.sun.target.updateMatrixWorld();
if (this.sky && this.sky.material.uniforms.uTime) {
this.sky.material.uniforms.uTime.value = performance.now() * 0.00003;
}
}
buildAll(onStep) {
const steps = [
['生成路网与地面贴图', () => this.buildEnvironment()],
['构筑街区与建筑体块', () => this.buildBuildings()],
['计算城市光影', () => this.buildLights()],
['布置街灯、植被与广告牌', () => G.Props.build(this.scene, this)]
];
for (const [text, fn] of steps) {
if (onStep) onStep(text);
fn();
}
}
};
G.WORLD_CONST = { CELL, ROAD, BLOCK, HALF, B };
})();
