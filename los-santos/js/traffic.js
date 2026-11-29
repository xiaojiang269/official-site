/* traffic.js — 环境车辆与行人 */
(function () {
  const G = window.G;
  const U = G.U;
  const C = G.WORLD_CONST;

  const COLORS = [0xb43a2f, 0x2c4a6e, 0xd7d2c4, 0x22262b, 0x5f7a46, 0x8d6b34, 0x6b6f72, 0xc9b98d, 0x3f3a52, 0x9c3f46];

  function desiredHeading(st) {
    if (st.axis === 'x') return st.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
    return st.dir > 0 ? 0 : Math.PI;
  }
  function laneCoord(st) {
    return st.axis === 'x' ? st.roadCoord + st.laneOff : st.roadCoord - st.laneOff;
  }
  function resetTravel(v, st) {
    const along = st.axis === 'x' ? v.x : v.z;
    const nextC = st.dir > 0
      ? Math.ceil((along + 0.8) / C.CELL) * C.CELL
      : Math.floor((along - 0.8) / C.CELL) * C.CELL;
    st.nextCoord = nextC;
    st.travel = Math.abs(nextC - along);
  }

  G.Traffic = class {
    constructor(scene, world, count) {
      this.scene = scene;
      this.world = world;
      this.cars = [];
      this.peds = [];
      count = count || 10;
      const rnd = U.rng(55190);

      for (let i = 0; i < count; i++) {
        const type = ['sedan', 'sedan', 'sports', 'suv', 'sedan'][Math.floor(rnd() * 5)];
        const axis = rnd() > 0.5 ? 'x' : 'z';
        const dir = rnd() > 0.5 ? 1 : -1;
        const roadIdx = Math.floor(rnd() * (C.B * 2 + 1)) - C.B;
        const coord = roadIdx * C.CELL;
        const along = (rnd() * 2 - 1) * (C.HALF - 60);
        const v = new G.Vehicle(scene, { type, color: COLORS[Math.floor(rnd() * COLORS.length)] });
        const st = { axis, dir, roadCoord: coord, laneOff: 5.4 * dir, cruise: 16 + rnd() * 12, turnLock: 0, rnd };
        v.aiState = st;
        if (axis === 'x') v.placeAt(along, coord + st.laneOff, desiredHeading(st));
        else v.placeAt(coord - st.laneOff, along, desiredHeading(st));
        resetTravel(v, st);
        this.cars.push(v);
      }

      const pedCount = 12;
      for (let i = 0; i < pedCount; i++) {
        const ch = new G.Character(scene, {
          skin: [0xc08a63, 0x8d5f42, 0xe0b48f, 0x6d4630][Math.floor(rnd() * 4)],
          shirt: [0x2d4a63, 0x7a3a3a, 0x3d6b52, 0x8a7a3a, 0x555a63][Math.floor(rnd() * 5)],
          pants: [0x27303a, 0x3b3b3b, 0x2c3b2c][Math.floor(rnd() * 3)]
        });
        const bIdx = Math.floor(rnd() * (C.B * 2 + 1)) - C.B;
        const walkY = bIdx * C.CELL + (rnd() > 0.5 ? 1 : -1) * (C.BLOCK / 2 + 1.6);
        const walkX = bIdx * C.CELL + (rnd() > 0.5 ? 1 : -1) * (C.BLOCK / 2 + 1.6);
        const ax = rnd() > 0.5 ? 'x' : 'z';
        if (ax === 'x') ch.setPos((rnd() * 2 - 1) * (C.HALF - 20), walkY);
        else ch.setPos(walkX, (rnd() * 2 - 1) * (C.HALF - 20));
        ch.setHeading(rnd() * 6.28);
        ch.animate(0, 0, false);
        this.peds.push({ ch, speed: 1.2 + rnd() * 0.9, dir: rnd() > 0.5 ? 1 : -1, ax, lane: ax === 'x' ? walkY : walkX });
      }
    }

    update(dt, colliders, player) {
      for (const v of this.cars) {
        const st = v.aiState;

        const lane = laneCoord(st);
        const lateralErr = st.axis === 'x' ? lane - v.z : lane - v.x;
        const desired = desiredHeading(st);
        const err = U.wrapAngle(desired - v.heading);
        const ctrl = { steer: 0, throttle: 0.45, handbrake: false };
        ctrl.steer = U.clamp(err * 2.0 + lateralErr * 0.45 * (st.dir > 0 ? 1 : -1), -1, 1);
        if (Math.abs(v.forwardSpeed) > st.cruise) ctrl.throttle = 0;
        if (Math.abs(err) > 0.45) ctrl.throttle = 0.2;

        const fx = Math.sin(v.heading), fz = Math.cos(v.heading);
        if (player) {
          const dx = player.x - v.x, dz = player.z - v.z;
          const ahead = dx * fx + dz * fz;
          const side = Math.abs(dx * Math.cos(v.heading) - dz * Math.sin(v.heading));
          if (ahead > 2 && ahead < 11 && side < 2.5) { ctrl.throttle = -0.55; ctrl.handbrake = true; }
        }
        for (const o of this.cars) {
          if (o === v) continue;
          const dx = o.x - v.x, dz = o.z - v.z;
          const ahead = dx * fx + dz * fz;
          if (ahead > 2 && ahead < 9 && Math.abs(dx * Math.cos(v.heading) - dz * Math.sin(v.heading)) < 2.2) ctrl.throttle = -0.35;
        }

        v.update(dt, ctrl, colliders, this.world);

        st.turnLock = Math.max(0, st.turnLock - dt);
        st.travel -= Math.abs(v.forwardSpeed) * dt;
        if (st.travel <= 0 && st.turnLock === 0) {
          const atIntersection = st.nextCoord;
          if (st.axis === 'x') v.x = atIntersection; else v.z = atIntersection;

          const r = st.rnd();
          let newAxis = st.axis, newDir = st.dir;
          if (r < 0.62) {
          } else if (r < 0.84) {
            newAxis = st.axis === 'x' ? 'z' : 'x';
            newDir = st.rnd() > 0.5 ? 1 : -1;
          } else if (r < 0.92) {
            newDir = -st.dir;
          } else {
            newAxis = st.axis === 'x' ? 'z' : 'x';
            newDir = -st.dir;
          }

          st.roadCoord = atIntersection;
          st.axis = newAxis; st.dir = newDir;
          st.laneOff = 5.4 * newDir;
          resetTravel(v, st);
          st.turnLock = 1.2;
          v.heading = U.angleLerp(v.heading, desiredHeading(st), 0.35);
        }
      }

      for (const p of this.peds) {
        const ch = p.ch;
        if (p.ax === 'x') {
          ch.x += p.dir * p.speed * dt;
          if (ch.x > C.HALF - 8) p.dir = -1;
          if (ch.x < -C.HALF + 8) p.dir = 1;
          ch.z += (p.lane - ch.z) * Math.min(1, dt * 3);
        } else {
          ch.z += p.dir * p.speed * dt;
          if (ch.z > C.HALF - 8) p.dir = -1;
          if (ch.z < -C.HALF + 8) p.dir = 1;
          ch.x += (p.lane - ch.x) * Math.min(1, dt * 3);
        }
        ch.setHeading(p.ax === 'x' ? (p.dir > 0 ? Math.PI / 2 : -Math.PI / 2) : (p.dir > 0 ? 0 : Math.PI));
        ch.animate(dt, p.speed, false);
      }
    }
  };
})();
