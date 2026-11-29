(function () {
const G = window.G;
const T = G.Tex = {};
function canvas(w, h) {
const c = document.createElement('canvas');
c.width = w; c.height = h;
return c;
}
function toTex(c, repeat) {
const t = new THREE.CanvasTexture(c);
t.wrapS = t.wrapT = THREE.RepeatWrapping;
t.encoding = THREE.sRGBEncoding;
t.anisotropy = 8;
t.userData.canvas = c;
if (repeat) t.repeat.set(repeat, repeat);
return t;
}
function noise(ctx, w, h, amount, alpha) {
const img = ctx.getImageData(0, 0, w, h), d = img.data;
for (let i = 0; i < d.length; i += 4) {
const n = (Math.random() - 0.5) * amount;
d[i] += n; d[i + 1] += n; d[i + 2] += n;
}
ctx.putImageData(img, 0, 0);
}
T.facade = function (seed, style) {
const rnd = G.U.rng(seed || 1234);
const S = 1024, c = canvas(S, S), ctx = c.getContext('2d');
const glassy = style === 'glass';
const brick = style === 'brick';
const cols = glassy ? 9 : brick ? 7 : 6, rows = glassy ? 7 : brick ? 5 : 5;
const cw = S / cols, ch = S / rows;
const wall = ctx.createLinearGradient(0, 0, 0, S);
if (glassy) {
wall.addColorStop(0, '#8697a1');
wall.addColorStop(0.5, '#6a7883');
wall.addColorStop(1, '#4e5a63');
} else if (brick) {
wall.addColorStop(0, '#a06a58');
wall.addColorStop(0.5, '#8c5847');
wall.addColorStop(1, '#714235');
} else {
wall.addColorStop(0, '#bcb4a3');
wall.addColorStop(0.5, '#a29a8a');
wall.addColorStop(1, '#877f70');
}
ctx.fillStyle = wall;
ctx.fillRect(0, 0, S, S);
if (brick) {
const bh = ch / 9;
for (let y = 0, r = 0; y < S; y += bh, r++) {
for (let x = (r % 2 ? -cw / 10 : 0); x < S; x += cw / 3.2) {
const t = 0.86 + rnd() * 0.2;
ctx.fillStyle = 'rgba(' + Math.floor(150 * t) + ',' + Math.floor(96 * t) + ',' + Math.floor(78 * t) + ',.62)';
ctx.fillRect(x + 1.4, y + 1.4, cw / 3.2 - 2.8, bh - 2.8);
}
}
ctx.fillStyle = 'rgba(58,44,38,.28)';
for (let y = 0; y < S; y += bh) ctx.fillRect(0, y, S, 1.6);
} else if (!glassy) {
for (let i = 0; i < 26; i++) {
const x = rnd() * S, y = rnd() * S, w0 = 30 + rnd() * 130, h0 = 20 + rnd() * 90;
ctx.fillStyle = 'rgba(255,252,244,' + (0.03 + rnd() * 0.07) + ')';
ctx.fillRect(x, y, w0, h0);
}
for (let i = 0; i < 30; i++) {
const x = rnd() * S, w0 = 2 + rnd() * 9, h0 = 40 + rnd() * 260;
const g = ctx.createLinearGradient(0, 0, 0, h0);
g.addColorStop(0, 'rgba(60,54,44,.0)');
g.addColorStop(0.3, 'rgba(60,54,44,.10)');
g.addColorStop(1, 'rgba(60,54,44,0)');
ctx.fillStyle = g;
ctx.fillRect(x, rnd() * (S - h0), w0, h0);
}
for (let i = 0; i < 12; i++) {
ctx.strokeStyle = 'rgba(52,46,38,' + (0.05 + rnd() * 0.07) + ')';
ctx.lineWidth = 0.8 + rnd();
let x = rnd() * S, y = rnd() * S;
ctx.beginPath(); ctx.moveTo(x, y);
for (let k = 0; k < 5; k++) { x += (rnd() - 0.5) * 60; y += rnd() * 30; ctx.lineTo(x, y); }
ctx.stroke();
}
}
noise(ctx, S, S, 12, 1);
for (let y = 0; y < rows; y++) {
for (let x = 0; x < cols; x++) {
const ww = cw * (glassy ? 0.88 : brick ? 0.42 : 0.46);
const wh = ch * (glassy ? 0.82 : brick ? 0.44 : 0.48);
const wx = x * cw + (cw - ww) / 2;
const wy = y * ch + (ch - wh) / 2 + (glassy ? 0 : ch * 0.04);
if (glassy) {
const tint = rnd();
const base = tint > 0.72 ? 0 : tint > 0.44 ? 1 : 2;
const tops = ['#d5e5ef', '#bacfdb', '#9fb6c4'];
const mids = ['#8299a6', '#6b8593', '#57707e'];
const bots = ['#445562', '#38454f', '#2e3942'];
const g = ctx.createLinearGradient(wx, wy, wx + ww * 0.3, wy + wh);
g.addColorStop(0, tops[base]);
g.addColorStop(0.42, mids[base]);
g.addColorStop(1, bots[base]);
ctx.fillStyle = g;
ctx.fillRect(wx, wy, ww, wh);
ctx.fillStyle = 'rgba(255,255,255,' + (0.10 + rnd() * 0.14) + ')';
ctx.beginPath();
ctx.moveTo(wx, wy + wh * 0.78);
ctx.lineTo(wx + ww * 0.42, wy);
ctx.lineTo(wx + ww * 0.58, wy);
ctx.lineTo(wx, wy + wh * 0.92);
ctx.closePath(); ctx.fill();
if (rnd() < 0.25) {
ctx.fillStyle = 'rgba(22,30,38,.42)';
ctx.fillRect(wx, wy + wh * 0.34, ww, wh * 0.66);
}
if (rnd() < 0.07) {
ctx.fillStyle = 'rgba(255,230,176,.55)';
ctx.fillRect(wx + ww * 0.08, wy + wh * 0.6, ww * 0.84, wh * 0.3);
}
ctx.fillStyle = 'rgba(150,168,178,.55)';
ctx.fillRect(wx + ww / 2 - 1.4, wy, 2.8, wh);
} else {
const fr = 8;
ctx.fillStyle = '#4b463f';
ctx.fillRect(wx - fr, wy - fr, ww + fr * 2, wh + fr * 2);
ctx.fillStyle = 'rgba(255,255,255,.16)';
ctx.fillRect(wx - fr, wy - fr, ww + fr * 2, 2.6);
ctx.fillStyle = 'rgba(28,24,20,.55)';
ctx.fillRect(wx - 2, wy - 2, ww + 4, wh + 4);
const lit = rnd() < 0.05;
const g = ctx.createLinearGradient(wx, wy, wx + ww * 0.35, wy + wh);
if (lit) {
g.addColorStop(0, '#fff0c9');
g.addColorStop(1, '#d8a862');
} else {
g.addColorStop(0, rnd() > 0.5 ? '#b6cdd9' : '#a2b9c5');
g.addColorStop(0.38, '#66797f');
g.addColorStop(1, '#33424a');
}
ctx.fillStyle = g;
ctx.fillRect(wx, wy, ww, wh);
ctx.fillStyle = 'rgba(255,255,255,.20)';
ctx.beginPath();
ctx.moveTo(wx, wy + wh * 0.66);
ctx.lineTo(wx + ww * 0.46, wy);
ctx.lineTo(wx + ww * 0.66, wy);
ctx.lineTo(wx, wy + wh * 0.86);
ctx.closePath(); ctx.fill();
ctx.fillStyle = 'rgba(44,40,34,.62)';
ctx.fillRect(wx + ww / 2 - 1.6, wy, 3.2, wh);
ctx.fillStyle = '#55504a';
ctx.fillRect(wx, wy + wh * 0.55, ww, 3);
if (ww > 90) ctx.fillRect(wx + ww * 0.5 - 1.4, wy, 2.8, wh);
ctx.fillStyle = 'rgba(238,232,220,.55)';
ctx.fillRect(wx - fr - 4, wy + wh + fr, ww + fr * 2 + 8, 5);
ctx.fillStyle = 'rgba(20,18,16,.30)';
ctx.fillRect(wx - fr - 4, wy + wh + fr + 5, ww + fr * 2 + 8, 9);
if (!glassy && rnd() < 0.05) {
const ax = wx + ww - 26, ay = wy + wh + fr + 12;
ctx.fillStyle = '#8d8d88';
ctx.fillRect(ax, ay, 44, 30);
ctx.strokeStyle = 'rgba(40,40,38,.7)'; ctx.lineWidth = 1.6;
ctx.strokeRect(ax, ay, 44, 30);
ctx.fillStyle = 'rgba(46,46,44,.5)';
for (let i = 0; i < 4; i++) ctx.fillRect(ax + 4, ay + 5 + i * 6, 36, 2.4);
}
}
}
if (glassy) {
const band = ctx.createLinearGradient(0, y * ch + ch - 26, 0, y * ch + ch);
band.addColorStop(0, '#93a1a9');
band.addColorStop(0.35, '#5f6d75');
band.addColorStop(1, '#2f3b42');
ctx.fillStyle = band;
ctx.fillRect(0, y * ch + ch - 26, S, 26);
ctx.fillStyle = 'rgba(255,255,255,.22)';
ctx.fillRect(0, y * ch + ch - 26, S, 3);
} else {
ctx.fillStyle = 'rgba(48,42,36,.34)';
ctx.fillRect(0, y * ch, S, 5);
ctx.fillStyle = 'rgba(255,255,255,.14)';
ctx.fillRect(0, y * ch + 5, S, 3);
}
}
if (glassy) {
for (let x = 0; x <= cols; x++) {
const gx = x * cw;
const mg = ctx.createLinearGradient(gx - 6, 0, gx + 6, 0);
mg.addColorStop(0, 'rgba(22,28,34,.92)');
mg.addColorStop(0.45, 'rgba(132,146,156,.8)');
mg.addColorStop(1, 'rgba(22,28,34,.92)');
ctx.fillStyle = mg;
ctx.fillRect(gx - 6, 0, 12, S);
}
const sky = ctx.createLinearGradient(0, S, S, 0);
sky.addColorStop(0, 'rgba(200,220,235,0)');
sky.addColorStop(0.42, 'rgba(214,232,244,.22)');
sky.addColorStop(0.52, 'rgba(255,250,240,.32)');
sky.addColorStop(0.62, 'rgba(192,212,228,.18)');
sky.addColorStop(1, 'rgba(180,200,216,0)');
ctx.fillStyle = sky;
ctx.fillRect(0, 0, S, S);
} else {
for (let x = 0; x <= cols; x++) {
ctx.fillStyle = 'rgba(46,40,34,.30)';
ctx.fillRect(x * cw - 4, 0, 8, S);
ctx.fillStyle = 'rgba(255,255,255,.08)';
ctx.fillRect(x * cw + 4, 0, 2, S);
}
}
return toTex(c);
};
T.facadeSet = function (seed, style) {
const t = T.facade(seed, style);
return { map: t, normalMap: makeNormal(t.userData.canvas, 0.7) };
};
T.concrete = function (base, seed) {
const c = canvas(128, 128), ctx = c.getContext('2d');
ctx.fillStyle = base || '#8d877c';
ctx.fillRect(0, 0, 128, 128);
noise(ctx, 128, 128, 30, 1);
const rnd = G.U.rng(seed || 77);
for (let i = 0; i < 40; i++) {
ctx.strokeStyle = 'rgba(0,0,0,' + (0.02 + rnd() * 0.05) + ')';
ctx.lineWidth = rnd() * 2;
ctx.beginPath();
ctx.moveTo(rnd() * 128, rnd() * 128);
ctx.lineTo(rnd() * 128, rnd() * 128);
ctx.stroke();
}
return toTex(c);
};
T.grass = function () {
const c = canvas(128, 128), ctx = c.getContext('2d');
ctx.fillStyle = '#5f7a3f';
ctx.fillRect(0, 0, 128, 128);
for (let i = 0; i < 2600; i++) {
const g = 60 + Math.random() * 60;
ctx.fillStyle = 'rgba(' + Math.floor(g * 0.75) + ',' + Math.floor(g) + ',' + Math.floor(g * 0.45) + ',.55)';
ctx.fillRect(Math.random() * 128, Math.random() * 128, 1.5, 2.5);
}
noise(ctx, 128, 128, 14, 1);
return toTex(c);
};
T.asphalt = function () {
const c = canvas(128, 128), ctx = c.getContext('2d');
ctx.fillStyle = '#3a3d3c';
ctx.fillRect(0, 0, 128, 128);
noise(ctx, 128, 128, 34, 1);
return toTex(c);
};
function makeNormal(c, strength) {
const S = c.width, ctx = c.getContext('2d');
const d = ctx.getImageData(0, 0, S, S).data;
const out = new Uint8Array(S * S * 4);
const lum = (x, y) => {
x = (x + S) % S; y = (y + S) % S;
const i = (y * S + x) * 4;
return (d[i] + d[i + 1] + d[i + 2]) / 255;
};
for (let y = 0; y < S; y++) {
for (let x = 0; x < S; x++) {
const dx = lum(x + 1, y) - lum(x - 1, y);
const dy = lum(x, y + 1) - lum(x, y - 1);
const i = (y * S + x) * 4;
out[i] = Math.max(0, Math.min(255, 128 - dx * strength * 255));
out[i + 1] = Math.max(0, Math.min(255, 128 - dy * strength * 255));
out[i + 2] = 254; out[i + 3] = 255;
}
}
const t = new THREE.DataTexture(out, S, S, THREE.RGBAFormat);
t.wrapS = t.wrapT = THREE.RepeatWrapping;
t.magFilter = THREE.LinearFilter;
t.minFilter = THREE.LinearMipMapLinearFilter;
t.generateMipmaps = true;
t.needsUpdate = true;
return t;
}
T.roadSet = function () {
const S = 512, c = canvas(S, S), ctx = c.getContext('2d');
ctx.fillStyle = '#484b4c';
ctx.fillRect(0, 0, S, S);
const img = ctx.getImageData(0, 0, S, S), d = img.data;
for (let i = 0; i < d.length; i += 4) {
const n = (Math.random() - 0.5) * 26;
const g = Math.random() < 0.05 ? Math.random() * 46 + 12 : 0;
d[i] += n + g; d[i + 1] += n + g; d[i + 2] += n + g * 0.85;
}
ctx.putImageData(img, 0, 0);
for (let i = 0; i < 10; i++) {
const x = Math.random() * S, y = Math.random() * S, r = 40 + Math.random() * 110;
const g = ctx.createRadialGradient(x, y, 0, x, y, r);
g.addColorStop(0, 'rgba(96,98,96,.10)');
g.addColorStop(1, 'rgba(96,98,96,0)');
ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
}
const rnd = G.U.rng(4471);
for (let i = 0; i < 30; i++) {
ctx.strokeStyle = 'rgba(20,21,22,' + (0.10 + rnd() * 0.16) + ')';
ctx.lineWidth = 0.7 + rnd() * 1.3;
let x = rnd() * S, y = rnd() * S;
ctx.beginPath(); ctx.moveTo(x, y);
for (let k = 0; k < 5; k++) { x += (rnd() - 0.5) * 44; y += (rnd() - 0.5) * 44; ctx.lineTo(x, y); }
ctx.stroke();
}
for (let i = 0; i < 4; i++) {
const w = 40 + rnd() * 90, h = 30 + rnd() * 70;
const x = rnd() * (S - w), y = rnd() * (S - h);
ctx.fillStyle = 'rgba(30,32,33,.07)';
ctx.fillRect(x, y, w, h);
ctx.strokeStyle = 'rgba(18,19,20,.16)'; ctx.lineWidth = 1.2;
ctx.strokeRect(x, y, w, h);
}
for (let i = 0; i < 6; i++) {
const x = rnd() * S, y = rnd() * S, r = 16 + rnd() * 40;
const g = ctx.createRadialGradient(x, y, 0, x, y, r);
g.addColorStop(0, 'rgba(16,17,18,.22)');
g.addColorStop(1, 'rgba(16,17,18,0)');
ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
}
return { map: toTex(c), normalMap: makeNormal(c, 1.5) };
};
T.paverSet = function () {
const S = 512, c = canvas(S, S), ctx = c.getContext('2d');
const n = 6, t = S / n;
ctx.fillStyle = '#a9a29a';
ctx.fillRect(0, 0, S, S);
const rnd = G.U.rng(9911);
for (let y = 0; y < n; y++) {
for (let x = 0; x < n; x++) {
const g = ctx.createLinearGradient(x * t, y * t, x * t + t, y * t + t);
const v = 0.86 + rnd() * 0.22;
g.addColorStop(0, 'rgba(' + Math.floor(200 * v) + ',' + Math.floor(195 * v) + ',' + Math.floor(184 * v) + ',1)');
g.addColorStop(1, 'rgba(' + Math.floor(168 * v) + ',' + Math.floor(163 * v) + ',' + Math.floor(152 * v) + ',1)');
ctx.fillStyle = g;
ctx.fillRect(x * t + 1.5, y * t + 1.5, t - 3, t - 3);
for (let i = 0; i < 240; i++) {
ctx.fillStyle = 'rgba(' + (rnd() > 0.5 ? '255,255,255,' : '90,86,78,') + (0.04 + rnd() * 0.08) + ')';
ctx.fillRect(x * t + rnd() * t, y * t + rnd() * t, 1.6, 1.6);
}
if (rnd() < 0.22) {
const px = x * t + rnd() * t * 0.7, py = y * t + rnd() * t * 0.7, r = 6 + rnd() * 26;
const s = ctx.createRadialGradient(px, py, 0, px, py, r);
s.addColorStop(0, 'rgba(84,78,68,.20)');
s.addColorStop(1, 'rgba(84,78,68,0)');
ctx.fillStyle = s; ctx.fillRect(px - r, py - r, r * 2, r * 2);
}
}
}
for (let i = 0; i <= n; i++) {
ctx.fillStyle = 'rgba(70,66,60,.55)';
ctx.fillRect(i * t - 1.5, 0, 3, S);
ctx.fillRect(0, i * t - 1.5, S, 3);
ctx.fillStyle = 'rgba(255,255,255,.16)';
ctx.fillRect(i * t + 1.5, 0, 1.6, S);
ctx.fillRect(0, i * t + 1.5, S, 1.6);
}
const img = ctx.getImageData(0, 0, S, S), d = img.data;
for (let i = 0; i < d.length; i += 4) {
const nn = (Math.random() - 0.5) * 16;
d[i] += nn; d[i + 1] += nn; d[i + 2] += nn;
}
ctx.putImageData(img, 0, 0);
return { map: toTex(c), normalMap: makeNormal(c, 1.1) };
};
T.glow = function (color) {
const c = canvas(128, 128), ctx = c.getContext('2d');
const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
g.addColorStop(0, color || 'rgba(255,240,200,1)');
g.addColorStop(0.35, 'rgba(255,220,150,.45)');
g.addColorStop(1, 'rgba(255,200,120,0)');
ctx.fillStyle = g;
ctx.fillRect(0, 0, 128, 128);
const t = new THREE.CanvasTexture(c);
t.encoding = THREE.sRGBEncoding;
return t;
};
T.blob = function () {
const c = canvas(64, 64), ctx = c.getContext('2d');
const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
g.addColorStop(0, 'rgba(0,0,0,.55)');
g.addColorStop(0.6, 'rgba(0,0,0,.22)');
g.addColorStop(1, 'rgba(0,0,0,0)');
ctx.fillStyle = g;
ctx.fillRect(0, 0, 64, 64);
return new THREE.CanvasTexture(c);
};
})();
