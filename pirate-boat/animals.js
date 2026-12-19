// 동물·장식·배 모델: 모두 three.js 기본 도형으로 만든 귀여운 로우폴리 모델
import * as THREE from './lib/three.module.min.js';

const grad = new THREE.DataTexture(new Uint8Array([110, 190, 255]), 3, 1, THREE.RedFormat);
grad.minFilter = grad.magFilter = THREE.NearestFilter;
grad.needsUpdate = true;

const mats = new Map();
export function M(color) {
  let m = mats.get(color);
  if (!m) { m = new THREE.MeshToonMaterial({ color, gradientMap: grad }); mats.set(color, m); }
  return m;
}
export const G = {
  sph: new THREE.SphereGeometry(1, 16, 12),
  sphLo: new THREE.SphereGeometry(1, 9, 7),
  box: new THREE.BoxGeometry(1, 1, 1),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 12),
  cone: new THREE.ConeGeometry(1, 1, 12),
  cone4: new THREE.ConeGeometry(1, 1, 5),
  rock: new THREE.DodecahedronGeometry(1, 0),
  torus: new THREE.TorusGeometry(1, 0.09, 6, 20),
};

// 도형 하나 추가: P(부모, 도형, 색, [위치], [크기], [회전])
export function P(parent, geo, color, pos, scl, rot) {
  const m = new THREE.Mesh(geo, M(color));
  if (pos) m.position.set(pos[0], pos[1], pos[2]);
  if (scl) m.scale.set(scl[0], scl[1], scl[2]);
  if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
  parent.add(m);
  return m;
}
function grp(parent, pos) {
  const g = new THREE.Group();
  if (pos) g.position.set(pos[0], pos[1], pos[2]);
  parent.add(g);
  return g;
}
// 귀여운 눈 (+z 쪽을 바라봄)
function eyes(parent, x, y, z, s, spread = 0) {
  for (const sd of [-1, 1]) {
    const ex = x + sd * spread;
    P(parent, G.sph, 0xffffff, [ex, y, z], [s, s, s * 0.8]);
    P(parent, G.sph, 0x1a1a2a, [ex + sd * s * 0.05, y + s * 0.05, z + s * 0.55], [s * 0.55, s * 0.6, s * 0.45]);
    P(parent, G.sph, 0xffffff, [ex + sd * s * 0.05 + s * 0.15, y + s * 0.3, z + s * 0.85], [s * 0.18, s * 0.18, s * 0.1]);
  }
}
function legs(parent, color, pts, r, h) {
  return pts.map(([x, z]) => P(parent, G.cyl, color, [x, h / 2, z], [r, h, r]));
}
const S = Math.sin, C = Math.cos;

// ───────────────────────── 바다 동물 ─────────────────────────
function dolphin() {
  const root = new THREE.Group(); const b = grp(root);
  P(b, G.sph, 0x4f9fe0, [0, 0, 0], [0.8, 0.75, 2.1]);
  P(b, G.sph, 0xeaf4ff, [0, -0.22, 0.2], [0.66, 0.55, 1.8]);
  P(b, G.sph, 0x4f9fe0, [0, -0.1, 2.15], [0.3, 0.26, 0.6]);
  P(b, G.cone, 0x3b82c4, [0, 0.85, -0.3], [0.12, 0.9, 0.5], [-0.5, 0, 0]);
  P(b, G.sph, 0x3b82c4, [0, 0, -2.3], [0.9, 0.12, 0.4]);
  P(b, G.sph, 0x3b82c4, [0.85, -0.4, 0.5], [0.5, 0.08, 0.3], [0, 0, -0.5]);
  P(b, G.sph, 0x3b82c4, [-0.85, -0.4, 0.5], [0.5, 0.08, 0.3], [0, 0, 0.5]);
  eyes(b, 0, 0.3, 1.25, 0.22, 0.5);
  const seed = Math.random() * 10;
  return { root, labelY: 4.5, splashy: true, update(t, g) {
    const per = g < 4 ? 1.8 : 3.2;
    const p = ((t + seed) % per) / per;
    const j = 0.5;
    if (p < j) {
      const q = p / j;
      b.position.y = S(q * Math.PI) * 3.2 - 0.6;
      b.position.z = (q - 0.5) * 7;
      b.rotation.x = (q - 0.5) * 1.8;
      b.visible = true;
    } else { b.position.y = -3; b.visible = false; }
  } };
}

function whale(body = 0x3f6fb5, belly = 0xdfe9f5, label = 5.5) {
  const root = new THREE.Group(); const b = grp(root);
  P(b, G.sph, body, [0, 0, 0], [2.3, 2, 3.4]);
  P(b, G.sph, belly, [0, -0.6, 0.4], [2, 1.5, 3.0]);
  P(b, G.sph, body, [0, 0.2, -3.6], [0.6, 0.5, 1.2]);
  P(b, G.sph, body, [0, 0.4, -4.6], [1.8, 0.18, 0.7]);
  P(b, G.sph, body, [2.1, -0.6, 0.8], [1.2, 0.15, 0.7], [0, 0.4, -0.6]);
  P(b, G.sph, body, [-2.1, -0.6, 0.8], [1.2, 0.15, 0.7], [0, -0.4, 0.6]);
  if (body === 0x1d2230) { // 범고래 무늬
    P(b, G.sph, 0xffffff, [1.25, 0.8, 1.6], [0.7, 0.4, 0.9]);
    P(b, G.sph, 0xffffff, [-1.25, 0.8, 1.6], [0.7, 0.4, 0.9]);
    P(b, G.cone, body, [0, 2.5, -0.5], [0.3, 2, 0.9], [-0.3, 0, 0]);
  }
  eyes(b, 0, 0.5, 2.85, 0.42, 1.25);
  P(b, G.torus, 0x22305a, [0, -0.4, 3.0], [0.9, 0.5, 0.6], [0.3, 0, 0]);
  const spout = [];
  for (let i = 0; i < 6; i++) spout.push(P(b, G.sphLo, 0xffffff, [0, 2, 1], [0.3, 0.3, 0.3]));
  return { root, labelY: label, update(t, g) {
    const rise = g < 5 ? Math.min(1, g * 1.5) * (g < 4 ? 1 : 1 - (g - 4)) : 0;
    b.position.y = -1.6 + S(t * 1.3) * 0.3 + rise * 1.6;
    b.rotation.x = -rise * 0.35 + S(t * 0.9) * 0.05;
    spout.forEach((s, i) => {
      const q = ((t * 1.4 + i / 6) % 1);
      const on = g < 6;
      s.visible = on;
      s.position.set(S(i * 2.1) * q * 0.8, 2 + q * 3.5, 1 + C(i * 2.1) * q * 0.8);
      const sc = 0.45 * (1 - q) + 0.1;
      s.scale.set(sc, sc, sc);
    });
  } };
}

function octopus() {
  const root = new THREE.Group(); const b = grp(root);
  P(b, G.sph, 0xb06ee6, [0, 1.6, 0], [1.3, 1.5, 1.3]);
  P(b, G.sph, 0xff9ed6, [0.85, 1.2, 0.85], [0.25, 0.2, 0.1], [0, 0.8, 0]);
  P(b, G.sph, 0xff9ed6, [-0.85, 1.2, 0.85], [0.25, 0.2, 0.1], [0, -0.8, 0]);
  eyes(b, 0, 1.7, 1.05, 0.32, 0.45);
  const arms = [];
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2;
    const g = grp(b, [S(a) * 0.9, 0.5, C(a) * 0.9]);
    g.rotation.y = a;
    P(g, G.cyl, 0xa25ad8, [0, 0, 0.7], [0.2, 1.5, 0.2], [Math.PI / 2, 0, 0]);
    arms.push(g);
  }
  return { root, labelY: 4.2, update(t, g) {
    b.position.y = S(t * 2) * 0.3 + (g < 3 ? S(g * Math.PI / 3) * 1.2 : 0) - 0.4;
    arms.forEach((a, i) => { a.rotation.x = 0.4 + S(t * 4 + i) * 0.35; });
  } };
}

function turtle() {
  const root = new THREE.Group(); const b = grp(root);
  P(b, G.sph, 0x3c9a4a, [0, 0.2, 0], [1.3, 0.65, 1.5]);
  for (let i = 0; i < 5; i++) P(b, G.sph, 0x2f7c3a, [S(i * 1.26) * 0.7, 0.62, C(i * 1.26) * 0.7], [0.35, 0.15, 0.35]);
  P(b, G.sph, 0xe2d08a, [0, -0.05, 0], [1.25, 0.3, 1.45]);
  const head = P(b, G.sph, 0x8fd16a, [0, 0.35, 1.7], [0.5, 0.45, 0.6]);
  eyes(b, 0, 0.55, 2.05, 0.15, 0.25);
  const fl = [];
  for (const [x, z] of [[1.2, 0.7], [-1.2, 0.7], [1, -0.9], [-1, -0.9]]) fl.push(P(b, G.sph, 0x8fd16a, [x, 0, z], [0.7, 0.12, 0.35]));
  return { root, labelY: 3, update(t, g) {
    b.position.y = S(t * 1.5) * 0.12;
    fl.forEach((f, i) => { f.rotation.y = S(t * 3 + i) * 0.5; });
    head.position.y = 0.35 + (g < 3 ? 0.3 : 0);
  } };
}

function shark() {
  const root = new THREE.Group(); const b = grp(root);
  P(b, G.sph, 0x7c8cc8, [0, 0, 0], [1.1, 1.1, 2.4]);
  P(b, G.sph, 0xf4f6ff, [0, -0.35, 0.5], [0.9, 0.8, 1.9]);
  P(b, G.cone, 0x6a7ab8, [0, 1.3, -0.3], [0.2, 1.3, 0.8], [-0.4, 0, 0]);
  P(b, G.sph, 0x6a7ab8, [0, 0.3, -2.6], [0.15, 1.1, 0.5], [0.3, 0, 0]);
  eyes(b, 0, 0.45, 1.65, 0.3, 0.55);
  for (let i = -2; i <= 2; i++) P(b, G.cone4, 0xffffff, [i * 0.18, -0.35, 2.05], [0.08, 0.18, 0.08], [Math.PI, 0, 0]);
  return { root, labelY: 4, update(t, g) {
    b.position.y = -0.7 + S(t * 1.7) * 0.2 + (g < 3 ? S(g / 3 * Math.PI) * 1.3 : 0);
    b.rotation.z = S(t * 2) * 0.1;
    root.children[0].rotation.y = S(t * 0.8) * 0.4;
  } };
}

function crab() {
  const root = new THREE.Group(); const b = grp(root);
  P(b, G.sph, 0xe5482f, [0, 0.6, 0], [0.9, 0.5, 0.7]);
  for (const sd of [-1, 1]) {
    P(b, G.cyl, 0xe5482f, [sd * 0.3, 1.1, 0.3], [0.06, 0.5, 0.06]);
    P(b, G.sph, 0xffffff, [sd * 0.3, 1.4, 0.3], [0.17, 0.17, 0.17]);
    P(b, G.sph, 0x111111, [sd * 0.3, 1.42, 0.43], [0.09, 0.09, 0.09]);
    for (let i = 0; i < 3; i++) P(b, G.cyl, 0xd03a22, [sd * 0.95, 0.3, -0.3 + i * 0.3], [0.06, 0.7, 0.06], [0, 0, sd * 0.9]);
  }
  const cl = [-1, 1].map(sd => P(b, G.sph, 0xff5a3a, [sd * 1.1, 0.9, 0.7], [0.4, 0.3, 0.3]));
  return { root, labelY: 2.6, update(t, g) {
    b.position.x = S(t * 1.6) * 1.2;
    b.position.y = Math.abs(S(t * 8)) * 0.08;
    const snap = g < 3 ? 1 + Math.abs(S(t * 12)) * 0.4 : 1 + Math.abs(S(t * 3)) * 0.15;
    cl.forEach(c => c.scale.set(0.4 * snap, 0.3 * snap, 0.3));
  } };
}

function bird(color = 0xffffff, wingColor = 0xb8c4d8) {
  const root = new THREE.Group(); const fly = grp(root); const b = grp(fly);
  P(b, G.sph, color, [0, 0, 0], [0.45, 0.4, 0.8]);
  P(b, G.sph, color, [0, 0.25, 0.65], [0.32, 0.3, 0.32]);
  P(b, G.cone, 0xffa62b, [0, 0.2, 1.05], [0.1, 0.35, 0.1], [Math.PI / 2, 0, 0]);
  eyes(b, 0, 0.35, 0.85, 0.08, 0.17);
  const w = [-1, 1].map(sd => { const g = grp(b, [sd * 0.3, 0.1, 0]); P(g, G.box, wingColor, [sd * 0.9, 0, 0], [1.8, 0.06, 0.6]); return g; });
  const seed = Math.random() * 6;
  return { root, labelY: 2, flying: true, update(t) {
    const a = t * 0.6 + seed;
    fly.position.set(S(a) * 7, 8 + S(t * 1.3) * 0.6, C(a) * 7);
    fly.rotation.y = a + Math.PI / 2;
    w.forEach((g, i) => { g.rotation.z = (i ? -1 : 1) * S(t * 9) * 0.6; });
  } };
}

// ───────────────────────── 초원 동물 ─────────────────────────
function elephant() {
  const root = new THREE.Group(); const b = grp(root);
  const col = 0x9aa8be;
  P(b, G.sph, col, [0, 2.4, 0], [1.6, 1.4, 2.1]);
  legs(b, col, [[0.8, 1.1], [-0.8, 1.1], [0.8, -1.1], [-0.8, -1.1]], 0.45, 1.6);
  const head = grp(b, [0, 3.1, 1.9]);
  P(head, G.sph, col, [0, 0, 0], [1.1, 1.05, 1.0]);
  const ears = [-1, 1].map(sd => P(head, G.sph, 0xb7c3d6, [sd * 1.05, 0.1, -0.2], [0.18, 1.0, 0.9], [0, sd * 0.3, 0]));
  eyes(head, 0, 0.3, 0.8, 0.2, 0.45);
  P(head, G.cone, 0xfff8e8, [0.45, -0.6, 0.7], [0.1, 0.6, 0.1], [2.2, 0, 0]);
  P(head, G.cone, 0xfff8e8, [-0.45, -0.6, 0.7], [0.1, 0.6, 0.1], [2.2, 0, 0]);
  let seg = grp(head, [0, -0.2, 0.9]); const trunk = [];
  for (let i = 0; i < 5; i++) {
    const r = 0.34 - i * 0.04;
    P(seg, G.cyl, col, [0, -0.3, 0], [r, 0.65, r]);
    trunk.push(seg);
    seg = grp(seg, [0, -0.6, 0]);
  }
  P(b, G.cyl, col, [0, 2.5, -2.1], [0.07, 1.2, 0.07], [0.5, 0, 0]);
  return { root, labelY: 6.5, update(t, g) {
    const up = g < 3 ? 1 : 0;
    trunk.forEach((s, i) => { s.rotation.x = (up ? -0.55 : -0.1) + S(t * 2 + i * 0.6) * 0.2; });
    ears.forEach((e, i) => { e.rotation.y = (i ? 1 : -1) * (0.3 + S(t * 3) * 0.25); });
    head.rotation.x = up ? -0.25 : 0;
  } };
}

function giraffe() {
  const root = new THREE.Group(); const b = grp(root);
  const y = 0xf2c14e, br = 0xa8652a;
  P(b, G.sph, y, [0, 2.8, 0], [0.9, 0.8, 1.4]);
  legs(b, y, [[0.45, 0.8], [-0.45, 0.8], [0.45, -0.8], [-0.45, -0.8]], 0.16, 2.4);
  for (let i = 0; i < 9; i++) P(b, G.sph, br, [S(i * 2.4) * 0.8, 2.8 + C(i * 1.7) * 0.4, -1 + i * 0.25], [0.22, 0.22, 0.22]);
  const neck = grp(b, [0, 3.1, 1.0]);
  neck.rotation.x = 0.25;
  P(neck, G.cyl, y, [0, 1.4, 0], [0.26, 2.8, 0.26]);
  for (let i = 0; i < 4; i++) P(neck, G.sph, br, [0.2 * (i % 2 ? 1 : -1), 0.6 + i * 0.6, 0.12], [0.14, 0.14, 0.14]);
  const head = grp(neck, [0, 2.9, 0.15]);
  head.rotation.x = -0.25;
  P(head, G.sph, y, [0, 0, 0.25], [0.42, 0.38, 0.7]);
  P(head, G.sph, 0xe8a84a, [0, -0.08, 0.85], [0.3, 0.26, 0.25]);
  eyes(head, 0, 0.15, 0.55, 0.12, 0.28);
  for (const sd of [-1, 1]) {
    P(head, G.cyl, br, [sd * 0.15, 0.5, 0.05], [0.05, 0.4, 0.05]);
    P(head, G.sph, br, [sd * 0.15, 0.72, 0.05], [0.09, 0.09, 0.09]);
    P(head, G.sph, y, [sd * 0.4, 0.25, -0.05], [0.2, 0.08, 0.12]);
  }
  return { root, labelY: 8.5, update(t, g) {
    neck.rotation.x = 0.25 + S(t * 0.9) * 0.12 + (g < 3 ? 0.25 : 0);
    neck.rotation.z = S(t * 0.7) * 0.1;
  } };
}

function lion() {
  const root = new THREE.Group(); const b = grp(root);
  const c = 0xe9a94e;
  P(b, G.sph, c, [0, 1.4, 0], [0.95, 0.85, 1.5]);
  legs(b, c, [[0.5, 0.9], [-0.5, 0.9], [0.5, -0.9], [-0.5, -0.9]], 0.24, 1.0);
  const tail = P(b, G.cyl, c, [0, 1.6, -1.8], [0.08, 1.2, 0.08], [-0.9, 0, 0]);
  P(b, G.sph, 0x8a4b1c, [0, 1.8, -2.25], [0.2, 0.2, 0.2]);
  const head = grp(b, [0, 2.0, 1.45]);
  P(head, G.sph, 0xa0521d, [0, 0, -0.1], [1.05, 1.05, 0.7]);
  P(head, G.sph, 0xf3bb64, [0, 0, 0.25], [0.68, 0.64, 0.55]);
  for (const sd of [-1, 1]) P(head, G.sph, 0xf3bb64, [sd * 0.55, 0.6, 0.1], [0.2, 0.2, 0.1]);
  eyes(head, 0, 0.18, 0.62, 0.13, 0.26);
  P(head, G.sph, 0x5a2d10, [0, -0.08, 0.83], [0.13, 0.09, 0.08]);
  const mouth = P(head, G.sph, 0x8a1f2a, [0, -0.35, 0.72], [0.22, 0.05, 0.1]);
  return { root, labelY: 4.2, roar: true, update(t, g) {
    const r = g < 2.5 ? Math.abs(S(g * 3)) : 0;
    mouth.scale.y = 0.05 + r * 0.22;
    head.rotation.x = -r * 0.3;
    tail.rotation.z = S(t * 3) * 0.4;
    b.position.y = 0;
  } };
}

function zebra() {
  const root = new THREE.Group(); const b = grp(root);
  P(b, G.sph, 0xffffff, [0, 2.0, 0], [0.85, 0.8, 1.4]);
  for (let i = -3; i <= 3; i++) {
    const z = i * 0.38, r = Math.sqrt(1 - (z / 1.4) ** 2);
    P(b, G.torus, 0x1a1a1a, [0, 2.0, z], [0.86 * r, 0.81 * r, 1]);
  }
  legs(b, 0xffffff, [[0.42, 0.85], [-0.42, 0.85], [0.42, -0.85], [-0.42, -0.85]], 0.15, 1.7);
  const neck = grp(b, [0, 2.4, 1.1]);
  neck.rotation.x = 0.6;
  P(neck, G.cyl, 0xffffff, [0, 0.6, 0], [0.28, 1.3, 0.3]);
  P(neck, G.box, 0x1a1a1a, [0, 0.6, -0.27], [0.1, 1.3, 0.12]);
  const head = grp(neck, [0, 1.3, 0.1]);
  head.rotation.x = -0.4;
  P(head, G.sph, 0xffffff, [0, 0, 0.3], [0.32, 0.32, 0.65]);
  P(head, G.sph, 0x333333, [0, -0.05, 0.85], [0.26, 0.24, 0.22]);
  eyes(head, 0, 0.15, 0.4, 0.1, 0.24);
  for (const sd of [-1, 1]) P(head, G.cone, 0xffffff, [sd * 0.18, 0.4, 0], [0.09, 0.35, 0.06]);
  return { root, labelY: 5, update(t, g) {
    neck.rotation.x = 0.6 + S(t * 1.2) * 0.12 + (g < 2 ? -0.3 : 0);
    b.position.y = g < 2 ? Math.abs(S(g * 6)) * 0.4 : 0;
  } };
}

function hippo() {
  const root = new THREE.Group(); const b = grp(root);
  const c = 0x9b80b4;
  P(b, G.sph, c, [0, 0.1, -0.6], [1.6, 1.0, 1.9]);
  const head = grp(b, [0, 0.5, 1.0]);
  P(head, G.sph, c, [0, 0.2, 0], [1.1, 0.8, 1.0]);
  P(head, G.sph, 0xb79ccc, [0, 0.1, 0.9], [1.0, 0.6, 0.6]);
  for (const sd of [-1, 1]) {
    P(head, G.sph, 0x5a3a70, [sd * 0.35, 0.55, 1.38], [0.1, 0.08, 0.05]);
    P(head, G.sph, c, [sd * 0.65, 1.0, -0.3], [0.2, 0.25, 0.12]);
  }
  eyes(head, 0, 0.9, 0.35, 0.2, 0.45);
  const jaw = grp(head, [0, -0.15, 0.4]);
  P(jaw, G.sph, 0xff8aa8, [0, 0.05, 0.4], [0.85, 0.15, 0.55]);
  P(jaw, G.sph, 0xb79ccc, [0, -0.15, 0.45], [0.95, 0.35, 0.6]);
  for (const sd of [-1, 1]) P(jaw, G.cone, 0xffffff, [sd * 0.5, 0.25, 0.75], [0.09, 0.3, 0.09]);
  return { root, labelY: 3.5, update(t, g) {
    const o = g < 3 ? Math.abs(S(g * 2.5)) : Math.max(0, S(t * 0.8)) * 0.2;
    jaw.rotation.x = o * 0.6;
    head.rotation.x = -o * 0.4;
    b.position.y = -0.3 + S(t * 1.2) * 0.12;
  } };
}

function crocodile() {
  const root = new THREE.Group(); const b = grp(root);
  const c = 0x4f8a3a;
  P(b, G.sph, c, [0, -0.1, 0], [1.0, 0.45, 2.8]);
  P(b, G.box, c, [0, 0.0, 3.0], [0.9, 0.35, 1.8]);
  for (const sd of [-1, 1]) {
    P(b, G.sph, c, [sd * 0.4, 0.35, 2.3], [0.28, 0.3, 0.28]);
    P(b, G.sph, 0xfff3a0, [sd * 0.4, 0.5, 2.48], [0.16, 0.16, 0.1]);
    P(b, G.sph, 0x111111, [sd * 0.4, 0.5, 2.56], [0.07, 0.12, 0.05]);
    for (let i = 0; i < 4; i++) P(b, G.cone4, 0xffffff, [sd * 0.42, -0.2, 2.4 + i * 0.4], [0.06, 0.15, 0.06], [Math.PI, 0, 0]);
  }
  for (let i = 0; i < 6; i++) P(b, G.cone4, 0x3a6e2b, [0, 0.35, 1.6 - i * 0.6], [0.15, 0.35, 0.15]);
  const tail = grp(b, [0, 0, -2.6]);
  P(tail, G.cone, c, [0, 0, -1.2], [0.5, 2.4, 0.3], [-Math.PI / 2, 0, 0]);
  return { root, labelY: 2.5, update(t) {
    tail.rotation.y = S(t * 2.5) * 0.4;
    b.position.y = S(t * 1.1) * 0.08;
  } };
}

function ducks() {
  const root = new THREE.Group(); const all = [];
  const one = (s, z) => {
    const d = grp(root, [0, 0, z]);
    d.scale.setScalar(s);
    P(d, G.sph, 0xffd93b, [0, 0.35, 0], [0.6, 0.5, 0.8]);
    P(d, G.sph, 0xffd93b, [0, 0.95, 0.5], [0.4, 0.4, 0.4]);
    P(d, G.sph, 0xff8f1f, [0, 0.9, 0.92], [0.22, 0.08, 0.2]);
    eyes(d, 0, 1.08, 0.78, 0.09, 0.18);
    P(d, G.sph, 0xffd93b, [0, 0.6, -0.75], [0.2, 0.25, 0.2], [-0.6, 0, 0]);
    all.push(d);
  };
  one(1.6, 0); one(0.9, -2); one(0.9, -3.6); one(0.9, -5.2);
  return { root, labelY: 3.5, update(t) {
    all.forEach((d, i) => { d.position.y = Math.abs(S(t * 3 + i)) * 0.12; d.rotation.z = S(t * 3 + i) * 0.1; d.position.x = S(t * 0.8 - i * 0.5) * 0.6; });
    root.position.z += 0;
  } };
}

// ───────────────────────── 공룡 ─────────────────────────
function trex() {
  const root = new THREE.Group(); const b = grp(root);
  b.scale.setScalar(1.25);
  const c = 0x4fae5f, lt = 0xc6e88a;
  const body = grp(b, [0, 3.2, 0]);
  body.rotation.x = -0.35;
  P(body, G.sph, c, [0, 0, 0], [1.3, 1.3, 1.9]);
  P(body, G.sph, lt, [0, -0.35, 0.5], [1.0, 0.9, 1.4]);
  const tail = grp(body, [0, 0, -1.5]);
  P(tail, G.cone, c, [0, 0, -1.6], [0.9, 3.4, 0.9], [-Math.PI / 2, 0, 0]);
  for (let i = 0; i < 5; i++) P(body, G.cone4, 0x2f7c3f, [0, 1.15 - i * 0.08, 1.0 - i * 0.6], [0.2, 0.45, 0.2]);
  for (const sd of [-1, 1]) {
    P(b, G.sph, c, [sd * 0.8, 2.3, -0.2], [0.55, 1.0, 0.7]);
    P(b, G.cyl, c, [sd * 0.85, 1.0, 0], [0.3, 1.6, 0.3]);
    P(b, G.sph, c, [sd * 0.85, 0.2, 0.3], [0.4, 0.25, 0.7]);
    P(body, G.cyl, c, [sd * 0.85, -0.3, 1.6], [0.12, 0.7, 0.12], [1.2, 0, 0]);
  }
  const head = grp(body, [0, 1.3, 1.7]);
  head.rotation.x = 0.35;
  P(head, G.sph, c, [0, 0.2, 0.4], [1.0, 0.85, 1.35]);
  eyes(head, 0, 0.75, 0.75, 0.24, 0.55);
  for (let i = 0; i < 5; i++) P(head, G.cone4, 0xffffff, [-0.6 + i * 0.3, -0.25, 1.35], [0.08, 0.22, 0.08], [Math.PI, 0, 0]);
  const jaw = grp(head, [0, -0.2, -0.2]);
  P(jaw, G.sph, c, [0, -0.2, 0.8], [0.85, 0.35, 1.1]);
  P(jaw, G.sph, 0xd9476a, [0, 0.05, 0.8], [0.7, 0.1, 0.9]);
  return { root, labelY: 9.5, roar: true, update(t, g) {
    const r = g < 2.4 ? Math.min(1, g * 3) * (g < 2 ? 1 : (2.4 - g) / 0.4) : 0;
    jaw.rotation.x = 0.1 + r * 0.6 + S(t * 2) * 0.05;
    head.rotation.x = 0.35 - r * 0.5;
    head.rotation.z = r * S(t * 25) * 0.05;
    tail.rotation.y = S(t * 1.5) * 0.25;
    body.position.y = S(t * 2) * 0.08;
  } };
}

function bronto() {
  const root = new THREE.Group(); const b = grp(root);
  b.scale.setScalar(1.15);
  const c = 0x86b4e0, lt = 0xcfe4f7;
  P(b, G.sph, c, [0, 4.3, 0], [2.1, 1.8, 3.0]);
  P(b, G.sph, lt, [0, 3.7, 0.3], [1.7, 1.2, 2.5]);
  legs(b, c, [[1.2, 1.7], [-1.2, 1.7], [1.2, -1.7], [-1.2, -1.7]], 0.6, 3.6);
  const neck = grp(b, [0, 5, 2.4]);
  const n = [];
  for (let i = 0; i < 7; i++) n.push(P(neck, G.sph, c, [0, 0, 0], [0.7 - i * 0.04, 0.7 - i * 0.04, 0.7 - i * 0.04]));
  const head = grp(neck);
  P(head, G.sph, c, [0, 0, 0.3], [0.65, 0.55, 0.9]);
  eyes(head, 0, 0.25, 0.65, 0.17, 0.4);
  P(head, G.torus, 0x305a80, [0, -0.15, 0.95], [0.3, 0.2, 0.3], [0.2, 0, 0]);
  const tail = [];
  for (let i = 0; i < 7; i++) tail.push(P(b, G.sph, c, [0, 4.2 - i * 0.45, -3 - i * 0.8], [0.9 - i * 0.11, 0.9 - i * 0.11, 0.9 - i * 0.11]));
  return { root, labelY: 15, update(t, g) {
    const sway = S(t * 0.6) * 0.5, nod = g < 3 ? S(g * Math.PI / 3) * 2 : 0;
    n.forEach((s, i) => {
      const q = i / 6;
      s.position.set(sway * q * q * 2, q * 7.5 - nod * q * q, q * 2.5 + q * q * 0.8);
    });
    head.position.set(sway * 2, 8 - nod, 3.6);
    head.rotation.x = 0.3 + nod * 0.2;
    tail.forEach((s, i) => { s.position.x = S(t * 1.2 - i * 0.4) * i * 0.15; });
  } };
}

function tricera() {
  const root = new THREE.Group(); const b = grp(root);
  const c = 0xe8954a, fr = 0xb05a2a;
  P(b, G.sph, c, [0, 2.0, 0], [1.5, 1.25, 2.2]);
  legs(b, c, [[0.9, 1.2], [-0.9, 1.2], [0.9, -1.2], [-0.9, -1.2]], 0.4, 1.4);
  P(b, G.cone, c, [0, 1.9, -2.6], [0.6, 1.8, 0.6], [-Math.PI / 2, 0, 0]);
  const head = grp(b, [0, 2.2, 2.2]);
  P(head, G.cyl, fr, [0, 0.5, -0.2], [1.4, 0.18, 1.4], [Math.PI / 2 - 0.4, 0, 0]);
  for (let i = 0; i < 8; i++) { const a = -0.3 + i * 0.52; P(head, G.sph, 0xffd25a, [C(a) * 1.4, 0.5 + S(a) * 1.3, -0.4], [0.17, 0.17, 0.17]); }
  P(head, G.sph, c, [0, 0, 0.5], [0.85, 0.8, 1.1]);
  eyes(head, 0, 0.35, 0.95, 0.18, 0.4);
  P(head, G.cone, 0xfff4dc, [0.4, 0.85, 0.9], [0.13, 1.0, 0.13], [0.6, 0, 0]);
  P(head, G.cone, 0xfff4dc, [-0.4, 0.85, 0.9], [0.13, 1.0, 0.13], [0.6, 0, 0]);
  P(head, G.cone, 0xfff4dc, [0, 0.05, 1.6], [0.12, 0.5, 0.12], [0.8, 0, 0]);
  return { root, labelY: 6, update(t, g) {
    head.rotation.x = S(t * 1.3) * 0.08 + (g < 2.5 ? S(g * 7) * 0.25 : 0);
    b.position.y = g < 2.5 ? Math.abs(S(g * 7)) * 0.2 : 0;
  } };
}

function ptero() {
  const root = new THREE.Group(); const fly = grp(root); const b = grp(fly);
  b.scale.setScalar(1.3);
  const c = 0xd46a3c;
  P(b, G.sph, c, [0, 0, 0], [0.5, 0.45, 1.1]);
  P(b, G.sph, c, [0, 0.4, 1.1], [0.38, 0.38, 0.5]);
  P(b, G.cone, 0xffd25a, [0, 0.35, 1.9], [0.15, 1.0, 0.12], [Math.PI / 2, 0, 0]);
  P(b, G.cone, c, [0, 0.6, 0.4], [0.12, 1.0, 0.12], [-1.8, 0, 0]);
  eyes(b, 0, 0.55, 1.4, 0.12, 0.22);
  const w = [-1, 1].map(sd => {
    const g = grp(b, [sd * 0.4, 0.1, 0.2]);
    P(g, G.box, 0xf0965c, [sd * 1.8, 0, -0.3], [3.6, 0.07, 1.4]);
    return g;
  });
  const seed = Math.random() * 6;
  return { root, labelY: 3, flying: true, update(t) {
    const a = t * 0.45 + seed;
    fly.position.set(S(a) * 10, 13 + S(t * 0.9) * 1.2, C(a) * 10);
    fly.rotation.y = a + Math.PI / 2;
    fly.rotation.z = -0.25;
    w.forEach((g, i) => { g.rotation.z = (i ? -1 : 1) * S(t * 5) * 0.5; });
  } };
}

function plesio() {
  const root = new THREE.Group(); const b = grp(root);
  const c = 0x3fb0a8;
  P(b, G.sph, c, [0, -0.3, -1], [1.6, 0.9, 2.4]);
  const n = [];
  for (let i = 0; i < 8; i++) n.push(P(b, G.sph, c, [0, 0, 0], [0.5, 0.5, 0.5]));
  const head = grp(b);
  P(head, G.sph, c, [0, 0, 0.3], [0.55, 0.45, 0.8]);
  eyes(head, 0, 0.25, 0.55, 0.15, 0.32);
  return { root, labelY: 9, update(t, g) {
    const sway = S(t * 0.8) * 1.2, dip = g < 3 ? S(g * Math.PI / 3) * 1.5 : 0;
    n.forEach((s, i) => { const q = i / 7; s.position.set(sway * q * q, S(q * 1.6) * 6.5 - dip * q, 0.5 + q * 2.5); });
    head.position.set(sway, 6.5 - dip, 3.2);
    head.rotation.x = 0.2 + dip * 0.3;
  } };
}

// ───────────────────────── 눈 나라 ─────────────────────────
function penguins() {
  const root = new THREE.Group(); const all = [];
  const one = (x, z, s) => {
    const p = grp(root, [x, 0, z]); p.scale.setScalar(s);
    P(p, G.sph, 0x1f2a3c, [0, 0.95, 0], [0.62, 0.95, 0.55]);
    P(p, G.sph, 0xffffff, [0, 0.85, 0.2], [0.48, 0.78, 0.42]);
    P(p, G.sph, 0x1f2a3c, [0, 1.95, 0], [0.45, 0.42, 0.42]);
    P(p, G.sph, 0xffffff, [0, 1.92, 0.18], [0.36, 0.3, 0.28]);
    eyes(p, 0, 2.0, 0.34, 0.1, 0.15);
    P(p, G.cone, 0xff9f1c, [0, 1.85, 0.55], [0.1, 0.25, 0.1], [Math.PI / 2, 0, 0]);
    for (const sd of [-1, 1]) {
      P(p, G.sph, 0xff9f1c, [sd * 0.25, 0.06, 0.2], [0.2, 0.06, 0.3]);
      P(p, G.sph, 0x1f2a3c, [sd * 0.62, 1.0, 0], [0.12, 0.6, 0.25], [0, 0, sd * 0.3]);
    }
    all.push(p);
  };
  one(0, 0, 1.2); one(1.6, -1, 1); one(-1.4, -0.6, 0.8);
  return { root, labelY: 4, update(t, g) {
    all.forEach((p, i) => {
      p.rotation.z = S(t * 5 + i * 2) * 0.15;
      p.position.y = g < 2.5 ? Math.abs(S(g * 6 + i)) * 0.8 : 0;
    });
  } };
}

function polarbear() {
  const root = new THREE.Group(); const b = grp(root);
  const c = 0xf6f6f0;
  P(b, G.sph, c, [0, 1.7, 0], [1.3, 1.15, 1.9]);
  legs(b, c, [[0.7, 1.1], [-0.7, 1.1], [0.7, -1.1], [-0.7, -1.1]], 0.38, 1.2);
  const head = grp(b, [0, 2.3, 1.8]);
  P(head, G.sph, c, [0, 0, 0], [0.75, 0.68, 0.75]);
  P(head, G.sph, c, [0, -0.15, 0.6], [0.42, 0.34, 0.4]);
  P(head, G.sph, 0x1a1a1a, [0, -0.05, 0.98], [0.14, 0.1, 0.08]);
  for (const sd of [-1, 1]) P(head, G.sph, c, [sd * 0.5, 0.55, -0.05], [0.2, 0.2, 0.12]);
  eyes(head, 0, 0.25, 0.55, 0.12, 0.3);
  return { root, labelY: 4.6, update(t, g) {
    head.rotation.y = S(t * 0.9) * 0.3;
    head.rotation.x = g < 2.5 ? -0.3 + S(g * 6) * 0.2 : 0;
  } };
}

function seal() {
  const root = new THREE.Group(); const b = grp(root);
  P(b, G.cyl, 0xeaf6ff, [0, -0.1, 0], [2.4, 0.5, 2.4]);
  const s = grp(b, [0, 0.2, 0]);
  P(s, G.sph, 0x8a96a8, [0, 0.9, 0], [0.75, 1.1, 0.7]);
  P(s, G.sph, 0x8a96a8, [0, 2.1, 0.2], [0.55, 0.5, 0.55]);
  P(s, G.sph, 0xa9b4c4, [0, 1.95, 0.65], [0.3, 0.22, 0.2]);
  P(s, G.sph, 0x1a1a1a, [0, 2.05, 0.83], [0.1, 0.07, 0.05]);
  eyes(s, 0, 2.25, 0.55, 0.13, 0.25);
  for (const sd of [-1, 1]) P(s, G.sph, 0x7a8698, [sd * 0.75, 0.6, 0.3], [0.45, 0.1, 0.25], [0, 0, sd * 0.6]);
  const ball = grp(s, [0, 3, 0.3]);
  P(ball, G.sph, 0xff4d4d, [0, 0, 0], [0.4, 0.4, 0.4]);
  P(ball, G.torus, 0xffffff, [0, 0, 0], [0.4, 0.4, 0.8]);
  P(ball, G.torus, 0x3b82f6, [0, 0, 0], [0.4, 0.4, 0.8], [0, Math.PI / 2, 0]);
  return { root, labelY: 5, update(t, g) {
    const h = Math.abs(S(t * (g < 3 ? 6 : 3)));
    ball.position.y = 2.7 + h * 1.4;
    ball.rotation.x = t * 4;
    s.rotation.z = S(t * 3) * 0.06;
    b.position.y = S(t * 1.2) * 0.1;
  } };
}

// 동물 목록
export const ANIMALS = {
  dolphin: { name: '돌고래', emoji: '🐬', make: dolphin, where: 'water' },
  whale: { name: '고래', emoji: '🐳', make: () => whale(), where: 'water', big: true },
  octopus: { name: '문어', emoji: '🐙', make: octopus, where: 'water' },
  turtle: { name: '바다거북', emoji: '🐢', make: turtle, where: 'water' },
  shark: { name: '상어', emoji: '🦈', make: shark, where: 'water' },
  crab: { name: '꽃게', emoji: '🦀', make: crab, where: 'land' },
  gull: { name: '갈매기', emoji: '🕊️', make: () => bird(), where: 'air' },
  elephant: { name: '코끼리', emoji: '🐘', make: elephant, where: 'land' },
  giraffe: { name: '기린', emoji: '🦒', make: giraffe, where: 'land' },
  lion: { name: '사자', emoji: '🦁', make: lion, where: 'land' },
  zebra: { name: '얼룩말', emoji: '🦓', make: zebra, where: 'land' },
  hippo: { name: '하마', emoji: '🦛', make: hippo, where: 'water' },
  croc: { name: '악어', emoji: '🐊', make: crocodile, where: 'water' },
  duck: { name: '오리 가족', emoji: '🦆', make: ducks, where: 'water' },
  trex: { name: '티라노사우루스', emoji: '🦖', make: trex, where: 'land' },
  bronto: { name: '브라키오사우루스', emoji: '🦕', make: bronto, where: 'land', far: true },
  tricera: { name: '트리케라톱스', emoji: '🦏', make: tricera, where: 'land' },
  ptero: { name: '프테라노돈', emoji: '🦅', make: ptero, where: 'air' },
  plesio: { name: '플레시오사우루스', emoji: '🐉', make: plesio, where: 'water' },
  penguin: { name: '펭귄', emoji: '🐧', make: penguins, where: 'land' },
  polarbear: { name: '북극곰', emoji: '🐻‍❄️', make: polarbear, where: 'land' },
  seal: { name: '물범', emoji: '🦭', make: seal, where: 'water' },
  orca: { name: '범고래', emoji: '🐋', make: () => whale(0x1d2230, 0xffffff, 6.5), where: 'water', big: true },
};

// ───────────────────────── 장식 ─────────────────────────
export function palm(r) {
  const g = new THREE.Group();
  let y = 0, x = 0; const lean = 0.08 + r() * 0.1;
  for (let i = 0; i < 6; i++) { P(g, G.cyl, i % 2 ? 0xa0703c : 0x8a5c2e, [x, y + 0.5, 0], [0.28 - i * 0.02, 1.05, 0.28 - i * 0.02], [0, 0, -lean * i * 0.3]); y += 1; x += lean * i * 0.3; }
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; P(g, G.sph, i % 2 ? 0x3faa4a : 0x2f9440, [x + C(a) * 1.3, y - 0.2, S(a) * 1.3], [1.6, 0.12, 0.45], [0, -a, -0.35]); }
  P(g, G.sph, 0x6b4a2a, [x, y - 0.3, 0.3], [0.3, 0.3, 0.3]);
  return g;
}
export function tree(r, col = 0x5cbf4a) {
  const g = new THREE.Group();
  P(g, G.cyl, 0x8a5c2e, [0, 1, 0], [0.3, 2, 0.3]);
  P(g, G.sph, col, [0, 2.8, 0], [1.6, 1.4, 1.6]);
  P(g, G.sph, col, [0.8, 2.3, 0.4], [1.0, 0.9, 1.0]);
  P(g, G.sph, col, [-0.7, 2.5, -0.3], [1.1, 1.0, 1.1]);
  if (r() < 0.4) for (let i = 0; i < 3; i++) P(g, G.sph, 0xff5a5a, [S(i * 2) * 1.2, 2.6 + i * 0.3, C(i * 2) * 1.2], [0.2, 0.2, 0.2]);
  return g;
}
export function acacia() {
  const g = new THREE.Group();
  P(g, G.cyl, 0x7a5230, [0, 1.6, 0], [0.25, 3.2, 0.25], [0, 0, 0.1]);
  P(g, G.sph, 0x7fb24a, [0.3, 3.4, 0], [2.6, 0.5, 2.2]);
  return g;
}
export function pine(snow) {
  const g = new THREE.Group();
  P(g, G.cyl, 0x6b4a2a, [0, 0.6, 0], [0.25, 1.2, 0.25]);
  for (let i = 0; i < 3; i++) {
    P(g, G.cone, 0x2f7d4a, [0, 1.6 + i * 1.1, 0], [1.6 - i * 0.4, 1.8, 1.6 - i * 0.4]);
    if (snow) P(g, G.cone, 0xffffff, [0, 2.0 + i * 1.1, 0], [0.9 - i * 0.25, 1.0, 0.9 - i * 0.25]);
  }
  return g;
}
export function fern() {
  const g = new THREE.Group();
  for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; P(g, G.sph, 0x3f9a3a, [C(a) * 1, 0.6, S(a) * 1], [1.4, 0.1, 0.35], [0, -a, 0.5]); }
  return g;
}
export function rock(r, col = 0x9aa0a8) {
  const g = new THREE.Group();
  const s = 0.6 + r() * 1.2;
  P(g, G.rock, col, [0, s * 0.4, 0], [s, s * 0.8, s], [r() * 3, r() * 3, 0]);
  return g;
}
export function bush(col = 0x4caf50) {
  const g = new THREE.Group();
  P(g, G.sph, col, [0, 0.4, 0], [1, 0.7, 1]); P(g, G.sph, col, [0.7, 0.3, 0.2], [0.7, 0.5, 0.7]);
  P(g, G.sph, 0xff7eb6, [0.3, 0.9, 0.5], [0.15, 0.15, 0.15]); P(g, G.sph, 0xffe14d, [-0.4, 0.8, 0.3], [0.15, 0.15, 0.15]);
  return g;
}
export function hut() {
  const g = new THREE.Group();
  P(g, G.box, 0xe8c98a, [0, 1.2, 0], [3, 2.4, 3]);
  P(g, G.cone4, 0xc98a3a, [0, 3.3, 0], [2.8, 1.8, 2.8], [0, Math.PI / 4, 0]);
  P(g, G.box, 0x7a4a20, [0, 0.8, 1.51], [0.8, 1.6, 0.05]);
  return g;
}
export function igloo() {
  const g = new THREE.Group();
  P(g, G.sph, 0xf2f8ff, [0, 0, 0], [2.4, 2.0, 2.4]);
  P(g, G.cyl, 0xf2f8ff, [0, 0.7, 2.2], [0.8, 1.4, 0.8], [Math.PI / 2, 0, 0]);
  P(g, G.sph, 0x4a6a8a, [0, 0.6, 2.95], [0.55, 0.6, 0.05]);
  return g;
}
export function snowman() {
  const g = new THREE.Group();
  P(g, G.sph, 0xffffff, [0, 0.8, 0], [0.9, 0.9, 0.9]);
  P(g, G.sph, 0xffffff, [0, 2.0, 0], [0.6, 0.6, 0.6]);
  P(g, G.cone, 0xff8a1f, [0, 2.0, 0.75], [0.1, 0.5, 0.1], [Math.PI / 2, 0, 0]);
  P(g, G.cyl, 0x222222, [0, 2.7, 0], [0.45, 0.6, 0.45]);
  P(g, G.cyl, 0xff3b3b, [0, 1.55, 0], [0.62, 0.18, 0.62]);
  eyes(g, 0, 2.2, 0.5, 0.08, 0.2);
  return g;
}
export function volcano() {
  const g = new THREE.Group();
  P(g, G.cone, 0x7a4a32, [0, 9, 0], [14, 18, 14]);
  P(g, G.cyl, 0xff6a1f, [0, 17.7, 0], [3.2, 0.5, 3.2]);
  const smoke = [];
  for (let i = 0; i < 6; i++) smoke.push(P(g, G.sphLo, 0x9a9a9a, [0, 18, 0], [2, 2, 2]));
  g.userData.update = t => smoke.forEach((s, i) => {
    const q = (t * 0.15 + i / 6) % 1;
    s.position.set(S(i) * q * 4, 18 + q * 14, C(i) * q * 2);
    s.scale.setScalar(1.5 + q * 4);
  });
  return g;
}

// ───────────────────────── 강 위 아이템 ─────────────────────────
const coinGeo = new THREE.CylinderGeometry(0.7, 0.7, 0.18, 20);
const coinMat = new THREE.MeshToonMaterial({ color: 0xffcc22, gradientMap: grad, emissive: 0x553300 });
export function coin() {
  const g = new THREE.Group();
  const m = new THREE.Mesh(coinGeo, coinMat); m.rotation.x = Math.PI / 2; g.add(m);
  P(m, G.cyl, 0xffe680, [0, 0.1, 0], [0.42, 0.02, 0.42]);
  return g;
}
export function chest() {
  const g = new THREE.Group();
  P(g, G.box, 0x8a4f22, [0, 0.5, 0], [1.6, 1.0, 1.1]);
  P(g, G.cyl, 0xa05e2a, [0, 1.0, 0], [0.55, 1.6, 0.55], [0, 0, Math.PI / 2]);
  P(g, G.box, 0xffcc22, [0, 0.7, 0], [1.65, 0.15, 1.15]);
  P(g, G.box, 0xffcc22, [0, 0.8, 0.56], [0.3, 0.4, 0.05]);
  P(g, G.sph, 0xffe680, [0, 1.6, 0], [0.4, 0.4, 0.4]);
  return g;
}
export function barrel() {
  const g = new THREE.Group();
  P(g, G.cyl, 0xb06a2c, [0, 0.4, 0], [0.75, 1.5, 0.75]);
  P(g, G.cyl, 0x4a4a4a, [0, 0.9, 0], [0.78, 0.12, 0.78]);
  P(g, G.cyl, 0x4a4a4a, [0, -0.1, 0], [0.78, 0.12, 0.78]);
  P(g, G.box, 0xffffff, [0, 0.4, 0.74], [0.5, 0.5, 0.04]);
  P(g, G.box, 0xff3b3b, [0, 0.4, 0.76], [0.3, 0.3, 0.04]);
  return g;
}
export function waterRock(col = 0x8a8f99) {
  const g = new THREE.Group();
  P(g, G.rock, col, [0, 0.2, 0], [1.4, 1.1, 1.3], [0.4, 0.8, 0.2]);
  P(g, G.rock, col, [0.9, 0, 0.5], [0.7, 0.6, 0.7], [1, 0.3, 0]);
  return g;
}
export function iceFloe() {
  const g = new THREE.Group();
  P(g, G.rock, 0xdff3ff, [0, 0.1, 0], [1.6, 0.6, 1.4], [0, 0.6, 0]);
  P(g, G.rock, 0xbfe6ff, [0.5, 0.6, 0], [0.7, 0.7, 0.7], [0.4, 0.3, 0.1]);
  return g;
}
export function log() {
  const g = new THREE.Group();
  P(g, G.cyl, 0x7a5230, [0, 0.1, 0], [0.5, 3.2, 0.5], [0, 0, Math.PI / 2]);
  P(g, G.cyl, 0xd9b07a, [1.61, 0.1, 0], [0.45, 0.02, 0.45], [0, 0, Math.PI / 2]);
  P(g, G.sph, 0x5cbf4a, [0.3, 0.6, 0], [0.3, 0.2, 0.3]);
  return g;
}
export function lily() {
  const g = new THREE.Group();
  P(g, G.cyl, 0x4caf50, [0, 0.03, 0], [1.1, 0.05, 1.1]);
  P(g, G.sph, 0xff9ed6, [0.3, 0.25, 0.2], [0.3, 0.25, 0.3]);
  return g;
}

// ───────────────────────── 배와 꼬마 선장 ─────────────────────────
export function makeBoat() {
  const root = new THREE.Group();
  const b = grp(root);
  P(b, G.box, 0x9a5b2e, [0, 0.35, 0.2], [2.2, 0.9, 3.4]);
  P(b, G.box, 0x9a5b2e, [0, 0.35, -1.5], [1.55, 0.9, 1.55], [0, Math.PI / 4, 0]);
  P(b, G.box, 0x6b3b1a, [0, 0.85, 0.2], [2.35, 0.18, 3.5]);
  P(b, G.box, 0x6b3b1a, [0, 0.85, -1.5], [1.65, 0.18, 1.65], [0, Math.PI / 4, 0]);
  P(b, G.box, 0xd9a86a, [0, 0.78, 0.2], [1.9, 0.05, 3.1]);
  for (const sd of [-1, 1]) P(b, G.sph, 0xffd23f, [sd * 1.12, 0.45, 0.4], [0.05, 0.28, 0.28]);
  // 대포
  const cannon = grp(b, [0, 1.15, -1.6]);
  P(cannon, G.box, 0x6b3b1a, [0, -0.15, 0.3], [0.7, 0.3, 0.9]);
  P(cannon, G.cyl, 0x2a2a35, [0, 0.1, -0.2], [0.26, 1.4, 0.26], [Math.PI / 2 - 0.1, 0, 0]);
  P(cannon, G.torus, 0xffcc22, [0, 0.16, -0.85], [0.28, 0.28, 1.5]);
  // 돛대와 깃발
  P(b, G.cyl, 0x6b3b1a, [-0.95, 1.7, 1.6], [0.06, 1.9, 0.06]);
  const flag = grp(b, [-0.95, 2.4, 1.6]);
  P(flag, G.box, 0x1a1a1a, [-0.4, 0, 0], [0.8, 0.5, 0.04]);
  P(flag, G.sph, 0xffffff, [-0.4, 0.03, 0.03], [0.13, 0.13, 0.03]);
  // 꼬마 선장 (뒤에서 보임)
  const cap = grp(b, [0, 0.85, 0.1]);
  P(cap, G.sph, 0x2b5fb8, [0, 0.55, 0], [0.55, 0.6, 0.45]);
  P(cap, G.sph, 0xffd23f, [0, 0.55, -0.42], [0.08, 0.08, 0.04]);
  const head = grp(cap, [0, 1.35, 0]);
  P(head, G.sph, 0xffd9b5, [0, 0, 0], [0.45, 0.45, 0.45]);
  P(head, G.sph, 0x5a3420, [0, 0.05, 0.12], [0.47, 0.42, 0.42]);
  P(head, G.cyl, 0x1a1a22, [0, 0.32, 0], [0.75, 0.08, 0.6]);
  P(head, G.sph, 0x1a1a22, [0, 0.45, 0], [0.42, 0.3, 0.38]);
  P(head, G.sph, 0xffffff, [0, 0.48, -0.36], [0.1, 0.1, 0.04]);
  P(head, G.box, 0xff3b3b, [0, 0.32, 0], [0.76, 0.05, 0.62]);
  const arms = [-1, 1].map(sd => { const a = grp(cap, [sd * 0.5, 0.85, 0]); P(a, G.cyl, 0x2b5fb8, [0, -0.3, -0.1], [0.13, 0.6, 0.13], [0.6, 0, 0]); P(a, G.sph, 0xffd9b5, [0, -0.55, -0.35], [0.14, 0.14, 0.14]); return a; });
  // 노
  const oars = [-1, 1].map(sd => {
    const o = grp(b, [sd * 1.2, 0.8, 0.5]);
    P(o, G.cyl, 0x8a5c2e, [sd * 0.9, -0.3, 0], [0.07, 2.0, 0.07], [0, 0, sd * 1.15]);
    P(o, G.box, 0x8a5c2e, [sd * 1.75, -0.7, 0], [0.5, 0.08, 0.6], [0, 0, sd * 0.4]);
    return o;
  });
  return { root, body: b, cannon, flag, head, arms, oars };
}
