/* missions.js — 任务链：送达 / 偷车 / 甩警察 / 限时 / 拆警车 */
(function () {
  const G = window.G;
  const U = G.U;
  const C = G.WORLD_CONST;

  G.Missions = class {
    constructor(scene, world) {
      this.scene = scene;
      this.world = world;
      this.index = 0;
      this.phase = 0;
      this.timer = 0;
      this.limit = 0;
      this.goal = null;
      this.targetCar = null;
      this.destroyedAtStart = 0;
      this.label = '';

      const markerGroup = new THREE.Group();
      const ring = new THREE.Mesh(new THREE.TorusGeometry(5.2, 0.28, 8, 40),
        new THREE.MeshBasicMaterial({ color: 0x6ee07a, transparent: true, opacity: 0.85 }));
      ring.rotation.x = -Math.PI / 2;
      markerGroup.add(ring);
      const ring2 = new THREE.Mesh(new THREE.TorusGeometry(3.1, 0.16, 6, 32),
        new THREE.MeshBasicMaterial({ color: 0xd8ffe2, transparent: true, opacity: 0.55 }));
      ring2.rotation.x = -Math.PI / 2;
      markerGroup.add(ring2);
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 2.4, 70, 12, 1, true),
        new THREE.MeshBasicMaterial({ color: 0x7cf08c, transparent: true, opacity: 0.13, depthWrite: false, side: THREE.DoubleSide }));
      beam.position.y = 35;
      markerGroup.add(beam);
      markerGroup.visible = false;
      this.scene.add(markerGroup);
      this.marker = markerGroup;
      this.beam = beam;
      this.ring = ring;
      this.t = 0;

      this.defs = [
        {
          title: '第一桶金', desc: '找一辆车，开到市中心的取款点。', reward: 500,
          start(g) {
            this.goal = { x: 0, z: -C.CELL * 2, label: '取款点' };
            this.timer = 0;
          },
          update(g, dt) {
            this.timer += dt;
            if (g.player.inCar && this.dist(g) < 11) return 'done';
            return 'active';
          },
          objective(g) { return this.timer > 0 ? '驾车前往取款点 ' + Math.round(this.dist(g)) + ' m' : '按 F 上车'; }
        },
        {
          title: '顺手牵羊', desc: '路边停着一辆好车，把它开到码头仓库。', reward: 1600,
          start(g) {
            this.phase = 0;
            const pos = { x: C.CELL * 2 + 40, z: C.CELL * 1 - 40 };
            this.targetCar = g.spawnTargetCar(pos, 'sports', 0x8f2d2d);
            this.goal = pos;
            this.label = '目标车辆';
          },
          update(g, dt) {
            if (this.phase === 0) {
              if (this.targetCar && g.player.vehicle === this.targetCar) {
                this.phase = 1;
                this.goal = { x: -C.CELL * 2, z: C.CELL * 3, label: '码头仓库' };
                g.notify('干得漂亮，现在开到码头仓库');
              } else if (this.targetCar) {
                this.goal = { x: this.targetCar.x, z: this.targetCar.z, label: '目标车辆' };
              }
            } else {
              if (this.dist(g) < 12 && g.player.inCar) return 'done';
            }
            return 'active';
          },
          objective(g) {
            if (this.phase === 0) return '靠近红色跑车并按 F 上车 · ' + Math.round(this.dist(g)) + ' m';
            return '送到码头仓库 · ' + Math.round(this.dist(g)) + ' m';
          }
        },
        {
          title: '惹事生非', desc: '你在加油站开了几枪，现在得甩掉警车。', reward: 2200,
          start(g) {
            g.police.setWanted(2);
            g.notify('通缉等级 2 · 甩开他们');
            this.timer = 0;
          },
          update(g) {
            this.timer += dtSafe(g);
            if (g.police.wanted === 0) return 'done';
            return 'active';
          },
          objective(g) { return '通缉 ' + g.police.wanted + ' 星 · 与最近的警车保持 70m 以上'; }
        },
        {
          title: '限时送达', desc: '90 秒内把这批货送到城市另一端。', reward: 2600,
          start(g) {
            this.goal = { x: -C.CELL * 3, z: -C.CELL * 3, label: '收货点' };
            this.limit = 90;
            this.timer = 0;
          },
          update(g) {
            this.timer += dtSafe(g);
            if (this.dist(g) < 12) return 'done';
            if (this.timer > this.limit) return 'fail';
            return 'active';
          },
          objective(g) {
            return '剩余 ' + Math.max(0, Math.ceil(this.limit - this.timer)) + ' 秒 · ' + Math.round(this.dist(g)) + ' m';
          }
        },
        {
          title: '拆车厂', desc: '警车报废 3 辆，别被抓到。', reward: 3200,
          start(g) {
            g.police.setWanted(3);
            this.destroyedAtStart = g.police.destroyed || 0;
            this.goal = null;
            g.notify('警车正在赶来');
          },
          update(g) {
            const n = (g.police.destroyed || 0) - this.destroyedAtStart;
            this.killed = n;
            if (n >= 3) return 'done';
            if (g.police.wanted === 0) return 'fail';
            return 'active';
          },
          objective(g) { return '已摧毁 ' + Math.min(3, this.killed || 0) + ' / 3 辆警车 · 通缉 ' + g.police.wanted + ' 星'; }
        }
      ];

      function dtSafe(g) { return g.frameDt || 0.016; }
      this._dtSafe = dtSafe;
    }

    dist(g) {
      if (!this.goal) return 999;
      const dx = g.player.x - this.goal.x, dz = g.player.z - this.goal.z;
      return Math.sqrt(dx * dx + dz * dz);
    }

    refreshMarker() {
      if (this.goal && this.marker.visible !== true) this.marker.visible = true;
      if (this.goal) {
        this.marker.position.set(this.goal.x, 0.2, this.goal.z);
      } else {
        this.marker.visible = false;
      }
    }

    startCurrent(g) {
      const def = this.defs[this.index % this.defs.length];
      this.phase = 0;
      this.targetCar = null;
      this.timer = 0;
      this.limit = 0;
      this.killed = 0;
      this.current = def;
      this.label = '';
      def.start.call(this, g);
      this.refreshMarker();
      g.hud.setMission(def.title, def.desc, def.objective ? def.objective.call(this, g) : '');
    }

    update(g, dt) {
      if (!this.current) return;
      this.t += dt;
      const def = this.current;
      const res = def.update.call(this, g, dt);
      this.refreshMarker();
      if (this.marker.visible) {
        const s = 1 + Math.sin(this.t * 3) * 0.05;
        this.marker.scale.setScalar(s);
        this.ring.rotation.z += dt * 0.6;
        this.marker.position.y = 0.15 + Math.sin(this.t * 2) * 0.15;
      }
      if (def.objective) g.hud.setObj(def.objective.call(this, g));

      if (res === 'done') {
        g.addMoney(def.reward);
        g.notify('任务完成 · +' + U.money(def.reward));
        this.index++;
        this.current = null;
        this.marker.visible = false;
        setTimeout(() => { if (!g.dead) this.startCurrent(g); }, 1800);
      } else if (res === 'fail') {
        g.notify('任务失败，重新开始');
        this.current = null;
        setTimeout(() => { if (!g.dead) { this.startCurrent(g); } }, 1500);
      }
    }

    save() {
      return { index: this.index };
    }
    restore(d) {
      if (d && typeof d.index === 'number') this.index = d.index;
    }
  };
})();
