(function () {
const G = window.G;
const U = G.U;
const C = G.WORLD_CONST;
G.Props = {
build(scene, world) {
const rnd = U.rng(4410);
const cell = C.CELL, road = C.ROAD, B = C.B, half = C.HALF;
const poleGeos = [], headGeos = [], armGeos = [], lensGeos = [];
const lampAt = (x, z, along, flip) => {
const g = new THREE.CylinderGeometry(0.11, 0.16, 5.4, 6);
g.translate(x, 2.7, z);
poleGeos.push(g);
const dx = along === 'z' ? (flip ? 0.55 : -0.55) : 0;
const dz = along === 'x' ? (flip ? 0.55 : -0.55) : 0;
const arm = new THREE.BoxGeometry(along === 'z' ? 1.25 : 0.16, 0.14, along === 'x' ? 1.25 : 0.16);
arm.translate(x + dx * 1.1, 5.34, z + dz * 1.1);
armGeos.push(arm);
const head = new THREE.BoxGeometry(along === 'z' ? 0.42 : 0.62, 0.2, along === 'x' ? 0.42 : 0.62);
const hx = x + dx * 2.1, hz = z + dz * 2.1;
head.translate(hx, 5.42, hz);
headGeos.push(head);
const lens = new THREE.BoxGeometry(0.42, 0.11, 0.42);
lens.translate(hx, 5.26, hz);
lensGeos.push(lens);
};
for (let k = -B; k <= B; k++) {
for (let t = -half + 24; t < half - 12; t += 58) {
const side = (Math.floor((t + half) / 58) % 2 === 0) ? 1 : -1;
lampAt(k * cell + (road / 2 - 1.1) * side, t, 'x', side > 0);
lampAt(t, k * cell + (road / 2 - 1.1) * side, 'z', side > 0);
}
}
if (poleGeos.length) {
const poleMat = new THREE.MeshStandardMaterial({ color: 0x53585c, roughness: 0.55, metalness: 0.7 });
const pole = new THREE.Mesh(G.mergeGeos(poleGeos), poleMat);
pole.castShadow = true;
scene.add(pole);
const headMat = new THREE.MeshStandardMaterial({
color: 0x2f3438, roughness: 0.5, metalness: 0.75
});
const heads = new THREE.Mesh(G.mergeGeos(headGeos), headMat);
heads.castShadow = true;
scene.add(heads);
const arms = new THREE.Mesh(G.mergeGeos(armGeos), poleMat);
arms.castShadow = true;
scene.add(arms);
const lensMat = new THREE.MeshStandardMaterial({
color: 0xfff6dd, emissive: 0xffd79a, emissiveIntensity: 2.6, roughness: 0.35
});
scene.add(new THREE.Mesh(G.mergeGeos(lensGeos), lensMat));
}
const trunkGeos = [], leafGeos = [];
const tree = (x, z, s) => {
const segN = 5, segH = 1.05 * s;
let leanX = 0, leanZ = 0;
for (let i = 0; i < segN; i++) {
const r0 = (0.24 - i * 0.032) * s, r1 = (0.21 - i * 0.032) * s;
const tr = new THREE.CylinderGeometry(r1, r0, segH, 6);
tr.translate(x + leanX, segH * (i + 0.5), z + leanZ);
trunkGeos.push(tr);
leanX += 0.11 * s;
leanZ += (rnd() - 0.5) * 0.06 * s;
}
const topX = x + leanX, topZ = z + leanZ, topY = segH * segN;
const fronds = 9;
for (let i = 0; i < fronds; i++) {
const a = (i / fronds) * Math.PI * 2 + rnd() * 0.25;
const len = (2.9 + rnd() * 0.9) * s;
const fg = new THREE.ConeGeometry(0.5 * s, len, 3, 1);
fg.rotateZ(-Math.PI / 2);
fg.rotateZ(-(0.22 + rnd() * 0.18));
fg.rotateY(a);
fg.translate(topX, topY - 0.1, topZ);
leafGeos.push(fg);
}
const ng = new THREE.IcosahedronGeometry(0.24 * s, 0);
ng.translate(topX + 0.2 * s, topY - 0.35 * s, topZ + 0.15 * s);
trunkGeos.push(ng);
};
for (const blk of world.blocks) {
if (blk.type === 'park') {
const n = 12 + Math.floor(rnd() * 8);
for (let i = 0; i < n; i++) {
tree(blk.cx + (rnd() - 0.5) * 88, blk.cz + (rnd() - 0.5) * 88, 0.9 + rnd() * 0.7);
}
} else if (blk.type === 'residential') {
for (let i = 0; i < 4; i++) {
tree(blk.cx + (rnd() - 0.5) * 96, blk.cz + (rnd() - 0.5) * 96, 0.8 + rnd() * 0.5);
}
}
}
for (let k = -B; k <= B; k++) {
for (let t = -half + 46; t < half - 20; t += 74) {
tree(k * cell + (road / 2 + 1.6), t, 0.75 + rnd() * 0.3);
tree(t, k * cell - (road / 2 + 1.6), t * 0 + 0.75 + rnd() * 0.3);
}
}
const trunkMat = new THREE.MeshStandardMaterial({ color: 0x8f7150, roughness: 1 });
const leafMat = new THREE.MeshStandardMaterial({ color: 0x4f8f3c, roughness: 0.92, flatShading: true });
if (trunkGeos.length) {
const t1 = new THREE.Mesh(G.mergeGeos(trunkGeos), trunkMat); t1.castShadow = true; scene.add(t1);
const t2 = new THREE.Mesh(G.mergeGeos(leafGeos), leafMat); t2.castShadow = true; scene.add(t2);
}
const tlPole = [], tlRed = [], tlGreen = [];
for (let ix = -B; ix <= B; ix++) {
for (let iz = -B; iz <= B; iz++) {
const px = ix * cell + road / 2 + 1.0, pz = iz * cell + road / 2 + 1.0;
const p = new THREE.CylinderGeometry(0.09, 0.11, 4.2, 5);
p.translate(px, 2.1, pz);
tlPole.push(p);
const box = new THREE.BoxGeometry(0.34, 0.9, 0.34);
box.translate(px, 4.35, pz);
tlPole.push(box);
const r = new THREE.BoxGeometry(0.2, 0.2, 0.2); r.translate(px, 4.68, pz + 0.18); tlRed.push(r);
const gr = new THREE.BoxGeometry(0.2, 0.2, 0.2); gr.translate(px, 4.05, pz + 0.18); tlGreen.push(gr);
}
}
const tlPoleMesh = new THREE.Mesh(G.mergeGeos(tlPole), new THREE.MeshStandardMaterial({ color: 0x2b2f31, roughness: 0.6, metalness: 0.6 }));
scene.add(tlPoleMesh);
const redMat = new THREE.MeshStandardMaterial({ color: 0x551111, emissive: 0xff3020, emissiveIntensity: 0.9 });
const greenMat = new THREE.MeshStandardMaterial({ color: 0x115522, emissive: 0x30ff60, emissiveIntensity: 1.1 });
scene.add(new THREE.Mesh(G.mergeGeos(tlRed), redMat));
scene.add(new THREE.Mesh(G.mergeGeos(tlGreen), greenMat));
const carColors = [0xb63a32, 0x2f4f7a, 0xdad6c9, 0x2c2c2c, 0x5a7a45, 0x8a6a2e];
const parked = [];
for (const blk of world.blocks) {
if (blk.type !== 'parking') continue;
for (let i = 0; i < 4; i++) {
if (rnd() > 0.7) continue;
const cx = blk.cx + (rnd() - 0.5) * 80, cz = blk.cz + (rnd() - 0.5) * 80;
const body = new THREE.BoxGeometry(2.0, 0.85, 4.3);
body.translate(cx, 0.75, cz);
const cab = new THREE.BoxGeometry(1.75, 0.62, 2.1);
cab.translate(cx, 1.45, cz - 0.15);
const geo = G.mergeGeos([body, cab]);
const col = carColors[Math.floor(rnd() * carColors.length)];
parked.push({ geo, col, cx, cz });
world.colliders.add(cx - 1.2, cz - 2.3, cx + 1.2, cz + 2.3, 0, 1.7, 'parked');
}
}
if (parked.length) {
const byColor = {};
parked.forEach((p) => { (byColor[p.col] = byColor[p.col] || []).push(p.geo); });
Object.keys(byColor).forEach((c) => {
const m = new THREE.Mesh(G.mergeGeos(byColor[c]),
new THREE.MeshStandardMaterial({ color: parseInt(c, 10), roughness: 0.35, metalness: 0.35 }));
m.castShadow = true; scene.add(m);
});
}
const billboards = [
{ t: 'SUNSHINE', s: 'CITY · COASTAL', x: -cell * 2 - 30, z: cell * 2 + 30, ry: Math.PI * 0.75, c: '#ff9c5b' },
{ t: 'NEON', s: 'ROW · OPEN 24/7', x: cell * 3 - 40, z: -cell * 2, ry: -Math.PI * 0.5, c: '#6ee7d8' },
{ t: 'OCEAN', s: 'DRIVE · BEACH 2KM', x: cell * 2, z: cell * 3 + 46, ry: Math.PI, c: '#c79bff' }
];
billboards.forEach((b) => {
const cv = document.createElement('canvas');
cv.width = 512; cv.height = 256;
const ctx = cv.getContext('2d');
const bg = ctx.createLinearGradient(0, 0, 512, 256);
bg.addColorStop(0, '#141021'); bg.addColorStop(0.55, '#1d1530'); bg.addColorStop(1, '#0d1220');
ctx.fillStyle = bg; ctx.fillRect(0, 0, 512, 256);
ctx.strokeStyle = b.c; ctx.lineWidth = 7; ctx.strokeRect(10, 10, 492, 236);
ctx.shadowColor = b.c; ctx.shadowBlur = 26;
ctx.fillStyle = '#ffffff'; ctx.font = 'bold 88px Impact, Arial Black, sans-serif';
ctx.textAlign = 'center'; ctx.fillText(b.t, 256, 128);
ctx.shadowBlur = 10;
ctx.fillStyle = b.c; ctx.font = 'bold 28px Arial, sans-serif';
ctx.fillText(b.s, 256, 190);
ctx.shadowBlur = 0;
const tex = new THREE.CanvasTexture(cv);
tex.encoding = THREE.sRGBEncoding;
const mesh = new THREE.Mesh(new THREE.PlaneGeometry(12, 6),
new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.75, roughness: 0.55 }));
mesh.position.set(b.x, 8.5, b.z);
mesh.rotation.y = b.ry;
scene.add(mesh);
const post = new THREE.Mesh(new THREE.BoxGeometry(0.4, 8.5, 0.4),
new THREE.MeshStandardMaterial({ color: 0x3a3d3c, roughness: 0.7, metalness: 0.5 }));
post.position.set(b.x, 4.2, b.z);
scene.add(post);
});
const woodG = [], steelG = [], paintG = [], glassG = [], neonG = [], whiteG = [], redG = [];
const box = (arr, w, h, d, x, y, z, ry) => {
const g = new THREE.BoxGeometry(w, h, d);
if (ry) g.rotateY(ry);
g.translate(x, y, z);
arr.push(g);
return g;
};
const cyl = (arr, r0, r1, h, seg, x, y, z) => {
const g = new THREE.CylinderGeometry(r0, r1, h, seg);
g.translate(x, y + h / 2, z);
arr.push(g);
};
const PW = { x: 470, z: -58, r: 17, y: 19 };
for (let k = 0; k < 2; k++) {
const ring = new THREE.TorusGeometry(PW.r, 0.38, 8, 40);
ring.rotateY(k ? 0.16 : -0.16);
ring.translate(PW.x, PW.y, PW.z + (k ? 1.1 : -1.1));
steelG.push(ring);
}
for (let i = 0; i < 16; i++) {
const a = (i / 16) * Math.PI * 2;
const spoke = new THREE.BoxGeometry(0.16, PW.r * 2, 0.16);
spoke.rotateZ(a);
spoke.translate(PW.x, PW.y, PW.z);
steelG.push(spoke);
const cab = new THREE.BoxGeometry(2.0, 1.7, 1.9);
cab.translate(PW.x + Math.cos(a) * PW.r, PW.y + Math.sin(a) * PW.r, PW.z);
paintG.push(cab);
const win = new THREE.BoxGeometry(2.04, 0.9, 1.94);
win.translate(PW.x + Math.cos(a) * PW.r, PW.y + Math.sin(a) * PW.r + 0.25, PW.z);
glassG.push(win);
}
cyl(steelG, 0.55, 0.7, PW.y, 10, PW.x, 0, PW.z);
[-1, 1].forEach((sg) => {
const leg = new THREE.BoxGeometry(0.5, PW.y * 1.15, 0.5);
leg.rotateZ(sg * 0.34);
leg.translate(PW.x + sg * 4.0, PW.y * 0.55, PW.z);
steelG.push(leg);
});
for (let i = 0; i < 12; i++) {
box(woodG, 9, 0.35, 9.4, 452 + i * 9.4 + 4.7, 0.55, 150);
}
for (let i = 0; i <= 12; i++) {
[-4.6, 4.6].forEach((o) => {
cyl(woodG, 0.28, 0.3, 2.6, 7, 452 + i * 9.4, -0.6, 150 + o);
});
}
for (let i = 0; i < 13; i++) {
box(steelG, 9.4, 0.9, 0.14, 456.7 + i * 9.4, 1.25, 145.4);
box(steelG, 9.4, 0.9, 0.14, 456.7 + i * 9.4, 1.25, 154.6);
}
const ST = { x: -520, z: 96, rx: 58, rz: 40 };
const field = new THREE.CircleGeometry(1, 36);
field.scale(ST.rx - 10, ST.rz - 10, 1);
field.rotateX(-Math.PI / 2);
field.translate(ST.x, 0.14, ST.z);
whiteG.push(field);
for (let i = 0; i < 44; i++) {
const a = (i / 44) * Math.PI * 2;
const wseg = 8.2, hseg = 7.5;
const seg = new THREE.BoxGeometry(wseg, hseg, 6.4);
seg.rotateY(-a);
const px = ST.x + Math.cos(a) * ST.rx, pz = ST.z + Math.sin(a) * ST.rz;
seg.translate(px, hseg / 2, pz);
paintG.push(seg);
if (i % 2 === 0) {
const seg2 = new THREE.BoxGeometry(wseg, 5.0, 4.6);
seg2.rotateY(-a);
seg2.translate(ST.x + Math.cos(a) * (ST.rx + 0.6), hseg + 2.5, ST.z + Math.sin(a) * (ST.rz + 0.6));
steelG.push(seg2);
}
}
let gasBlk = null;
for (const blk of world.blocks) { if (blk.type === 'residential' && Math.abs(blk.cx) < 2.4 * cell) { gasBlk = blk; break; } }
if (gasBlk) {
const gx = gasBlk.cx + 12, gz = gasBlk.cz - 10;
box(glassG, 22, 1.0, 13, gx, 5.4, gz);
box(paintG, 22.6, 0.5, 13.6, gx, 6.15, gz);
[[-6, -3], [-6, 3], [6, -3], [6, 3]].forEach(([ox, oz]) => cyl(steelG, 0.32, 0.32, 5.0, 8, gx + ox, 0, gz + oz));
[[-3.5, 0], [3.5, 0]].forEach(([ox, oz]) => {
box(redG, 1.5, 2.6, 1.0, gx + ox, 1.3, gz + oz);
box(steelG, 1.2, 0.6, 0.86, gx + ox, 2.9, gz + oz);
box(whiteG, 0.24, 0.5, 0.2, gx + ox - 0.4, 1.6, gz + oz);
});
cyl(steelG, 0.14, 0.14, 9.0, 6, gx + 14, 0, gz);
box(neonG, 3.2, 2.0, 0.12, gx + 14, 8.0, gz);
box(whiteG, 18, 0.22, 4.5, gx, 0.2, gz);
}
[-cell * 1 + road / 2 + 5, cell * 2 + road / 2 + 5, -cell * 3 + road / 2 + 5].forEach((sz, i) => {
const bx = i % 2 ? sz : -sz, bz = i % 2 ? -sz * 0.6 : sz * 0.8;
box(glassG, 6.2, 2.6, 0.12, bx, 1.5, bz);
box(glassG, 0.12, 2.6, 1.6, bx - 3.0, 1.5, bz + 0.8);
box(steelG, 6.6, 0.18, 1.9, bx, 3.0, bz + 0.8);
box(steelG, 4.4, 0.12, 0.5, bx, 0.62, bz + 1.2);
[-2.6, 2.6].forEach((ox) => cyl(steelG, 0.12, 0.12, 2.6, 6, bx + ox, 0.22, bz + 1.5));
box(neonG, 1.4, 0.5, 0.1, bx + 2.2, 3.05, bz + 0.8);
});
const furnish = (x, z) => {
cyl(redG, 0.16, 0.2, 0.9, 8, x, 0.14, z);
cyl(redG, 0.1, 0.1, 0.16, 8, x, 1.02, z);
box(woodG, 1.7, 0.12, 0.56, x + 2.2, 0.55, z);
box(woodG, 1.7, 0.5, 0.1, x + 2.2, 0.95, z - 0.24);
[-0.7, 0.7].forEach((o) => box(steelG, 0.1, 0.55, 0.5, x + 2.2 + o, 0.28, z));
cyl(steelG, 0.34, 0.36, 0.95, 10, x + 4.2, 0.14, z + 0.6);
cyl(steelG, 0.07, 0.08, 1.5, 6, x - 2.2, 0.14, z + 0.7);
box(paintG, 0.34, 0.5, 0.26, x - 2.2, 1.62, z + 0.7);
};
for (let ix = -3; ix <= 3; ix++) furnish(ix * cell + road / 2 + 2.4, -ix * cell * 0.7 + 3.4);
box(paintG, 3.2, 2.5, 2.2, -cell - 8, 1.4, cell * 2 + 6);
box(steelG, 3.6, 0.16, 2.6, -cell - 8, 2.72, cell * 2 + 6);
box(glassG, 3.0, 1.0, 0.1, -cell - 8, 1.9, cell * 2 + 4.86);
const addStatic = (geos, mat, shadow) => {
if (!geos.length) return null;
const m = new THREE.Mesh(G.mergeGeos(geos), mat);
m.castShadow = shadow !== false; m.receiveShadow = true;
scene.add(m);
return m;
};
addStatic(woodG, new THREE.MeshStandardMaterial({ color: 0x9a7a52, roughness: 0.88, metalness: 0.05 }));
addStatic(steelG, new THREE.MeshStandardMaterial({ color: 0x8e979c, roughness: 0.42, metalness: 0.72 }));
addStatic(paintG, new THREE.MeshStandardMaterial({ color: 0xd8d2c6, roughness: 0.55, metalness: 0.15 }));
addStatic(glassG, new THREE.MeshStandardMaterial({ color: 0xa8c8d8, roughness: 0.18, metalness: 0.4, transparent: true, opacity: 0.86 }));
addStatic(neonG, new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffdca8, emissiveIntensity: 1.0, roughness: 0.5 }));
addStatic(whiteG, new THREE.MeshStandardMaterial({ color: 0xe6e4dc, roughness: 0.85, metalness: 0.05 }));
addStatic(redG, new THREE.MeshStandardMaterial({ color: 0xb52f26, roughness: 0.62, metalness: 0.2 }));
this.lampCount = poleGeos.length;
}
};
})();
