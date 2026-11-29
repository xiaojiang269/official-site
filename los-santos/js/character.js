(function () {
const G = window.G;
const U = G.U;
G.buildHuman = function (opts) {
opts = opts || {};
const skin = opts.skin !== undefined ? opts.skin : 0xc08a63;
const shirt = opts.shirt !== undefined ? opts.shirt : 0x2d4a63;
const pants = opts.pants !== undefined ? opts.pants : 0x27303a;
const hair = opts.hair !== undefined ? opts.hair : 0x1b1512;
const skinMat = new THREE.MeshStandardMaterial({ color: skin, roughness: 0.78 });
const skinDark = new THREE.MeshStandardMaterial({ color: 0x9c6a48, roughness: 0.82 });
const shirtMat = new THREE.MeshStandardMaterial({ color: shirt, roughness: 0.76 });
const shirtDark = new THREE.MeshStandardMaterial({ color: 0x1f333f, roughness: 0.8 });
const pantsMat = new THREE.MeshStandardMaterial({ color: pants, roughness: 0.85 });
const hairMat = new THREE.MeshStandardMaterial({ color: hair, roughness: 0.92 });
const shoeMat = new THREE.MeshStandardMaterial({ color: 0x17181a, roughness: 0.72 });
const metalMat = new THREE.MeshStandardMaterial({ color: 0xc9ccd0, roughness: 0.35, metalness: 0.8 });
const darkMat = new THREE.MeshStandardMaterial({ color: 0x0b0d0f, roughness: 0.24, metalness: 0.6 });
const lipMat = new THREE.MeshStandardMaterial({ color: 0x7d4a3c, roughness: 0.7 });
const root = new THREE.Group();
const body = new THREE.Group();
root.add(body);
const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.255, 0.215, 0.6, 18), shirtMat);
torso.scale.z = 0.62;
torso.position.y = 1.18;
torso.castShadow = true;
body.add(torso);
const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.262, 0.255, 0.26, 18), shirtMat);
chest.scale.z = 0.63;
chest.position.y = 1.39;
body.add(chest);
const shoulders = new THREE.Mesh(new THREE.CapsuleGeometry(0.098, 0.4, 6, 12), shirtMat);
shoulders.rotation.z = Math.PI / 2;
shoulders.scale.z = 0.78;
shoulders.position.y = 1.475;
shoulders.castShadow = true;
body.add(shoulders);
const collar = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.05, 0.22), shirtDark);
collar.position.set(0, 1.545, 0.02);
body.add(collar);
const waist = new THREE.Mesh(new THREE.CylinderGeometry(0.218, 0.232, 0.24, 16), pantsMat);
waist.scale.z = 0.66;
waist.position.y = 0.85;
body.add(waist);
const belt = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.06, 0.3),
new THREE.MeshStandardMaterial({ color: 0x3a2a1d, roughness: 0.6 }));
belt.position.y = 0.95;
body.add(belt);
const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.045, 0.03), metalMat);
buckle.position.set(0, 0.95, 0.155);
body.add(buckle);
const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.082, 0.1, 10), skinDark);
neck.position.y = 1.55;
body.add(neck);
const headG = new THREE.Group();
headG.position.y = 1.66;
body.add(headG);
const head = new THREE.Mesh(new THREE.SphereGeometry(0.145, 18, 14), skinMat);
head.scale.set(0.93, 1.06, 0.9);
head.castShadow = true;
headG.add(head);
const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.11, 0.18), skinMat);
jaw.position.set(0, -0.09, 0.012);
headG.add(jaw);
[-1, 1].forEach((s) => {
const ear = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), skinMat);
ear.scale.set(0.55, 1.25, 0.85);
ear.position.set(s * 0.132, 0.0, -0.008);
headG.add(ear);
});
const hairCap = new THREE.Mesh(
new THREE.SphereGeometry(0.152, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.62), hairMat);
hairCap.scale.set(0.94, 1.12, 0.92);
hairCap.position.y = 0.015;
hairCap.castShadow = true;
headG.add(hairCap);
const hairBack = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.13, 0.09), hairMat);
hairBack.position.set(0, -0.0, -0.115);
headG.add(hairBack);
[-1, 1].forEach((s) => {
const brow = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.014, 0.018), hairMat);
brow.position.set(s * 0.05, 0.038, 0.122);
headG.add(brow);
});
const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.06, 0.035), skinMat);
bridge.position.set(0, 0.015, 0.126);
headG.add(bridge);
const nose = new THREE.Mesh(new THREE.SphereGeometry(0.026, 10, 8), skinMat);
nose.scale.set(0.95, 0.72, 1.0);
nose.position.set(0, -0.018, 0.138);
headG.add(nose);
const lips = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.018, 0.016), lipMat);
lips.position.set(0, -0.082, 0.118);
headG.add(lips);
const stubble = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.035, 0.02),
new THREE.MeshStandardMaterial({ color: 0x5d4638, roughness: 0.9, transparent: true, opacity: 0.55 }));
stubble.position.set(0, -0.10, 0.108);
headG.add(stubble);
const glasses = new THREE.Mesh(new THREE.BoxGeometry(0.225, 0.055, 0.05), darkMat);
glasses.position.set(0, 0.012, 0.126);
headG.add(glasses);
const frame = new THREE.Mesh(new THREE.BoxGeometry(0.245, 0.014, 0.014), metalMat);
frame.position.set(0, 0.041, 0.13);
headG.add(frame);
const mkLimb = (mat, w, len, x, y, z) => {
const pivot = new THREE.Group();
pivot.position.set(x, y, z);
const m = new THREE.Mesh(new THREE.BoxGeometry(w, len, w), mat);
m.position.y = -len / 2;
m.castShadow = true;
pivot.add(m);
body.add(pivot);
return pivot;
};
const armL = mkLimb(shirtMat, 0.15, 0.58, -0.345, 1.42, 0);
const armR = mkLimb(shirtMat, 0.15, 0.58, 0.345, 1.42, 0);
[armL, armR].forEach((a) => {
const cuff = new THREE.Mesh(new THREE.BoxGeometry(0.155, 0.04, 0.155), shirtDark);
cuff.position.y = -0.55;
a.add(cuff);
});
const foreL = mkLimb(skinMat, 0.13, 0.34, 0, -0.58, 0);
const foreR = mkLimb(skinMat, 0.13, 0.34, 0, -0.58, 0);
armL.add(foreL); armR.add(foreR);
[foreL, foreR].forEach((f) => {
const palm = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.095, 0.055), skinMat);
palm.position.y = -0.36;
f.add(palm);
for (let i = 0; i < 4; i++) {
const fin = new THREE.Mesh(new THREE.BoxGeometry(0.017, 0.06, 0.02), skinMat);
fin.position.set(-0.03 + i * 0.02, -0.435, 0.006);
fin.rotation.x = 0.12;
f.add(fin);
}
const thumb = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.05, 0.022), skinMat);
thumb.position.set(0.05, -0.375, 0.01);
thumb.rotation.z = -0.5;
f.add(thumb);
});
const legL = mkLimb(pantsMat, 0.19, 0.82, -0.135, 0.8, 0);
const legR = mkLimb(pantsMat, 0.19, 0.82, 0.135, 0.8, 0);
const shinL = mkLimb(pantsMat, 0.17, 0.42, 0, -0.82, 0);
const shinR = mkLimb(pantsMat, 0.17, 0.42, 0, -0.82, 0);
legL.add(shinL); legR.add(shinR);
[shinL, shinR].forEach((s) => {
const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.115, 0.29), shoeMat);
shoe.position.set(0, -0.44, 0.05);
s.add(shoe);
const toe = new THREE.Mesh(new THREE.SphereGeometry(0.098, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), shoeMat);
toe.scale.set(1, 0.62, 1.1);
toe.rotation.x = -Math.PI / 2;
toe.position.set(0, -0.44, 0.195);
s.add(toe);
for (let i = 0; i < 3; i++) {
const lace = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.012, 0.02),
new THREE.MeshStandardMaterial({ color: 0xdadcd8, roughness: 0.8 }));
lace.position.set(0, -0.383, 0.02 + i * 0.035);
s.add(lace);
}
const sole = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.035, 0.31),
new THREE.MeshStandardMaterial({ color: 0x2b2c2e, roughness: 0.9 }));
sole.position.set(0, -0.495, 0.06);
s.add(sole);
});
const pistol = new THREE.Group();
const pm = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.12, 0.26),
new THREE.MeshStandardMaterial({ color: 0x22262a, roughness: 0.4, metalness: 0.8 }));
pistol.add(pm);
const grip = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.16, 0.09),
new THREE.MeshStandardMaterial({ color: 0x15181b, roughness: 0.8 }));
grip.position.set(0, -0.11, -0.06);
pistol.add(grip);
pistol.position.set(0, -0.62, 0.14);
pistol.visible = false;
foreR.add(pistol);
const blob = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1),
new THREE.MeshBasicMaterial({ map: G.Tex.blob(), transparent: true, opacity: 0.5, depthWrite: false }));
blob.rotation.x = -Math.PI / 2;
blob.position.y = 0.015;
root.add(blob);
return {
root, body, armL, armR, foreL, foreR, legL, legR, shinL, shinR,
head, headG, pistol, torso, chest, collar
};
};
G.Character = class {
constructor(scene, opts) {
opts = opts || {};
this.parts = G.buildHuman(opts);
this.root = this.parts.root;
this.scene = scene;
this.x = opts.x || 0;
this.z = opts.z || 0;
this.heading = opts.heading || 0;
this.y = 0;
this.cycle = Math.random() * 6.28;
this.pistolOut = false;
this.sprintBlend = 0;
this.aimBlend = 0;
this.root.position.set(this.x, 0, this.z);
this.root.rotation.y = this.heading;
scene.add(this.root);
}
setPos(x, z) { this.x = x; this.z = z; }
setHeading(h) { this.heading = h; }
animate(dt, moveSpeed, sprint) {
const p = this.parts;
const walkAmp = U.clamp(moveSpeed / 4.2, 0, 1.5);
this.cycle += dt * (2.4 + moveSpeed * 1.5);
const swing = Math.sin(this.cycle) * 0.62 * walkAmp;
const armSwing = Math.sin(this.cycle + Math.PI) * 0.5 * walkAmp;
this.sprintBlend = U.damp(this.sprintBlend, sprint ? 1 : 0, 8, dt);
const lean = this.sprintBlend * 0.16;
p.legL.rotation.x = swing;
p.legR.rotation.x = -swing;
p.shinL.rotation.x = Math.max(0, -swing) * 0.7;
p.shinR.rotation.x = Math.max(0, swing) * 0.7;
if (this.pistolOut) {
this.aimBlend = U.damp(this.aimBlend, 1, 10, dt);
const aim = -1.45 * this.aimBlend;
p.armR.rotation.x = U.lerp(-armSwing, aim, this.aimBlend);
p.foreR.rotation.x = U.lerp(0.1, -0.12, this.aimBlend);
p.armL.rotation.x = armSwing;
p.foreL.rotation.x = -0.25;
} else {
this.aimBlend = U.damp(this.aimBlend, 0, 10, dt);
p.armR.rotation.x = -armSwing;
p.armL.rotation.x = armSwing;
p.foreR.rotation.x = -0.18;
p.foreL.rotation.x = -0.18;
}
p.body.position.y = Math.abs(Math.sin(this.cycle)) * 0.055 * walkAmp;
p.body.rotation.x = U.damp(p.body.rotation.x, lean, 8, dt);
p.body.rotation.z = Math.sin(this.cycle) * 0.02 * walkAmp;
const headYaw = moveSpeed > 0.2
? Math.sin(this.cycle * 0.5) * 0.035 * walkAmp
: Math.sin(performance.now() * 0.0009) * 0.12;
p.headG.rotation.y = U.damp(p.headG.rotation.y, headYaw, 6, dt);
p.headG.rotation.x = U.damp(p.headG.rotation.x, -0.02 + lean * 0.5, 6, dt);
if (moveSpeed < 0.2) {
p.torso.position.y = 1.18 + Math.sin(performance.now() * 0.0022) * 0.012;
p.chest.position.y = 1.39 + Math.sin(performance.now() * 0.0022) * 0.01;
}
this.root.position.set(this.x, this.y, this.z);
this.root.rotation.y = this.heading;
}
setPistol(on) {
this.pistolOut = on;
this.parts.pistol.visible = on;
}
dispose() {
this.scene.remove(this.root);
}
};
})();
