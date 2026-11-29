(function () {
const G = window.G;
G.Input = class {
constructor(canvas) {
this.canvas = canvas;
this.keys = {};
this.lookX = 0; this.lookY = 0;
this.wheel = 0;
this.actions = [];
this.fire = false;
this.brake = false;
this.stick = { x: 0, y: 0 };
this.isTouch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
this.dragging = false;
this.dragMoved = 0;
this.lastX = 0; this.lastY = 0;
this._bindKeyboard();
this._bindMouse();
if (this.isTouch) this._bindTouch();
}
_bindKeyboard() {
window.addEventListener('keydown', (e) => {
if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'ShiftLeft', 'ShiftRight'].indexOf(e.code) >= 0) e.preventDefault();
this.keys[e.code] = true;
if (e.repeat) return;
switch (e.code) {
case 'KeyF': this.actions.push('enter'); break;
case 'KeyQ': this.actions.push('phone'); break;
case 'Escape': this.actions.push('pause'); break;
case 'KeyR': this.actions.push('reset'); break;
case 'KeyH': this.actions.push('horn'); break;
case 'KeyC': this.actions.push('cam'); break;
case 'KeyX': this.actions.push('shoot'); break;
case 'KeyM': this.actions.push('mapmax'); break;
case 'KeyV': this.actions.push('sandbox'); break;
}
});
window.addEventListener('keyup', (e) => { this.keys[e.code] = false; });
window.addEventListener('blur', () => { this.keys = {}; });
}
_bindMouse() {
const c = this.canvas;
c.addEventListener('pointerdown', (e) => {
if (e.pointerType === 'touch') return;
this.dragging = true;
this.dragMoved = 0;
this.lastX = e.clientX; this.lastY = e.clientY;
c.setPointerCapture(e.pointerId);
});
c.addEventListener('pointermove', (e) => {
if (!this.dragging) return;
const dx = e.clientX - this.lastX, dy = e.clientY - this.lastY;
this.lastX = e.clientX; this.lastY = e.clientY;
this.dragMoved += Math.abs(dx) + Math.abs(dy);
this.lookX += dx * 0.0032;
this.lookY += dy * 0.0032;
});
c.addEventListener('pointerup', (e) => {
if (e.pointerType === 'touch') return;
this.dragging = false;
if (this.dragMoved < 8) this.actions.push('shoot');
});
c.addEventListener('wheel', (e) => {
e.preventDefault();
this.wheel += e.deltaY * 0.0012;
}, { passive: false });
c.addEventListener('contextmenu', (e) => e.preventDefault());
}
_bindTouch() {
const stick = document.getElementById('stick');
const knob = document.getElementById('stickKnob');
const touchUi = document.getElementById('touch');
if (touchUi) touchUi.classList.remove('hidden');
if (stick) {
let id = null;
const center = () => {
const r = stick.getBoundingClientRect();
return { x: r.left + r.width / 2, y: r.top + r.height / 2, r: r.width / 2 };
};
const move = (e) => {
const c = center();
const t = Array.from(e.touches || []).find((x) => x.identifier === id) || e;
let dx = (t.clientX - c.x) / c.r, dy = (t.clientY - c.y) / c.r;
const len = Math.hypot(dx, dy) || 1;
if (len > 1) { dx /= len; dy /= len; }
this.stick.x = dx; this.stick.y = dy;
knob.style.transform = 'translate(' + dx * 38 + 'px,' + dy * 38 + 'px)';
};
stick.addEventListener('touchstart', (e) => {
e.preventDefault();
const t = e.changedTouches[0];
id = t.identifier;
move(e);
}, { passive: false });
stick.addEventListener('touchmove', (e) => { e.preventDefault(); move(e); }, { passive: false });
const end = (e) => {
e.preventDefault();
id = null;
this.stick.x = 0; this.stick.y = 0;
knob.style.transform = 'translate(0,0)';
};
stick.addEventListener('touchend', end, { passive: false });
stick.addEventListener('touchcancel', end, { passive: false });
}
document.querySelectorAll('#touch .tbtn').forEach((b) => {
const t = b.dataset.t;
b.addEventListener('touchstart', (e) => {
e.preventDefault();
if (t === 'fire') this.fire = true;
else if (t === 'brake') this.brake = true;
else this.actions.push(t === 'enter' ? 'enter' : t);
}, { passive: false });
b.addEventListener('touchend', (e) => {
e.preventDefault();
if (t === 'fire') this.fire = false;
else if (t === 'brake') this.brake = false;
}, { passive: false });
});
}
move() {
let x = 0, y = 0;
if (this.keys.KeyA || this.keys.ArrowLeft) x -= 1;
if (this.keys.KeyD || this.keys.ArrowRight) x += 1;
if (this.keys.KeyW || this.keys.ArrowUp) y += 1;
if (this.keys.KeyS || this.keys.ArrowDown) y -= 1;
if (this.isTouch && (Math.abs(this.stick.x) > 0.12 || Math.abs(this.stick.y) > 0.12)) {
x = this.stick.x; y = -this.stick.y;
}
const len = Math.hypot(x, y);
if (len > 1) { x /= len; y /= len; }
return { x, y, len: Math.min(1, len) };
}
sprint() { return !!(this.keys.ShiftLeft || this.keys.ShiftRight); }
takeLook() {
const l = { x: this.lookX, y: this.lookY };
this.lookX = 0; this.lookY = 0;
return l;
}
takeWheel() {
const w = this.wheel; this.wheel = 0; return w;
}
popActions() {
const a = this.actions.slice();
this.actions.length = 0;
return a;
}
wantsFire() {
const f = this.fire || this.keys.KeyX;
return f;
}
};
})();
