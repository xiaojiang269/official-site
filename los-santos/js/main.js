(function () {
const G = window.G;
const U = G.U;
const C = G.WORLD_CONST;
class Sfx {
constructor() {
this.ctx = null;
this.enabled = true;
}
init() {
if (this.ctx) return;
const AC = window.AudioContext || window.webkitAudioContext;
if (!AC) return;
this.ctx = new AC();
this.osc = this.ctx.createOscillator();
this.osc.type = 'sawtooth';
this.osc.frequency.value = 60;
this.eGain = this.ctx.createGain();
this.eGain.gain.value = 0;
const lp = this.ctx.createBiquadFilter();
lp.type = 'lowpass'; lp.frequency.value = 620;
this.osc.connect(lp); lp.connect(this.eGain); this.eGain.connect(this.ctx.destination);
this.osc.start();
this.sirenOsc = this.ctx.createOscillator();
this.sirenOsc.type = 'sine';
this.sirenOsc.frequency.value = 560;
this.sirenGain = this.ctx.createGain();
this.sirenGain.gain.value = 0;
this.sirenOsc.connect(this.sirenGain); this.sirenGain.connect(this.ctx.destination);
this.sirenOsc.start();
}
engine(speedKmh, active) {
if (!this.ctx || !this.enabled) return;
const f = 52 + Math.min(speedKmh || 0, 220) * 0.95;
this.osc.frequency.setTargetAtTime(f, this.ctx.currentTime, 0.12);
this.eGain.gain.setTargetAtTime(active ? 0.05 : 0.008, this.ctx.currentTime, 0.1);
}
siren(level, near) {
if (!this.ctx || !this.enabled) return;
const on = level > 0 && near;
const t = this.ctx.currentTime;
this.sirenOsc.frequency.setValueAtTime(on ? (Math.floor(t * 2) % 2 ? 880 : 560) : 560, t);
this.sirenGain.gain.setTargetAtTime(on ? 0.022 : 0, t, 0.1);
}
burst(freq, dur, gain) {
if (!this.ctx || !this.enabled) return;
const t = this.ctx.currentTime;
const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
const d = buf.getChannelData(0);
for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.2);
const src = this.ctx.createBufferSource();
src.buffer = buf;
const filt = this.ctx.createBiquadFilter();
filt.type = 'bandpass'; filt.frequency.value = freq; filt.Q.value = 0.7;
const g = this.ctx.createGain(); g.gain.value = gain;
src.connect(filt); filt.connect(g); g.connect(this.ctx.destination);
src.start(t);
}
shot() { this.burst(1400, 0.11, 0.15); }
crash(s) { this.burst(240, 0.18, Math.min(0.18, 0.03 + s * 0.01)); }
horn() { this.burst(420, 0.32, 0.05); }
}
class GameMain {
constructor() {
this.canvas = document.getElementById('scene');
this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, powerPreference: 'high-performance' });
this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
this.renderer.setSize(innerWidth, innerHeight);
this.renderer.outputEncoding = THREE.sRGBEncoding;
this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
this.renderer.toneMappingExposure = 0.94;
this.renderer.shadowMap.enabled = true;
this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
this.scene = new THREE.Scene();
this.camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.3, 3000);
this.camera.position.set(0, 8, 160);
this.sfx = new Sfx();
this.input = new G.Input(this.canvas);
this.onResize();
this.world = new G.World(this.scene, this.renderer);
this.setupEnvironment();
this.money = 0;
this.clock = 18 * 60 + 20;
this.frameDt = 0.016;
this.time = 0;
this.dead = false;
this.paused = false;
this.state = 'foot';
this.shake = 0;
this.camYaw = Math.PI;
this.camPitch = 0.14;
this.camDist = 8.8;
this.camOffYaw = 0;
this.shootingCooldown = 0;
this.aimTimer = 0;
this.fpsAcc = 0; this.fpsCount = 0; this.fpsTimer = 0;
this.sunTimer = 0;
this.autosaveTimer = 0;
this.tracers = [];
this.quality = 'mid';
this.player = {
x: 0, z: 0, y: 0, heading: Math.PI, health: 100, armor: 0,
inCar: false, vehicle: null
};
this.vehicles = [];
this.started = false;
this.mode = 'story';
this.sandboxOpen = false;
addEventListener('resize', () => this.onResize());
document.getElementById('resultOk').onclick = () => this.respawn(false);
document.getElementById('pause').querySelectorAll('button').forEach((b) => {
b.onclick = () => {
const act = b.dataset.act;
if (act === 'resume') this.setPaused(false);
else if (act === 'save') this.doSave();
else if (act === 'reload') location.reload();
};
});
document.addEventListener('visibilitychange', () => {
if (document.hidden && this.started && !this.paused) this.setPaused(true);
});
}
onResize() {
const hr = document.getElementById('hintRotate');
if (hr) {
const portrait = innerHeight > innerWidth && Math.min(innerWidth, innerHeight) < 820;
hr.classList.toggle('hidden', !(this.input && this.input.isTouch && portrait));
}
this.camera.aspect = innerWidth / innerHeight;
this.camera.updateProjectionMatrix();
this.renderer.setSize(innerWidth, innerHeight);
}
setProgress(p, text) {
document.getElementById('loadFill').style.width = p + '%';
document.getElementById('loadPct').textContent = Math.round(p) + '%';
if (text) document.getElementById('loadText').textContent = text;
}
frame() { return new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0))); }
async boot() {
this.setProgress(8, '生成路网与地面贴图');
await this.frame();
this.world.buildAll();
this.setProgress(58, '构筑街区与天际线');
await this.frame();
this.character = new G.Character(this.scene, {
x: this.world.start.x, z: this.world.start.z, heading: this.world.start.heading,
skin: 0xc08a63, shirt: 0x2f5568, pants: 0x2b333d
});
this.player.x = this.world.start.x;
this.player.z = this.world.start.z;
this.player.heading = this.world.start.heading;
this.character.setPos(this.player.x, this.player.z);
this.character.animate(0, 0, false);
this.setProgress(68, '停放车辆');
await this.frame();
const spawns = [
{ x: 7, z: 147.5, heading: Math.PI, type: 'sports', color: 0x1c5f9e, name: '运动跑车' },
{ x: -7, z: 108, heading: 0, type: 'sedan', color: 0x2c4a6e, name: '家用轿车' },
{ x: 8.5, z: 68, heading: Math.PI, type: 'suv', color: 0x3b3f43, name: '越野车' }
];
for (const s of spawns) {
const v = new G.Vehicle(this.scene, s);
v.health = 130;
v.name = s.name;
this.vehicles.push(v);
}
this.setProgress(78, '唤醒交通与行人');
await this.frame();
this.traffic = new G.Traffic(this.scene, this.world, 10);
this.police = new G.Police(this.scene, this.world, this.world.colliders);
this.missions = new G.Missions(this.scene, this.world);
this.hud = new G.HUD(this.world);
this.hud.bindPhone();
this.setProgress(90, '接入通缉与任务系统');
await this.frame();
this.bindGameEvents();
this.hud.setMoney(0);
this.hud.setHealth(100, 0);
this.hud.setWanted(0, false);
this.setProgress(100, '阳光城已就绪');
const btn = document.getElementById('loadStart');
btn.classList.remove('hidden');
btn.onclick = () => this.showModeSelect();
}
showModeSelect() {
document.getElementById('loading').classList.add('hidden');
const ms = document.getElementById('modeSelect');
ms.classList.remove('hidden');
ms.querySelectorAll('.ms-card').forEach((c) => {
c.onclick = () => {
ms.classList.add('hidden');
this.start(c.dataset.mode === 'sandbox' ? 'sandbox' : 'story');
};
});
const sb = document.getElementById('sandboxMenu');
if (sb) {
sb.querySelectorAll('button').forEach((b) => {
b.onclick = () => this.sandboxAction(b.dataset.sb);
});
}
}
bindGameEvents() {
this.police.onNotify = (t) => this.hud.notify(t);
this.police.onCrime = (n) => {
this.hud.setWanted(n, this.police.starsBlink);
if (n > 0) this.shake = Math.max(this.shake, 0.2);
};
this.police.onBusted = () => this.busted();
this.hud.onPhoneAction = (act) => this.phoneAction(act);
}
start(mode) {
this.mode = mode === 'sandbox' ? 'sandbox' : 'story';
this.started = true;
document.getElementById('loading').classList.add('hidden');
const badge = document.getElementById('modeBadge');
if (badge) {
badge.textContent = this.mode === 'sandbox' ? '沙盒模式' : '故事模式';
badge.classList.toggle('sandbox', this.mode === 'sandbox');
}
this.hud.show(true);
this.hud.setClock(this.clockString());
this.sfx.init();
if (this.input.isTouch) this.hud.el.touch.classList.remove('hidden');
if (this.mode === 'story') {
this.hud.notify('故事模式 · 按 F 上车开始第一桶金');
this.missions.startCurrent(this);
} else {
this.enterSandbox();
}
this.lastT = performance.now();
requestAnimationFrame((t) => this.loop(t));
}
enterSandbox() {
this.missions.current = null;
this.missions.goal = null;
this.missions.targetCar = null;
this.missions.marker.visible = false;
this.hud.clearMission();
this.addMoney(1000000 - this.money);
this.player.health = 100;
this.player.armor = 100;
this.hud.setHealth(100, 100);
this.police.setWanted(0);
const extra = [
{ x: this.player.x + 6, z: this.player.z - 3, heading: this.player.heading, type: 'sports', color: 0xb0342f, name: '红色跑车' },
{ x: this.player.x - 6, z: this.player.z - 4, heading: this.player.heading, type: 'suv', color: 0x2f3a35, name: '越野车' },
{ x: this.player.x + 2, z: this.player.z - 14, heading: this.player.heading, type: 'police', color: 0x1b2230, name: '警用巡逻车' }
];
for (const s of extra) {
const v = new G.Vehicle(this.scene, s);
v.health = 130;
v.name = s.name;
this.vehicles.push(v);
}
this.hud.notify('沙盒模式 · 按 V 打开沙盒菜单');
}
sandboxAction(act) {
if (this.mode !== 'sandbox') { this.hud.notify('沙盒菜单只在沙盒模式可用'); return; }
const p = this.player;
const fwdX = Math.sin(this.camYaw), fwdZ = Math.cos(this.camYaw);
const put = (type, color, name, off) => {
const v = new G.Vehicle(this.scene, {
x: p.x + fwdX * off, z: p.z + fwdZ * off, heading: this.camYaw, type, color
});
v.health = 130; v.name = name;
this.vehicles.push(v);
this.hud.notify(name + ' 已就位');
};
if (act === 'heal') {
this.player.health = 100; this.player.armor = 100;
this.hud.setHealth(100, 100);
if (p.vehicle) p.vehicle.health = 130;
this.hud.notify('体力与护甲已回满');
} else if (act === 'clear') {
this.police.setWanted(0);
this.police.escapeTimer = 0;
this.hud.setWanted(0, false);
this.hud.notify('通缉已清空');
} else if (act === 'spawnsports') put('sports', 0x1c5f9e, '运动跑车', 6);
else if (act === 'spawnpolice') put('police', 0x1b2230, '警用巡逻车', 6);
else if (act === 'money') { this.addMoney(10000); this.hud.notify('+$10,000'); }
else if (act === 'tp_downtown') this.teleport(0, -2 * G.WORLD_CONST.CELL);
else if (act === 'tp_docks') this.teleport(-2 * G.WORLD_CONST.CELL, 3 * G.WORLD_CONST.CELL);
else if (act === 'tp_beach') this.teleport(436, 64);
}
teleport(x, z) {
const v = this.player.vehicle;
this.player.x = x; this.player.z = z;
if (v) {
v.vx = 0; v.vz = 0; v.steer = 0;
v.x = x; v.z = z;
v.group.position.set(x, 0, z);
this.character.root.visible = false;
} else {
this.character.setPos(x, z);
}
this.camYaw = this.player.heading;
this.camOffYaw = 0;
const cf = { x: Math.sin(this.camYaw), z: Math.cos(this.camYaw) };
this.camera.position.set(x - cf.x * 6.2, 4.4, z - cf.z * 6.2);
this.camera.lookAt(x + cf.x * 6, 1.6, z + cf.z * 6);
this.hud.notify('已传送');
}
clockString() {
const m = Math.floor(this.clock) % 1440;
const h = Math.floor(m / 60), mi = m % 60;
return (h < 10 ? '0' + h : h) + ':' + (mi < 10 ? '0' + mi : mi);
}
addMoney(n) { this.money += n; this.hud.setMoney(this.money); }
notify(t) { this.hud.notify(t); }
nearestVehicle() {
let best = null, bd = 3.8;
for (const v of this.vehicles) {
if (v.dead) continue;
const d = Math.sqrt(U.dist2(this.player.x, this.player.z, v.x, v.z));
if (d < bd) { bd = d; best = v; }
}
return best;
}
enterVehicle(v) {
if (!v) return;
this.player.inCar = true;
this.player.vehicle = v;
this.state = 'car';
v.occupied = true;
this.character.root.visible = false;
this.camDist = 10.8;
this.hud.notify('已进入 ' + (v.name || '车辆'));
if (v.type === 'police') this.police.crime(1, '偷警车？通缉等级上升');
}
exitVehicle() {
const v = this.player.vehicle;
if (!v) return;
const rx = Math.cos(v.heading), rz = -Math.sin(v.heading);
const px = v.x + rx * 2.7, pz = v.z + rz * 2.7;
this.player.inCar = false;
this.player.vehicle = null;
v.occupied = false;
this.state = 'foot';
this.player.x = px; this.player.z = pz;
this.player.heading = v.heading;
this.character.root.visible = true;
this.character.setPos(px, pz);
this.camDist = 8.8;
this.sfx.engine(0, false);
}
spawnTargetCar(pos, type, color) {
const v = new G.Vehicle(this.scene, {
type: type || 'sports', color: color || 0x8f2d2d,
x: pos.x, z: pos.z, heading: 0
});
v.name = '目标车辆';
v.health = 140;
this.vehicles.push(v);
return v;
}
shoot() {
if (this.shootingCooldown > 0 || this.player.inCar || this.dead) return;
this.shootingCooldown = 0.26;
this.aimTimer = 6;
this.character.setPistol(true);
this.hud.showCrosshair(true);
this.sfx.shot();
const origin = new THREE.Vector3(this.player.x, 1.45, this.player.z);
const dir = new THREE.Vector3();
this.camera.getWorldDirection(dir);
dir.y = Math.max(-0.3, dir.y);
dir.normalize();
let hitPoint = origin.clone().addScaledVector(dir, 70);
let target = null, bestDist = 75;
const check = (obj) => {
const c = new THREE.Vector3(obj.x, 0.9, obj.z);
const to = c.clone().sub(origin);
const proj = to.dot(dir);
if (proj < 0 || proj > bestDist) return;
const perp = to.clone().addScaledVector(dir, -proj).length();
if (perp < 1.8) { bestDist = proj; target = obj; hitPoint = c.clone(); }
};
this.vehicles.forEach(check);
this.traffic.cars.forEach(check);
this.police.units.forEach((u) => check(u.vehicle));
if (target) {
target.health -= 55;
const isPolice = this.police.units.some((u) => u.vehicle === target);
if (isPolice) this.police.crime(1, '袭警 · 通缉等级上升');
else if (this.traffic.cars.indexOf(target) >= 0) this.police.crime(1, '枪击目击 · 通缉等级上升');
this.shake = Math.max(this.shake, 0.1);
if (!isPolice && this.traffic.cars.indexOf(target) < 0 && this.vehicles.indexOf(target) >= 0) {
this.police.crime(1, '有人报警了');
}
}
this.addTracer(origin, hitPoint);
}
addTracer(a, b) {
const geo = new THREE.BufferGeometry().setFromPoints([a, b]);
const mat = new THREE.LineBasicMaterial({ color: 0xfff0b0, transparent: true, opacity: 0.9 });
const line = new THREE.Line(geo, mat);
this.scene.add(line);
this.tracers.push({ line, t: 0 });
}
busted() {
if (this.dead) return;
this.dead = true;
this.state = 'dead';
const loss = Math.min(this.money, 250);
this.money -= loss;
this.hud.setMoney(this.money);
this.hud.showResult(true, loss);
this.hud.setWanted(0, false);
this.sfx.engine(0, false);
if (this.player.vehicle) { this.player.vehicle.occupied = false; this.player.vehicle = null; }
this.player.inCar = false;
}
wasted() {
if (this.dead) return;
this.dead = true;
this.state = 'dead';
const loss = Math.min(this.money, 500);
this.money -= loss;
this.hud.setMoney(this.money);
this.hud.showResult(false, loss);
this.sfx.engine(0, false);
if (this.player.vehicle) { this.player.vehicle.occupied = false; this.player.vehicle = null; }
this.player.inCar = false;
}
respawn() {
this.hud.hideResult();
this.dead = false;
this.state = 'foot';
this.player.health = 80;
this.player.armor = 0;
this.hud.setHealth(80, 0);
this.police.clear();
this.police.wanted = 0;
this.hud.setWanted(0, false);
this.player.x = this.world.start.x;
this.player.z = this.world.start.z;
this.player.heading = this.world.start.heading;
this.character.root.visible = true;
this.character.setPos(this.player.x, this.player.z);
this.camYaw = this.player.heading;
this.camOffYaw = 0;
this.hud.notify('你回到了安全点');
}
snapshot() {
const v = this.player.vehicle;
return {
money: this.money,
x: this.player.x, z: this.player.z, heading: this.player.heading,
inCar: this.player.inCar,
car: v ? { type: v.type, x: v.x, z: v.z, heading: v.heading, color: v.color || 0x888888 } : null,
health: this.player.health,
wanted: this.police.wanted,
clock: this.clock,
mode: this.mode,
mission: this.missions.index
};
}
doSave() {
const ok = G.Save.save(this.snapshot());
this.hud.notify(ok ? '进度已保存' : '保存失败：浏览器禁用了本地存储');
return ok;
}
doLoad() {
const d = G.Save.load();
if (!d) { this.hud.notify('没有找到存档'); return; }
this.money = d.money || 0;
this.hud.setMoney(this.money);
this.player.health = d.health || 100;
this.hud.setHealth(this.player.health, 0);
this.clock = d.clock || this.clock;
this.player.x = d.x; this.player.z = d.z; this.player.heading = d.heading || 0;
this.police.clear();
this.police.wanted = 0;
this.hud.setWanted(0, false);
this.missions.restore({ index: d.mission || 0 });
if (d.car) {
const v = new G.Vehicle(this.scene, { type: d.car.type, x: d.car.x, z: d.car.z, heading: d.car.heading, color: d.car.color });
v.name = '车辆';
this.vehicles.push(v);
this.player.x = v.x; this.player.z = v.z;
this.enterVehicle(v);
this.player.health = d.health || 100;
} else {
this.player.inCar = false;
this.player.vehicle = null;
this.state = 'foot';
this.character.root.visible = true;
this.character.setPos(this.player.x, this.player.z);
}
this.camYaw = this.player.heading;
this.hud.notify('已读取存档 · ' + G.Save.stamp(d));
this.mode = d.mode === 'sandbox' ? 'sandbox' : 'story';
const badge = document.getElementById('modeBadge');
if (badge) {
badge.textContent = this.mode === 'sandbox' ? '沙盒模式' : '故事模式';
badge.classList.toggle('sandbox', this.mode === 'sandbox');
}
if (this.mode === 'story') this.missions.startCurrent(this);
else { this.missions.current = null; this.missions.marker.visible = false; this.hud.clearMission(); }
}
phoneAction(act) {
if (act === 'save') this.doSave();
else if (act === 'load') this.doLoad();
else if (act === 'reset') { this.respawn(); this.hud.closePhone(); }
else if (act === 'help') {
this.hud.phonePanel(
'<h4>键盘</h4>' +
'<div class="kv"><span>W A S D</span><span>移动 / 驾驶</span></div>' +
'<div class="kv"><span>Shift</span><span>疾跑 / 手刹</span></div>' +
'<div class="kv"><span>F</span><span>上车 / 下车</span></div>' +
'<div class="kv"><span>鼠标左键</span><span>射击</span></div>' +
'<div class="kv"><span>拖动鼠标</span><span>转动视角</span></div>' +
'<div class="kv"><span>滚轮</span><span>拉近拉远</span></div>' +
'<div class="kv"><span>Q / Esc</span><span>手机 / 暂停</span></div>' +
'<div class="kv"><span>R</span><span>车辆脱困</span></div>' +
'<div class="kv"><span>V</span><span>沙盒菜单（沙盒模式）</span></div>' +
'<h4 style="margin-top:12px">触屏</h4>' +
'<div class="kv"><span>左下摇杆</span><span>移动 / 转向</span></div>' +
'<div class="kv"><span>右侧按钮</span><span>射击 · 手刹 · 上下车</span></div>'
);
} else if (act === 'settings') {
this.hud.phonePanel(
'<h4>设置</h4>' +
'<div class="kv"><span>画质</span></div>' +
'<select id="qSel"><option value="low">流畅（手机推荐）</option><option value="mid">均衡</option><option value="high">高清</option></select>' +
'<div class="kv" style="margin-top:12px"><span>音效</span><span><input id="audioChk" type="checkbox"></span></div>' +
'<div class="kv" style="margin-top:12px"><span>最近存档</span><span>' + G.Save.stamp(G.Save.load()) + '</span></div>'
);
const q = document.getElementById('qSel');
const a = document.getElementById('audioChk');
q.value = this.quality;
a.checked = this.sfx.enabled;
q.onchange = () => this.setQuality(q.value);
a.onchange = () => {
this.sfx.enabled = a.checked;
if (!a.checked) this.sfx.engine(0, false);
};
this.setQuality(this.quality);
}
}
setQuality(q) {
this.quality = q;
if (q === 'low') {
this.renderer.setPixelRatio(1);
this.renderer.shadowMap.enabled = false;
} else if (q === 'high') {
this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
this.renderer.shadowMap.enabled = true;
} else {
this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
this.renderer.shadowMap.enabled = true;
}
this.renderer.shadowMap.needsUpdate = true;
}
setPaused(v) {
this.paused = v;
document.getElementById('pause').classList.toggle('hidden', !v);
if (v) { this.hud.closePhone(); this.sfx.engine(0, false); }
}
loop(t) {
requestAnimationFrame((tt) => this.loop(tt));
const raw = Math.min(0.05, (t - (this.lastT || t)) / 1000);
this.lastT = t;
if (this.paused) { this.renderer.render(this.scene, this.camera); return; }
const dt = raw || 0.016;
this.frameDt = dt;
this.time += dt;
this.update(dt);
this.renderer.render(this.scene, this.camera);
}
update(dt) {
const acts = this.input.popActions();
for (const a of acts) {
if (a === 'enter') {
if (this.player.inCar) {
if (Math.abs(this.player.vehicle.forwardSpeed) < 7) this.exitVehicle();
else this.hud.notify('车还在动，慢一点再下车');
} else {
this.enterVehicle(this.nearestVehicle());
}
} else if (a === 'phone') this.hud.togglePhone();
else if (a === 'pause') this.setPaused(!this.paused);
else if (a === 'reset') this.resetCar();
else if (a === 'horn') { this.sfx.horn(); this.hud.notify('喇叭'); }
else if (a === 'cam') this.camDist = this.camDist > 9 ? 7.4 : 11;
else if (a === 'shoot') this.shoot();
else if (a === 'sandbox') {
if (this.mode === 'sandbox') {
this.sandboxOpen = !this.sandboxOpen;
document.getElementById('sandboxMenu').classList.toggle('hidden', !this.sandboxOpen);
} else this.hud.notify('故事模式中无法使用沙盒菜单');
}
}
const look = this.input.takeLook();
if (look.x || look.y) {
this.camOffYaw -= look.x;
this.camPitch = U.clamp(this.camPitch + look.y, -0.12, 0.9);
}
const wheel = this.input.takeWheel();
if (wheel) this.camDist = U.clamp(this.camDist + wheel * 6, 3.4, 16);
this.updateSunAndClock(dt);
if (this.dead) {
this.updateCamera(dt);
this.updateHudTick(dt, 0);
return;
}
if (this.player.inCar && this.player.vehicle) this.updateDriving(dt);
else this.updateOnFoot(dt);
this.traffic.update(dt, this.world.colliders, this.player);
this.police.update(dt, this.player);
this.hud.setWanted(this.police.wanted, this.police.starsBlink);
if (this.mode === 'story') this.missions.update(this, dt);
this.updateCamera(dt);
this.updateHudTick(dt, this.player.inCar ? this.player.vehicle.speedKmh : 0);
this.shootingCooldown -= dt;
if (this.aimTimer > 0) {
this.aimTimer -= dt;
if (this.aimTimer <= 0) { this.character.setPistol(false); this.hud.showCrosshair(false); }
}
if (this.input.wantsFire()) this.shoot();
let copNear = 1e9;
for (const u of this.police.units) copNear = Math.min(copNear, U.dist2(this.player.x, this.player.z, u.vehicle.x, u.vehicle.z));
this.sfx.siren(this.police.wanted, copNear < 8100);
for (const tr of this.tracers) {
tr.t += dt;
tr.line.material.opacity = Math.max(0, 0.9 - tr.t * 8);
if (tr.t > 0.14) {
this.scene.remove(tr.line);
tr.line.geometry.dispose();
tr.line.material.dispose();
tr.dead = true;
}
}
this.tracers = this.tracers.filter((x) => !x.dead);
if (this.player.inCar && this.player.vehicle) {
const v = this.player.vehicle;
if (v.impact > 0.25) {
this.shake = Math.max(this.shake, v.impact * 0.5);
this.sfx.crash(v.impact * 14);
v.impact = 0;
}
if (v.health <= 0) this.wasted();
else if (v.health < 25) this.player.health = Math.max(1, this.player.health - dt * 1.5);
this.hud.setHealth(this.player.health, this.player.armor);
}
if (this.player.health <= 0) this.wasted();
this.autosaveTimer += dt;
if (this.autosaveTimer > 120) { this.autosaveTimer = 0; G.Save.save(this.snapshot()); }
}
setupEnvironment() {
const c = document.createElement('canvas');
c.width = 256; c.height = 128;
const ctx = c.getContext('2d');
const g = ctx.createLinearGradient(0, 0, 0, 128);
g.addColorStop(0, '#31496f');
g.addColorStop(0.32, '#7f93a8');
g.addColorStop(0.47, '#dcb08a');
g.addColorStop(0.53, '#8d8272');
g.addColorStop(1, '#43403a');
ctx.fillStyle = g;
ctx.fillRect(0, 0, 256, 128);
const sg = ctx.createRadialGradient(64, 50, 0, 64, 50, 46);
sg.addColorStop(0, 'rgba(255,235,190,1)');
sg.addColorStop(0.5, 'rgba(255,205,140,.35)');
sg.addColorStop(1, 'rgba(255,190,120,0)');
ctx.fillStyle = sg;
ctx.fillRect(0, 0, 256, 128);
const tex = new THREE.CanvasTexture(c);
tex.mapping = THREE.EquirectangularReflectionMapping;
tex.encoding = THREE.sRGBEncoding;
const pmrem = new THREE.PMREMGenerator(this.renderer);
pmrem.compileEquirectangularShader();
this.scene.environment = pmrem.fromEquirectangular(tex).texture;
this.scene.environmentIntensity = 0.6;
tex.dispose();
pmrem.dispose();
}
resetCar() {
if (!this.player.inCar || !this.player.vehicle) { this.respawn(); return; }
const v = this.player.vehicle;
const z = Math.round(v.z / C.CELL) * C.CELL;
v.placeAt(U.clamp(v.x, -C.HALF, C.HALF), U.clamp(z, -C.HALF, C.HALF), v.heading);
this.camYaw = v.heading;
this.hud.notify('车辆已放回路面');
}
updateOnFoot(dt) {
const m = this.input.move();
const p = this.player;
const sprint = this.input.sprint();
const speedMax = sprint ? 6.5 : 2.9;
if (m.len > 0.05) {
const cy = this.camYaw + this.camOffYaw;
const fwd = { x: Math.sin(cy), z: Math.cos(cy) };
const rgt = { x: Math.cos(cy), z: -Math.sin(cy) };
const dx = fwd.x * m.y + rgt.x * m.x;
const dz = fwd.z * m.y + rgt.z * m.x;
const len = Math.hypot(dx, dz) || 1;
p.x += (dx / len) * speedMax * m.len * dt;
p.z += (dz / len) * speedMax * m.len * dt;
p.heading = Math.atan2(dx, dz);
this.character.setHeading(U.angleLerp(this.character.heading, p.heading, 1 - Math.exp(-10 * dt)));
}
const proxy = { x: p.x, z: p.z };
this.world.colliders.resolve(proxy, p.x, p.z, 0.55);
p.x = proxy.x; p.z = proxy.z;
p.x = U.clamp(p.x, -C.HALF - 10, C.HALF + 230);
p.z = U.clamp(p.z, -C.HALF - 10, C.HALF + 8);
this.character.setPos(p.x, p.z);
this.character.animate(dt, m.len > 0.05 ? speedMax * m.len : 0, sprint && m.len > 0.05);
const nv = this.nearestVehicle();
if (nv) {
if (Math.abs(nv.forwardSpeed) < 8) this.hud.setPrompt('按 F 上车 · ' + (nv.name || '车辆'));
else this.hud.setPrompt('车辆还在移动，等它停下');
} else {
this.hud.setPrompt('');
}
if (m.len > 0.05) {
this.camYaw = U.angleLerp(this.camYaw, p.heading, 1 - Math.exp(-3.2 * dt));
this.camOffYaw *= Math.exp(-2.2 * dt);
}
}
updateDriving(dt) {
const v = this.player.vehicle;
const m = this.input.move();
const ctrl = {
throttle: m.y,
steer: m.x,
handbrake: this.input.sprint() || this.input.brake
};
if (m.len < 0.05) ctrl.throttle = 0;
v.update(dt, ctrl, this.world.colliders, this.world);
this.player.x = v.x;
this.player.z = v.z;
this.player.heading = v.heading;
this.player.health = Math.min(100, this.player.health + dt * 0.35);
this.hud.setHealth(this.player.health, this.player.armor);
this.camYaw = U.angleLerp(this.camYaw, v.heading, 1 - Math.exp(-(Math.abs(v.forwardSpeed) > 4 ? 5 : 1.6) * dt));
this.camOffYaw *= Math.exp(-1.2 * dt);
this.sfx.engine(v.speedKmh, true);
this.hud.setPrompt('');
}
insideBuilding(x, y, z) {
const bs = this.world.colliders.query(x, z, 1.2);
for (const b of bs) {
if (x > b.minX - 0.4 && x < b.maxX + 0.4 && z > b.minZ - 0.4 && z < b.maxZ + 0.4 && y < b.maxY + 0.5 && b.meta === 'building') return true;
}
return false;
}
updateCamera(dt) {
const p = this.player;
const yaw = this.camYaw + this.camOffYaw;
const pitch = this.camPitch;
const baseY = this.player.inCar ? 1.55 : 1.5;
const dist = this.player.inCar ? 8.2 : 5.0;
const tx = p.x, tz = p.z;
const fwd = { x: Math.sin(yaw), z: Math.cos(yaw) };
let chosen = null;
const heights = [0, 1.1, 2.4, 4.0, 5.8];
for (const h of heights) {
for (let k = 0; k < 7; k++) {
const d = dist * (1 - k * 0.13);
const pos = new THREE.Vector3(
tx - fwd.x * d * Math.cos(pitch),
baseY + d * Math.sin(pitch) + h,
tz - fwd.z * d * Math.cos(pitch)
);
if (!this.insideBuilding(pos.x, pos.y, pos.z)) { chosen = pos; break; }
}
if (chosen) break;
}
if (!chosen) {
chosen = new THREE.Vector3(tx - fwd.x * 3.2, baseY + 5.2, tz - fwd.z * 3.2);
}
chosen.x = Math.max(chosen.x, -C.HALF - 30);
chosen.z = Math.max(chosen.z, -C.HALF - 30);
chosen.y = Math.max(chosen.y, 1.1);
const k = 1 - Math.exp(-11 * dt);
this.camera.position.x += (chosen.x - this.camera.position.x) * k;
this.camera.position.y += (chosen.y - this.camera.position.y) * k;
this.camera.position.z += (chosen.z - this.camera.position.z) * k;
if (this.shake > 0) {
this.camera.position.x += (Math.random() - 0.5) * this.shake;
this.camera.position.y += (Math.random() - 0.5) * this.shake * 0.6;
this.shake *= Math.exp(-6 * dt);
if (this.shake < 0.02) this.shake = 0;
}
const lookAhead = this.player.inCar ? 8 : 4.5;
this.camera.lookAt(
tx + fwd.x * lookAhead,
baseY + (this.player.inCar ? 0.95 : 0.62),
tz + fwd.z * lookAhead
);
}
updateSunAndClock(dt) {
this.sunTimer += dt;
if (this.sunTimer > 0.4) {
this.sunTimer = 0;
if (this.world.sun) this.world.updateSun(this.player);
}
this.clock += dt * 0.7;
if (this.clock > 1440) this.clock -= 1440;
const cs = this.clockString();
if (cs !== this._lastClock) {
this._lastClock = cs;
this.hud.setClock(cs);
}
}
updateHudTick(dt, kmh) {
this.fpsAcc += dt; this.fpsCount++;
this.fpsTimer += dt;
if (this.fpsTimer > 0.6) {
this.hud.setFps(Math.round(this.fpsCount / this.fpsTimer));
this.fpsTimer = 0; this.fpsCount = 0;
}
this.hud.setSpeed(kmh, this.player.inCar);
const street = this.streetName();
if (street !== this._lastStreet) { this._lastStreet = street; this.hud.el.street.textContent = street; }
this.hud.drawRadar({
x: this.player.x, z: this.player.z, heading: this.player.heading,
goal: this.missions.goal,
police: this.police.units.filter((u) => !u.vehicle.dead).map((u) => ({ x: u.vehicle.x, z: u.vehicle.z })),
traffic: this.traffic.cars,
targetCar: this.missions.targetCar
});
}
streetName() {
const p = this.player;
const x = Math.round(p.x / C.CELL) * C.CELL;
const z = Math.round(p.z / C.CELL) * C.CELL;
const dx = Math.abs(p.x - x), dz = Math.abs(p.z - z);
let name = this.world.roadNames(p.x, p.z);
if (dx <= C.ROAD / 2 + 2 && dz <= C.ROAD / 2 + 2) return '交叉路口 · ' + name;
return name;
}
}
const game = new GameMain();
window.LS = game;
game.boot().catch((e) => {
console.error(e);
document.getElementById('loadText').textContent = '初始化失败：' + e.message;
});
})();
