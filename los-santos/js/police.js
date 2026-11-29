/* police.js — 通缉星级、警车追捕与逃脱判定 */
(function () {
  const G = window.G;
  const U = G.U;
  const C = G.WORLD_CONST;

  G.Police = class {
    constructor(scene, world, colliders) {
      this.scene = scene;
      this.world = world;
      this.colliders = colliders;
      this.units = [];
      this.wanted = 0;
      this.escapeTimer = 0;
      this.chaseTimer = 0;
      this.onBusted = null;
      this.onCrime = null;
      this.onNotify = null;
      this.starsBlink = false;
    }

    setWanted(n) {
      n = U.clamp(Math.round(n), 0, 5);
      if (n === this.wanted) return;
      const rising = n > this.wanted;
      this.wanted = n;
      this.escapeTimer = 0;
      this.starsBlink = n >= 4;
      if (rising) {
        this.ensureUnits();
      } else {
        while (this.units.length > this.maxUnits()) {
          const u = this.units.pop();
          u.vehicle.dispose(this.scene);
        }
      }
      if (this.onCrime) this.onCrime(n);
    }

    crime(points, label) {
      const before = this.wanted;
      this.setWanted(this.wanted + points);
      if (this.wanted > before && this.onNotify) this.onNotify(label || '通缉等级上升');
    }

    maxUnits() { return Math.min(5, Math.max(1, this.wanted)); }

    spawnUnit(player) {
      const ang = Math.random() * Math.PI * 2;
      const dist = 150 + Math.random() * 60;
      const tx = player.x + Math.cos(ang) * dist;
      const tz = player.z + Math.sin(ang) * dist;
      let x, z, heading;
      if (Math.abs(Math.cos(ang)) > Math.abs(Math.sin(ang))) {
        x = Math.round(tx / C.CELL) * C.CELL;
        z = U.clamp(tz, -C.HALF + 10, C.HALF - 10);
        heading = Math.atan2(player.x - x, player.z - z);
      } else {
        z = Math.round(tz / C.CELL) * C.CELL;
        x = U.clamp(tx, -C.HALF + 10, C.HALF - 10);
        heading = Math.atan2(player.x - x, player.z - z);
      }
      x = U.clamp(x, -C.HALF, C.HALF);
      const v = new G.Vehicle(this.scene, { type: 'police', color: 0x1b1d21, ai: 'police', x, z, heading });
      v.health = 150;
      this.units.push({ vehicle: v, mode: 'chase', stuck: 0, shootCd: 1.5 });
      return v;
    }

    ensureUnits(player) {
      const want = this.maxUnits();
      while (this.units.length < want && player) this.spawnUnit(player);
    }

    update(dt, player) {
      if (this.wanted > 0) {
        this.chaseTimer += dt;
        this.ensureUnits(player);

        let nearest = 1e9;
        for (const u of this.units) {
          const v = u.vehicle;
          const dx = player.x - v.x, dz = player.z - v.z;
          const dist = Math.sqrt(dx * dx + dz * dz);
          nearest = Math.min(nearest, dist);

          const desired = Math.atan2(dx, dz);
          const err = U.wrapAngle(desired - v.heading);
          const speed = Math.abs(v.forwardSpeed);
          const ctrl = { steer: 0, throttle: 0, handbrake: false };
          ctrl.steer = U.clamp(err * 1.9, -1, 1);

          if (dist > 14) ctrl.throttle = 1;
          else if (dist > 7) ctrl.throttle = 0.35;
          else ctrl.throttle = -0.9;

          if (speed < 1.2 && dist > 12) u.stuck += dt; else u.stuck = Math.max(0, u.stuck - dt);
          if (u.stuck > 1.2) { ctrl.throttle = -0.8; ctrl.steer = -ctrl.steer; }
          if (Math.abs(err) > 1.6 && speed > 18) ctrl.handbrake = true;

          v.update(dt, ctrl, this.colliders, this.world);

          if (v.health <= 0 && !v.dead) {
            v.dead = true;
            this.explode(v);
          }
          if (v.dead) {
            u.removeTimer = (u.removeTimer || 0) + dt;
            if (u.removeTimer > 1.4) { v.dispose(this.scene); u.disposed = true; }
            continue;
          }

          if (!player.inCar && dist < 3.6 && Math.abs(v.forwardSpeed) < 2.5) {
            if (this.onBusted) this.onBusted();
          }
        }
        this.units = this.units.filter((u) => !u.disposed);

        if (nearest > 70) this.escapeTimer += dt; else this.escapeTimer = Math.max(0, this.escapeTimer - dt * 0.5);
        if (this.escapeTimer > 14) {
          this.escapeTimer = 0;
          const n = this.wanted - 1;
          this.setWanted(n);
          if (this.onNotify) this.onNotify(n > 0 ? '暂时甩开了警察（通缉 -1）' : '你摆脱了警察');
        }
        if (this.units.length > this.maxUnits()) {
          const u = this.units.pop();
          u.vehicle.dispose(this.scene);
        }
      }
    }

    explode(v) {
      this.destroyed = (this.destroyed || 0) + 1;
      const fx = new THREE.Mesh(new THREE.SphereGeometry(1.6, 12, 10),
        new THREE.MeshBasicMaterial({ color: 0xff9a3c, transparent: true, opacity: 0.9, depthWrite: false }));
      fx.position.set(v.x, 1.1, v.z);
      this.scene.add(fx);
      const blast = { mesh: fx, t: 0 };
      const tick = () => {
        blast.t += 0.016;
        fx.scale.setScalar(1 + blast.t * 3.2);
        fx.material.opacity = Math.max(0, 0.9 - blast.t * 1.1);
        if (blast.t < 0.85) requestAnimationFrame(tick);
        else { this.scene.remove(fx); }
      };
      requestAnimationFrame(tick);
      v.group.visible = false;
      if (this.onNotify) this.onNotify('警车被摧毁');
    }

    clear() {
      for (const u of this.units) u.vehicle.dispose(this.scene);
      this.units = [];
      this.wanted = 0;
      this.escapeTimer = 0;
    }
  };
})();
