(function () {
const G = window.G;
const U = G.U;
const TYPES = {
sedan: { w: 1.86, l: 4.55, maxSpeed: 42, accel: 9.5, brake: 24, turn: 0.95, grip: 7.2 },
sports: { w: 1.98, l: 4.4, maxSpeed: 54, accel: 13.5, brake: 27, turn: 1.08, grip: 8.4 },
suv: { w: 2.04, l: 4.95, maxSpeed: 38, accel: 8.6, brake: 20, turn: 0.8, grip: 6.0 },
police: { w: 1.94, l: 4.75, maxSpeed: 48, accel: 12.2, brake: 25, turn: 0.98, grip: 7.8 }
};
function profileMesh(pts, width, mat, opts) {
opts = opts || {};
const shape = new THREE.Shape();
shape.moveTo(pts[0][0], pts[0][1]);
for (let i = 1; i < pts.length; i++) shape.lineTo(pts[i][0], pts[i][1]);
shape.closePath();
const geo = new THREE.ExtrudeGeometry(shape, {
depth: width, bevelEnabled: true, bevelThickness: 0.055,
bevelSize: opts.bevel === undefined ? 0.07 : opts.bevel, bevelSegments: 2, curveSegments: 2
});
geo.rotateY(Math.PI / 2);
geo.translate(-width / 2, 0, 0);
const mesh = new THREE.Mesh(geo, mat);
mesh.castShadow = true; mesh.receiveShadow = true;
return mesh;
}
function quad(a, b, c, d, mat) {
const g = new THREE.BufferGeometry();
g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(
a.concat(b, c, a, c, d)), 3));
g.computeVertexNormals();
return new THREE.Mesh(g, mat);
}
G.buildCarMesh = function (opts) {
opts = opts || {};
const type = opts.type || 'sedan';
const P = TYPES[type];
const color = opts.color !== undefined ? opts.color : 0xb63a32;
const W = P.w, L = P.l;
const group = new THREE.Group();
const bodyG = new THREE.Group();
group.add(bodyG);
const bodyMat = new THREE.MeshStandardMaterial({ color, roughness: 0.34, metalness: 0.5, envMapIntensity: 0.95 });
const darkMat = new THREE.MeshStandardMaterial({ color: 0x17191c, roughness: 0.62, metalness: 0.35 });
const glassMat = new THREE.MeshStandardMaterial({
color: 0x243447, roughness: 0.14, metalness: 0.72, envMapIntensity: 1.2,
transparent: true, opacity: 0.92, side: THREE.DoubleSide
});
const chromeMat = new THREE.MeshStandardMaterial({ color: 0xb9bec4, roughness: 0.22, metalness: 0.95 });
const headMat = new THREE.MeshStandardMaterial({ color: 0xfff8e0, emissive: 0xffe9b0, emissiveIntensity: 1.1, roughness: 0.3 });
const tailMat = new THREE.MeshStandardMaterial({ color: 0x6e0f08, emissive: 0xff2412, emissiveIntensity: 0.85, roughness: 0.4 });
const tyreMat = new THREE.MeshStandardMaterial({ color: 0x0f1012, roughness: 0.95 });
const rimMat = new THREE.MeshStandardMaterial({ color: 0x8d9298, roughness: 0.32, metalness: 0.9 });
const isSports = type === 'sports';
const isSuv = type === 'suv';
const rideH = isSports ? 0.22 : isSuv ? 0.36 : 0.26;
const wheelR = isSuv ? 0.42 : isSports ? 0.36 : 0.37;
const beltY = isSports ? 0.94 : isSuv ? 1.26 : 1.08;
const bodyPts = isSports ? [
[-L / 2, rideH + 0.12],
[-L / 2 + 0.08, rideH + 0.42],
[-L / 2 + 0.42, beltY - 0.28],
[-L * 0.24, beltY - 0.06],
[L * 0.20, beltY - 0.04],
[L * 0.36, beltY - 0.14],
[L / 2 - 0.3, beltY - 0.34],
[L / 2 - 0.06, beltY - 0.52],
[L / 2, rideH + 0.1],
[L / 2, rideH + 0.12]
] : [
[-L / 2, rideH],
[-L / 2 + 0.05, rideH + 0.3],
[-L / 2 + 0.3, beltY - 0.3],
[-L * 0.28, beltY - 0.14],
[L * 0.16, beltY - 0.1],
[L * 0.38, beltY - 0.18],
[L / 2 - 0.26, beltY - 0.28],
[L / 2 - 0.04, beltY - 0.46],
[L / 2, rideH + 0.06],
[L / 2, rideH]
];
bodyG.add(profileMesh(bodyPts, W, bodyMat));
const cabRear = isSports ? -1.62 : isSuv ? -2.0 : -1.5;
const cabFront = isSports ? 0.92 : isSuv ? 1.45 : 1.05;
const roofH = beltY + (isSports ? 0.28 : isSuv ? 0.5 : 0.44);
const cabPts = isSports ? [
[cabRear, beltY + 0.02],
[cabRear + 0.55, beltY + 0.16],
[-0.95, roofH],
[0.28, roofH + 0.01],
[cabFront, beltY + 0.02],
[cabFront, beltY - 0.06],
[cabRear, beltY - 0.06]
] : [
[cabRear, beltY - 0.06],
[cabRear + 0.42, roofH],
[cabFront - 0.72, roofH + 0.02],
[cabFront, beltY - 0.02],
[cabFront, beltY - 0.08],
[cabRear, beltY - 0.08]
];
const cabW = W - 0.2;
bodyG.add(profileMesh(cabPts, cabW, bodyMat, { bevel: 0.025 }));
const hw = cabW / 2 + 0.035;
const roofZ0 = isSports ? -1.02 : cabRear + 0.44;
const roofZ1 = isSports ? 0.3 : cabFront - 0.74;
const zMid = (cabRear + cabFront) / 2 + (isSports ? -0.1 : 0.04);
bodyG.add(quad(
[-hw * 0.94, beltY + 0.03, cabFront + 0.03], [hw * 0.94, beltY + 0.03, cabFront + 0.03],
[hw * 0.92, roofH + 0.01, roofZ1], [-hw * 0.92, roofH + 0.01, roofZ1], glassMat));
bodyG.add(quad(
[-hw * 0.92, beltY + 0.02, cabRear - 0.03], [hw * 0.92, beltY + 0.02, cabRear - 0.03],
[hw * 0.90, roofH - 0.01, roofZ0], [-hw * 0.90, roofH - 0.01, roofZ0], glassMat));
[-1, 1].forEach((sd) => {
const x = sd * hw;
const yB = beltY + 0.04, yT = roofH - 0.06;
bodyG.add(quad([x, yB, roofZ0 + 0.05], [x, yB, zMid - 0.07],
[x, yT, zMid - 0.07], [x, yT, roofZ0 + 0.05], glassMat));
bodyG.add(quad([x, yB, zMid + 0.07], [x, yB, roofZ1 - 0.02],
[x, yT, roofZ1 - 0.02], [x, yT, zMid + 0.07], glassMat));
const sill = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.045, roofZ1 - roofZ0), chromeMat);
sill.position.set(sd * (cabW / 2 + 0.008), beltY + 0.05, (roofZ0 + roofZ1) / 2);
bodyG.add(sill);
const bp = new THREE.Mesh(new THREE.BoxGeometry(0.045, yT - yB + 0.05, 0.13), darkMat);
bp.position.set(sd * (cabW / 2 + 0.01), (yB + yT) / 2, zMid);
bodyG.add(bp);
});
const roofGeo = new THREE.BoxGeometry(cabW - 0.06, 0.05, roofZ1 - roofZ0 + 0.16);
const roof = new THREE.Mesh(roofGeo, bodyMat);
roof.position.set(0, roofH + 0.02, (roofZ0 + roofZ1) / 2);
roof.castShadow = true;
bodyG.add(roof);
[-1, 1].forEach((sd) => {
const rail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.03, roofZ1 - roofZ0), darkMat);
rail.position.set(sd * (cabW / 2 - 0.09), roofH + 0.055, (roofZ0 + roofZ1) / 2);
bodyG.add(rail);
});
const seatMat = new THREE.MeshStandardMaterial({ color: 0x2b211c, roughness: 0.85 });
const dashMat = new THREE.MeshStandardMaterial({ color: 0x141416, roughness: 0.7 });
const dash = new THREE.Mesh(new THREE.BoxGeometry(cabW - 0.14, 0.22, 0.3), dashMat);
dash.position.set(0, beltY + 0.14, roofZ1 - 0.18);
dash.scale.y = 0.8;
bodyG.add(dash);
const sw = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.026, 6, 14), dashMat);
sw.rotation.y = Math.PI / 2;
sw.rotation.x = 0.3;
sw.position.set(-0.34, beltY + 0.24, roofZ1 - 0.36);
bodyG.add(sw);
const hInt = Math.max(0.26, roofH - beltY);
const seatAt = (x, z) => {
const base = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.08, 0.5), seatMat);
base.position.set(x, beltY + 0.06, z);
bodyG.add(base);
const back = new THREE.Mesh(new THREE.BoxGeometry(0.44, hInt * 0.82, 0.11), seatMat);
back.position.set(x, beltY + hInt * 0.46, z - 0.26);
back.rotation.x = -0.1;
bodyG.add(back);
};
seatAt(-0.38, 0.14); seatAt(0.38, 0.14);
seatAt(-0.38, -0.66); seatAt(0.38, -0.66);
const beltTrim = new THREE.Mesh(new THREE.BoxGeometry(W + 0.012, 0.05, L * 0.52), darkMat);
beltTrim.position.set(0, beltY - 0.09, 0);
bodyG.add(beltTrim);
const skirt = new THREE.Mesh(new THREE.BoxGeometry(W + 0.006, 0.1, L * 0.46), darkMat);
skirt.position.set(0, rideH + 0.06, 0);
bodyG.add(skirt);
const wheels = [];
const wx = W / 2 - 0.03, wz = L / 2 - (isSuv ? 0.95 : 0.82);
[[-wx, wz, true], [wx, wz, true], [-wx, -wz, false], [wx, -wz, false]].forEach(([x, z, front]) => {
const pivot = new THREE.Group();
pivot.position.set(x, wheelR, z);
const tg = new THREE.CylinderGeometry(wheelR, wheelR, 0.26, 18);
tg.rotateZ(Math.PI / 2);
const tm = new THREE.Mesh(tg, tyreMat);
tm.castShadow = true;
pivot.add(tm);
const hub = new THREE.Mesh(new THREE.CylinderGeometry(wheelR * 0.19, wheelR * 0.19, 0.3, 12), rimMat);
hub.rotation.z = Math.PI / 2;
pivot.add(hub);
for (let k = 0; k < 8; k++) {
const a = (k / 8) * Math.PI * 2;
const sp = new THREE.Mesh(new THREE.BoxGeometry(0.045, wheelR * 0.46, 0.07), rimMat);
sp.position.set(0, Math.sin(a) * wheelR * 0.3, Math.cos(a) * wheelR * 0.3);
sp.rotation.x = -a;
pivot.add(sp);
}
const lip = new THREE.Mesh(new THREE.TorusGeometry(wheelR * 0.53, 0.022, 5, 16), chromeMat);
lip.rotation.y = Math.PI / 2;
pivot.add(lip);
const cal = new THREE.Mesh(new THREE.BoxGeometry(0.06, wheelR * 0.5, wheelR * 0.36),
new THREE.MeshStandardMaterial({ color: 0xd5482f, roughness: 0.4, metalness: 0.5 }));
cal.position.set(x > 0 ? -0.02 : 0.02, 0, 0);
pivot.add(cal);
const arch = new THREE.Mesh(new THREE.TorusGeometry(wheelR * 1.14, 0.032, 5, 14, Math.PI), darkMat);
arch.position.set(x + (x > 0 ? -0.02 : 0.02), wheelR + 0.02, z);
arch.rotation.y = Math.PI / 2;
arch.rotation.z = Math.PI;
bodyG.add(arch);
bodyG.add(pivot);
wheels.push({ pivot, mesh: tm, front });
});
[-1, 1].forEach((s) => {
const hl = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.085, 0.05), headMat);
hl.position.set(s * (W * 0.3), beltY - 0.34, L / 2 + 0.005);
hl.rotation.x = -0.12;
bodyG.add(hl);
const tl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.1, 0.05), tailMat);
tl.position.set(s * (W * 0.29), beltY - 0.3, -L / 2 - 0.015);
bodyG.add(tl);
});
const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.16),
new THREE.MeshStandardMaterial({ color: 0xd9dcd2, roughness: 0.6, metalness: 0.1 }));
plate.position.set(0, rideH + 0.12, -L / 2 - 0.01);
plate.rotation.y = Math.PI;
bodyG.add(plate);
const bumperF = new THREE.Mesh(new THREE.BoxGeometry(W - 0.1, 0.16, 0.16), darkMat);
bumperF.position.set(0, rideH + 0.02, L / 2 - 0.04);
bodyG.add(bumperF);
const grille = new THREE.Mesh(new THREE.BoxGeometry(W * 0.52, 0.12, 0.06), chromeMat);
grille.position.set(0, beltY - 0.38, L / 2 - 0.02);
bodyG.add(grille);
[-1, 1].forEach((s) => {
const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.2), darkMat);
mirror.position.set(s * (W / 2 + 0.02), beltY + 0.02, cabFront - 0.05);
bodyG.add(mirror);
});
if (isSports) {
const spoiler = new THREE.Mesh(new THREE.BoxGeometry(W * 0.74, 0.035, 0.2), darkMat);
spoiler.position.set(0, beltY - 0.06, -L / 2 + 0.36);
bodyG.add(spoiler);
const ex = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.1, 8), chromeMat);
ex.rotation.x = Math.PI / 2;
ex.position.set(W * 0.22, rideH + 0.05, -L / 2 + 0.12);
bodyG.add(ex);
}
const blob = new THREE.Mesh(new THREE.PlaneGeometry(W * 1.55, L * 1.18),
new THREE.MeshBasicMaterial({ map: G.Tex.blob(), transparent: true, opacity: 0.5, depthWrite: false }));
blob.rotation.x = -Math.PI / 2;
blob.position.y = 0.02;
group.add(blob);
let siren = null;
if (type === 'police') {
const stripe = new THREE.Mesh(new THREE.BoxGeometry(W + 0.014, 0.34, L * 0.62), darkMat);
stripe.position.set(0, beltY - 0.28, -0.1);
bodyG.add(stripe);
const deco = new THREE.Mesh(new THREE.BoxGeometry(W + 0.016, 0.05, L * 0.5),
new THREE.MeshStandardMaterial({ color: 0xf0f2ee, roughness: 0.6 }));
deco.position.set(0, beltY - 0.12, -0.1);
bodyG.add(deco);
const barRed = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.1, 0.26),
new THREE.MeshStandardMaterial({ color: 0x3a0505, emissive: 0xff1c0c, emissiveIntensity: 1.2 }));
const barBlue = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.1, 0.26),
new THREE.MeshStandardMaterial({ color: 0x05093a, emissive: 0x1e42ff, emissiveIntensity: 1.2 }));
barRed.position.set(-0.33, roofH + 0.14, roof.position.z);
barBlue.position.set(0.33, roofH + 0.14, roof.position.z);
bodyG.add(barRed); bodyG.add(barBlue);
siren = { red: barRed, blue: barBlue };
}
return { group, bodyG, wheels, siren, dims: { W, L } };
};
G.Vehicle = class {
constructor(scene, opts) {
opts = opts || {};
this.type = opts.type || 'sedan';
this.color = opts.color !== undefined ? opts.color : 0xb63a32;
const P = TYPES[this.type];
const built = G.buildCarMesh(opts);
this.parts = built;
this.group = built.group;
this.bodyG = built.bodyG;
this.wheels = built.wheels;
this.siren = built.siren;
this.dims = built.dims;
this.P = P;
this.x = opts.x || 0;
this.z = opts.z || 0;
this.heading = opts.heading || 0;
this.vx = 0; this.vz = 0;
this.steer = 0;
this.wheelSpin = 0;
this.health = 100;
this.occupied = false;
this.ai = opts.ai || null;
this.name = opts.name || '车辆';
this.impact = 0;
this.age = 0;
this.dead = false;
this.tailMat = null;
this.group.traverse((o) => {
if (o.isMesh && o.material && o.material.emissive && o.material.emissive.getHex() === 0xff2412) this.tailMat = o.material;
});
this.group.position.set(this.x, 0, this.z);
this.group.rotation.y = this.heading;
scene.add(this.group);
}
get forwardSpeed() {
const fx = Math.sin(this.heading), fz = Math.cos(this.heading);
return this.vx * fx + this.vz * fz;
}
get speedKmh() { return Math.abs(this.forwardSpeed) * 3.6; }
placeAt(x, z, heading) {
this.x = x; this.z = z; this.heading = heading;
this.vx = this.vz = 0;
this.group.position.set(x, 0, z);
this.group.rotation.y = heading;
}
update(dt, ctrl, colliders, world) {
const P = this.P;
const throttle = U.clamp(ctrl.throttle || 0, -1, 1);
const steerIn = U.clamp(ctrl.steer || 0, -1, 1);
const handbrake = !!ctrl.handbrake;
const maxSteer = 0.55 * (1 - Math.min(Math.abs(this.forwardSpeed) / (P.maxSpeed * 1.3), 0.62));
this.steer = U.damp(this.steer, steerIn * maxSteer, 9, dt);
const fx = Math.sin(this.heading), fz = Math.cos(this.heading);
const rx = Math.cos(this.heading), rz = -Math.sin(this.heading);
let vF = this.vx * fx + this.vz * fz;
let vR = this.vx * rx + this.vz * rz;
let force = 0;
if (throttle > 0.02) {
if (vF < -0.5) force = -P.brake;
else force = P.accel * throttle * (vF < P.maxSpeed * 0.92 ? 1 : 0.15);
} else if (throttle < -0.02) {
if (vF > 1) force = P.brake * throttle;
else force = -P.accel * 0.45 * -throttle;
}
if (handbrake && Math.abs(vF) > 1) force += -U.sign(vF) * P.brake * 0.55;
vF += force * dt;
vF -= U.sign(vF) * (0.0007 * vF * vF + 0.9) * dt;
if (Math.abs(vF) < 0.15 && throttle < 0.02) vF = 0;
const grip = handbrake ? 1.1 : P.grip;
vR *= Math.exp(-grip * dt);
if (Math.abs(vF) > 0.4) {
const dir = U.sign(vF);
let turn = this.steer * P.turn * dt * Math.min(Math.abs(vF) / 7, 1.35) * dir;
if (handbrake && Math.abs(vF) > 6) turn *= 1.35;
this.heading += turn;
vR += dir * turn * (handbrake && Math.abs(vF) > 8 ? 26 : 8) * dt;
}
const nfx = Math.sin(this.heading), nfz = Math.cos(this.heading);
const nrx = Math.cos(this.heading), nrz = -Math.sin(this.heading);
this.vx = nfx * vF + nrx * vR;
this.vz = nfz * vF + nrz * vR;
this.x += this.vx * dt;
this.z += this.vz * dt;
this.age += dt;
this.impact = Math.max(0, this.impact - dt * 3);
if (colliders) {
const pts = [[0, 0, 1.6], [0, 0, -1.6], [1.25, 1.25, 0], [-1.25, 1.25, 0]];
for (const [ox, oz, r] of pts) {
const px = this.x + nfx * oz + nrx * ox;
const pz = this.z + nfz * oz + nrz * ox;
const proxy = { x: px, z: pz };
const hits = colliders.resolve(proxy, px, pz, r);
if (hits.length) {
this.x += proxy.x - px;
this.z += proxy.z - pz;
const h = hits[0];
const vn = this.vx * h.n.x + this.vz * h.n.z;
if (vn < 0) {
this.vx -= h.n.x * vn * 1.3;
this.vz -= h.n.z * vn * 1.3;
this.vx *= 0.74; this.vz *= 0.74;
const strength = Math.abs(vn);
if (strength > 3.5) {
this.impact = Math.min(1, strength / 22);
this.health -= strength * 1.6;
if (this.ai && this.ai.onImpact) this.ai.onImpact(this, strength);
}
}
}
}
}
if (world) {
const lim = C_LIMIT;
this.x = U.clamp(this.x, -lim, lim + 260);
this.z = U.clamp(this.z, -lim, lim);
}
this.group.position.set(this.x, 0, this.z);
this.group.rotation.y = this.heading;
this.wheelSpin += vF * dt / 0.36;
for (const w of this.wheels) {
if (w.front) w.pivot.rotation.y = this.steer * 0.9;
w.mesh.rotation.x = this.wheelSpin;
}
const targetRoll = U.clamp(-vR * 0.035 - this.steer * 0.16 * Math.min(Math.abs(vF) / 12, 1), -0.14, 0.14);
this.bodyG.rotation.z = U.damp(this.bodyG.rotation.z, targetRoll, 8, dt);
const targetPitch = U.clamp((force > 0 ? -0.03 : 0.04) * Math.min(Math.abs(force) / 12, 1), -0.05, 0.06);
this.bodyG.rotation.x = U.damp(this.bodyG.rotation.x, targetPitch, 6, dt);
const braking = (throttle < -0.02 && vF > 1) || handbrake;
if (this.tailMat) this.tailMat.emissiveIntensity = braking ? 3.0 : 0.85;
if (this.siren) {
const p = (this.age * 2.4) % 1;
this.siren.red.material.emissiveIntensity = p < 0.5 ? 3.2 : 0.15;
this.siren.blue.material.emissiveIntensity = p < 0.5 ? 0.15 : 3.2;
}
if (this.health < 35) {
if (!this.smoke) {
const m = new THREE.Mesh(new THREE.SphereGeometry(0.65, 6, 5),
new THREE.MeshBasicMaterial({ color: 0x2c2c2c, transparent: true, opacity: 0.3, depthWrite: false }));
m.position.set(0, 0.75, this.dims.L * 0.3);
this.bodyG.add(m);
this.smoke = m;
}
this.smoke.scale.setScalar(1 + (this.age * 0.6 % 1) * 1.6);
this.smoke.material.opacity = 0.3 * (1 - (this.age * 0.6 % 1));
}
}
dispose(scene) {
scene.remove(this.group);
this.group.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
}
};
const C_LIMIT = G.WORLD_CONST.HALF;
G.VEHICLE_TYPES = TYPES;
})();
