/* hud.js — 雷达小地图、状态栏、手机、提示 */
(function () {
  const G = window.G;
  const U = G.U;
  const C = G.WORLD_CONST;

  G.HUD = class {
    constructor(world) {
      this.world = world;
      this.el = {
        hud: document.getElementById('hud'),
        money: document.getElementById('money'),
        wanted: document.getElementById('wanted'),
        clock: document.getElementById('clock'),
        fps: document.getElementById('fps'),
        health: document.getElementById('healthFill'),
        armor: document.getElementById('armorFill'),
        radar: document.getElementById('radar'),
        street: document.getElementById('street'),
        notifs: document.getElementById('notifs'),
        prompt: document.getElementById('prompt'),
        mission: document.getElementById('mission'),
        missionTitle: document.getElementById('missionTitle'),
        missionDesc: document.getElementById('missionDesc'),
        missionObj: document.getElementById('missionObj'),
        speedo: document.getElementById('speedo'),
        speedVal: document.getElementById('speedVal'),
        crosshair: document.getElementById('crosshair'),
        phone: document.getElementById('phone'),
        phoneTime: document.getElementById('phoneTime'),
        phoneMoney: document.getElementById('phoneMoney'),
        phonePanel: document.getElementById('phonePanel'),
        pause: document.getElementById('pause'),
        result: document.getElementById('result'),
        resultTitle: document.getElementById('resultTitle'),
        resultSub: document.getElementById('resultSub'),
        resultLoss: document.getElementById('resultLoss'),
        touch: document.getElementById('touch'),
        stick: document.getElementById('stick'),
        stickKnob: document.getElementById('stickKnob')
      };
      this.ctx = this.el.radar.getContext('2d');
      this.money = 0;
      this.wanted = 0;
      this.blink = false;
      this.blinkT = 0;
      this.onPhoneAction = null;
      this.notifTimers = [];
      this.phoneOpen = false;
      this.marker = null;
    }

    show(v) {
      this.el.hud.classList.toggle('hidden', !v);
    }

    setMoney(n) {
      this.money = n;
      this.el.money.textContent = U.money(n);
      this.el.phoneMoney.textContent = U.money(n);
    }

    setHealth(h, a) {
      this.el.health.style.width = Math.max(0, Math.min(100, h)) + '%';
      this.el.armor.style.width = Math.max(0, Math.min(100, a)) + '%';
    }

    setWanted(n, blink) {
      if (n === this.wanted && blink === this.blink) return;
      this.wanted = n; this.blink = !!blink;
      let html = '';
      for (let i = 0; i < 5; i++) {
        html += '<span class="' + (i < n ? 'on' : '') + (i < n && blink ? ' blink' : '') + '">★</span>';
      }
      this.el.wanted.innerHTML = html;
    }

    setClock(str) { this.el.clock.textContent = str; this.el.phoneTime.textContent = str; }
    setFps(n) { this.el.fps.textContent = n + ' FPS'; }

    setMission(title, desc, obj) {
      this.el.mission.classList.remove('hidden');
      this.el.missionTitle.textContent = title;
      this.el.missionDesc.textContent = desc;
      this.el.missionObj.textContent = obj || '';
    }
    setObj(text) {
      if (this.el.missionObj.textContent !== text) this.el.missionObj.textContent = text;
    }
    clearMission() { this.el.mission.classList.add('hidden'); }

    notify(text, ms) {
      const d = document.createElement('div');
      d.className = 'notif';
      d.textContent = text;
      this.el.notifs.appendChild(d);
      const t = setTimeout(() => {
        d.classList.add('out');
        setTimeout(() => d.remove(), 400);
      }, ms || 2600);
      this.notifTimers.push(t);
      while (this.el.notifs.children.length > 4) this.el.notifs.firstChild.remove();
    }

    setPrompt(text) {
      if (this.el.prompt.textContent !== text) {
        this.el.prompt.textContent = text;
        this.el.prompt.style.display = text ? 'block' : 'none';
      }
    }

    setSpeed(kmh, visible) {
      this.el.speedo.classList.toggle('hidden', !visible);
      if (visible) this.el.speedVal.textContent = Math.round(kmh);
    }

    showCrosshair(v) { this.el.crosshair.classList.toggle('hidden', !v); }

    openPhone() {
      this.phoneOpen = true;
      this.el.phone.classList.remove('hidden');
    }
    closePhone() {
      this.phoneOpen = false;
      this.el.phone.classList.add('hidden');
      this.el.phonePanel.classList.add('hidden');
    }
    togglePhone() { this.phoneOpen ? this.closePhone() : this.openPhone(); }

    bindPhone() {
      this.el.phone.querySelectorAll('.phone-grid button').forEach((b) => {
        b.onclick = () => {
          const act = b.dataset.act;
          if (act === 'close') { this.closePhone(); return; }
          if (this.onPhoneAction) this.onPhoneAction(act);
        };
      });
    }

    phonePanel(html) {
      this.el.phonePanel.classList.remove('hidden');
      this.el.phonePanel.innerHTML = html;
    }

    /* ---------------- 雷达 ---------------- */
    drawRadar(s) {
      const ctx = this.ctx;
      const S = 340, cx = S / 2, cy = S / 2, R = 164;
      const range = 135, k = R / range;
      const th = s.heading + Math.PI;
      const cosT = Math.cos(th), sinT = Math.sin(th);
      const px = s.x, pz = s.z;
      const map = (wx, wz) => {
        const dx = wx - px, dz = wz - pz;
        return [cx + (dx * cosT - dz * sinT) * k, cy + (dx * sinT + dz * cosT) * k];
      };

      ctx.clearRect(0, 0, S, S);
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.clip();

      const bg = ctx.createRadialGradient(cx, cy, 20, cx, cy, R);
      bg.addColorStop(0, '#16211a');
      bg.addColorStop(1, '#0a120d');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, S, S);

      ctx.fillStyle = 'rgba(190,210,190,.09)';
      for (const b of this.world.blocks) {
        if (Math.abs(b.cx - px) > range + 90 || Math.abs(b.cz - pz) > range + 90) continue;
        const [sx, sy] = map(b.cx, b.cz);
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(th + Math.PI / 2);
        const size = C.BLOCK * k;
        ctx.fillRect(-size / 2, -size / 2, size, size);
        ctx.restore();
      }

      ctx.strokeStyle = 'rgba(214,222,208,.20)';
      ctx.lineWidth = C.ROAD * k;
      ctx.lineCap = 'butt';
      for (let i = -C.B; i <= C.B; i++) {
        const coord = i * C.CELL;
        if (Math.abs(coord - px) < range + 60) {
          const a = map(coord, pz - range - 80), b2 = map(coord, pz + range + 80);
          ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b2[0], b2[1]); ctx.stroke();
        }
        if (Math.abs(coord - pz) < range + 60) {
          const a = map(px - range - 80, coord), b2 = map(px + range + 80, coord);
          ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b2[0], b2[1]); ctx.stroke();
        }
      }

      const dot = (wx, wz, color, r) => {
        if (Math.abs(wx - px) > range + 30 || Math.abs(wz - pz) > range + 30) return;
        const [sx, sy] = map(wx, wz);
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.fill();
      };

      if (s.traffic) for (const t of s.traffic) dot(t.x, t.z, 'rgba(180,190,175,.55)', 2.2);
      if (s.goal) {
        const [gx, gy] = map(s.goal.x, s.goal.z);
        const pulse = 1 + Math.sin(performance.now() * 0.004) * 0.25;
        ctx.save();
        ctx.translate(gx, gy);
        ctx.rotate(Math.PI / 4);
        ctx.fillStyle = '#ffd257';
        ctx.strokeStyle = 'rgba(255,230,150,.9)';
        ctx.lineWidth = 1.5;
        const sz = 7 * pulse;
        ctx.fillRect(-sz / 2, -sz / 2, sz, sz);
        ctx.strokeRect(-sz / 2 - 2, -sz / 2 - 2, sz + 4, sz + 4);
        ctx.restore();
      }
      if (s.police) {
        const flash = (Math.floor(performance.now() / 260) % 2) === 0;
        for (const p of s.police) dot(p.x, p.z, flash ? '#ff3b30' : '#4a7bff', 3.4);
      }
      if (s.targetCar) dot(s.targetCar.x, s.targetCar.z, '#8fe89b', 3);

      ctx.fillStyle = 'rgba(150,235,170,.10)';
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, 100, -Math.PI / 2 - 0.52, -Math.PI / 2 + 0.52);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#f4fff6';
      ctx.beginPath();
      ctx.moveTo(cx, cy - 11);
      ctx.lineTo(cx - 7, cy + 7);
      ctx.lineTo(cx, cy + 3);
      ctx.lineTo(cx + 7, cy + 7);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      ctx.strokeStyle = 'rgba(0,0,0,.55)';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();

      const na = -Math.PI / 2 + th;
      const nx = cx + Math.cos(na) * (R - 10), ny = cy + Math.sin(na) * (R - 10);
      ctx.fillStyle = 'rgba(232,255,236,.9)';
      ctx.font = 'bold 13px Arial';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('N', nx, ny);
    }

    showResult(busted, loss) {
      this.el.result.classList.remove('hidden');
      this.el.resultTitle.textContent = busted ? 'BUSTED' : 'WASTED';
      this.el.resultTitle.classList.toggle('wasted', !busted);
      this.el.resultSub.textContent = busted ? '你被洛圣都警方逮住了' : '你倒在洛圣都的街头';
      this.el.resultLoss.textContent = loss ? '医疗与保释费用 ' + U.money(loss) : '';
    }
    hideResult() { this.el.result.classList.add('hidden'); }
  };
})();
