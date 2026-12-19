// 꼬마 선장 동물 탐험 — 태블릿(화면) 쪽 게임
import * as THREE from './lib/three.module.min.js';
import * as A from './animals.js';
import { sfx, music, speak, unlockAudio, setMuted, isMuted } from './sound.js';

const $ = id => document.getElementById(id);
const ROUND_TIME = 120;          // 한 판 시간(초)
const W = 9;                     // 강 반폭
const CH = 40;                   // 청크 길이
const BIOME_LEN = 12;            // 바이옴 하나당 청크 수 (480m)
const AHEAD = 7, BEHIND = 1;

// ───────────── 바이옴 ─────────────
const BIOMES = [
  { key: 'sea', name: '🏝️ 보물섬 바다', sky: 0x7fd6ff, fog: 0xbfeaff, water: 0x27b6e8, ground: 0xf3d98e, ground2: 0xe9c873, wall: 0xd8b36a, bankH: 0.3, beach: true, hill: 0.6,
    land: ['crab'], water2: ['dolphin', 'whale', 'octopus', 'turtle', 'shark'], air: ['gull'], obstacles: ['rock', 'barrel'] },
  { key: 'savanna', name: '🦁 동물 초원', sky: 0x8fd8ff, fog: 0xd8f2c8, water: 0x2fa8d8, ground: 0x93cf5a, ground2: 0xb7d860, wall: 0x8a6a42, bankH: 0.9, hill: 1,
    land: ['elephant', 'giraffe', 'lion', 'zebra'], water2: ['hippo', 'croc', 'duck'], air: ['gull'], obstacles: ['log', 'barrel', 'rock'] },
  { key: 'dino', name: '🦖 공룡 계곡', sky: 0xffc98a, fog: 0xf2d6a8, water: 0x2f9fb0, ground: 0x6fae4a, ground2: 0x86b84a, wall: 0x8a5a3c, bankH: 1.0, hill: 1.6,
    land: ['trex', 'bronto', 'tricera'], water2: ['plesio'], air: ['ptero'], obstacles: ['rock', 'log', 'barrel'] },
  { key: 'snow', name: '❄️ 눈꽃 나라', sky: 0x9ecfff, fog: 0xe6f3ff, water: 0x3a9ee0, ground: 0xf6faff, ground2: 0xe2eefc, wall: 0x9ec8e8, bankH: 0.8, hill: 1.2,
    land: ['penguin', 'polarbear'], water2: ['seal', 'orca'], air: [], obstacles: ['ice', 'barrel'] },
];
const biomeOf = d => BIOMES[Math.floor(Math.max(0, d) / (CH * BIOME_LEN)) % BIOMES.length];

// ───────────── 강 모양 ─────────────
const centerX = d => 18 * Math.sin(d * 0.012) + 8 * Math.sin(d * 0.029 + 1.3);
const slopeAt = d => 18 * 0.012 * Math.cos(d * 0.012) + 8 * 0.029 * Math.cos(d * 0.029 + 1.3);
function bankY(u, bm, d, side) {
  let y;
  if (bm.beach) y = u < 5 ? -1.2 + (u / 5) * (1.2 + bm.bankH) : bm.bankH;
  else y = u < 0.6 ? -1.2 + (u / 0.6) * (1.2 + bm.bankH) : bm.bankH;
  if (u > 8) y += (u - 8) * 0.12 * bm.hill + Math.max(0, Math.sin(d * 0.045 + side * 2) * Math.sin(u * 0.13)) * 3 * bm.hill;
  return y;
}

// 결정적 난수 (청크마다 같은 모양)
function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; }; }

// ───────────── 렌더러 ─────────────
const canvas = $('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(62, 1, 0.5, 420);
scene.background = new THREE.Color(BIOMES[0].sky);
scene.fog = new THREE.Fog(BIOMES[0].fog, 70, 230);
const hemi = new THREE.HemisphereLight(0xffffff, 0x88aa77, 1.5);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffffff, 1.8);
sun.position.set(-30, 60, 20);
scene.add(sun, sun.target);

function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.fov = w / h < 1.2 ? 72 : 62;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

// 물: 바둑판 텍스처를 보트 위치에 맞춰 스냅 → 세계에 고정된 물결
function waterTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#d4e8f2'; g.fillRect(0, 0, 256, 256);
  const r = rng(7);
  g.lineCap = 'round';
  for (let i = 0; i < 46; i++) {
    const x = r() * 256, y = r() * 256, l = 16 + r() * 34;
    g.strokeStyle = i % 3 ? 'rgba(255,255,255,.9)' : 'rgba(150,190,215,.6)';
    g.lineWidth = 2 + r() * 3;
    for (const ox of [-256, 0, 256]) for (const oy of [-256, 0, 256]) {
      g.beginPath(); g.moveTo(x + ox, y + oy);
      g.quadraticCurveTo(x + ox + l / 2, y + oy - 6, x + ox + l, y + oy); g.stroke();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
const TILE = 14;
const wTex = waterTexture();
wTex.repeat.set(560 / TILE, 560 / TILE);
const waterMat = new THREE.MeshLambertMaterial({ color: BIOMES[0].water, map: wTex });
const water = new THREE.Mesh(new THREE.PlaneGeometry(560, 560), waterMat);
water.rotation.x = -Math.PI / 2;
scene.add(water);

// 구름
const clouds = new THREE.Group();
{
  const cm = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false });
  const r = rng(99);
  for (let i = 0; i < 14; i++) {
    const c = new THREE.Group();
    const a = (i / 14) * Math.PI * 2, R = 300;
    for (let k = 0; k < 4; k++) {
      const m = new THREE.Mesh(A.G.sphLo, cm);
      m.position.set(k * 9 - 13, (k % 2) * 4, r() * 4);
      m.scale.set(9 + r() * 5, 6 + r() * 3, 6);
      c.add(m);
    }
    c.position.set(Math.cos(a) * R, 45 + r() * 40, Math.sin(a) * R);
    c.lookAt(0, c.position.y, 0);
    clouds.add(c);
  }
  camera.far = 420; scene.add(clouds);
}

// 눈 내리기
const snowGeo = new THREE.BufferGeometry();
{
  const p = new Float32Array(900 * 3), r = rng(5);
  for (let i = 0; i < 900; i++) { p[i * 3] = (r() - 0.5) * 80; p[i * 3 + 1] = r() * 30; p[i * 3 + 2] = (r() - 0.5) * 80; }
  snowGeo.setAttribute('position', new THREE.BufferAttribute(p, 3));
}
const flake = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'); const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(c); })();
const snowMat = new THREE.PointsMaterial({ color: 0xffffff, size: 0.45, map: flake, transparent: true, opacity: 0, depthWrite: false });
const snow = new THREE.Points(snowGeo, snowMat);
scene.add(snow);

// ───────────── 글자 스프라이트 ─────────────
function label(text, bg = '#ffffff', fg = '#22407a') {
  const c = document.createElement('canvas'); c.width = 768; c.height = 160;
  const g = c.getContext('2d');
  g.font = '86px Jua, sans-serif';
  const w = Math.min(740, g.measureText(text).width + 70);
  g.fillStyle = bg; g.strokeStyle = '#ffb020'; g.lineWidth = 10;
  const x = (768 - w) / 2;
  g.beginPath(); g.roundRect(x, 14, w, 124, 60); g.fill(); g.stroke();
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, 384, 80);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true }));
  s.scale.set(9.6, 2, 1);
  s.renderOrder = 10;
  return s;
}

// ───────────── 파티클 ─────────────
const parts = [];
const partMats = {};
function burst(pos, color, n, spd = 6, size = 0.3, life = 0.9) {
  const m = partMats[color] || (partMats[color] = new THREE.MeshBasicMaterial({ color, transparent: true }));
  for (let i = 0; i < n; i++) {
    let p = parts.find(q => !q.alive && q.mesh.material === m);
    if (!p) { p = { mesh: new THREE.Mesh(A.G.sphLo, m) }; scene.add(p.mesh); parts.push(p); }
    p.alive = true; p.t = 0; p.life = life * (0.7 + Math.random() * 0.6); p.size = size;
    p.mesh.visible = true;
    p.mesh.position.copy(pos);
    p.v = new THREE.Vector3((Math.random() - 0.5) * spd, Math.random() * spd * 0.9 + 2, (Math.random() - 0.5) * spd);
  }
}
function updateParts(dt) {
  for (const p of parts) {
    if (!p.alive) continue;
    p.t += dt;
    if (p.t > p.life) { p.alive = false; p.mesh.visible = false; continue; }
    p.v.y -= 14 * dt;
    p.mesh.position.addScaledVector(p.v, dt);
    const s = p.size * (1 - p.t / p.life * 0.7);
    p.mesh.scale.set(s, s, s);
  }
}

// ───────────── 청크(강 구간) ─────────────
const chunks = new Map();
const biomeCycle = {};
function nextAnimal(bm, kind) {
  const list = kind === 'land' ? bm.land : kind === 'air' ? bm.air : bm.water2;
  if (!list.length) return null;
  const k = bm.key + kind;
  if (!biomeCycle[k] || !biomeCycle[k].length) biomeCycle[k] = [...list].sort(() => Math.random() - 0.5);
  return biomeCycle[k].pop();
}
function place(obj, d, off, y = 0) {
  obj.position.set(centerX(d) + off, y, -d);
}

function buildBank(bm, d0, side, group) {
  const SEG = 20, us = [0, 0.6, 1.5, 3, 5, 8, 12, 17, 24, 32, 44, 60, 85];
  const nu = us.length, pos = [], col = [], idx = [];
  const c1 = new THREE.Color(bm.ground), c2 = new THREE.Color(bm.ground2), cw = new THREE.Color(bm.wall), tmp = new THREE.Color();
  for (let i = 0; i <= SEG; i++) {
    const d = d0 + (i / SEG) * CH, cx = centerX(d);
    for (let j = 0; j < nu; j++) {
      const u = us[j];
      pos.push(cx + side * (W + u), bankY(u, bm, d, side), -d);
      if (!bm.beach && j === 0) tmp.copy(cw);
      else tmp.copy(c1).lerp(c2, (Math.sin(d * 0.21 + u * 0.37) * 0.5 + 0.5) * 0.8);
      col.push(tmp.r, tmp.g, tmp.b);
    }
  }
  for (let i = 0; i < SEG; i++) for (let j = 0; j < nu - 1; j++) {
    const a = i * nu + j, b = a + nu;
    if (side > 0) idx.push(a, b, a + 1, b, b + 1, a + 1); else idx.push(a, a + 1, b, b, a + 1, b + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, bankMat);
  group.add(m);
  return g;
}
const bankMat = new THREE.MeshLambertMaterial({ vertexColors: true });

function decoFor(bm, r) {
  const x = r();
  switch (bm.key) {
    case 'sea': return x < 0.55 ? A.palm(r) : x < 0.75 ? A.rock(r, 0xc9b088) : x < 0.85 ? A.hut() : A.bush(0x5cbf4a);
    case 'savanna': return x < 0.35 ? A.acacia() : x < 0.6 ? A.tree(r) : x < 0.85 ? A.bush() : A.rock(r);
    case 'dino': return x < 0.4 ? A.fern() : x < 0.7 ? A.palm(r) : x < 0.85 ? A.tree(r, 0x3f9a3a) : A.rock(r, 0x8a6a52);
    case 'snow': return x < 0.6 ? A.pine(true) : x < 0.72 ? A.igloo() : x < 0.85 ? A.snowman() : A.rock(r, 0xcfe3f5);
  }
}

function makeChunk(i) {
  const d0 = i * CH, bm = biomeOf(d0 + 1), r = rng(i * 7919 + 13);
  const ch = { i, d0, bm, group: new THREE.Group(), items: [], animals: [], updaters: [] };
  scene.add(ch.group);
  buildBank(bm, d0, -1, ch.group);
  buildBank(bm, d0, 1, ch.group);

  // 장식
  for (let k = 0; k < 16; k++) {
    const side = r() < 0.5 ? -1 : 1, u = 3 + Math.pow(r(), 1.6) * 50, d = d0 + r() * CH;
    if (u < 8 && k % 3 !== 0) continue;
    const o = decoFor(bm, r);
    o.scale.multiplyScalar(0.9 + r() * 0.6);
    o.rotation.y = r() * 6.28;
    place(o, d, side * (W + u), bankY(u, bm, d, side) - 0.15);
    ch.group.add(o);
  }
  if (bm.key === 'dino' && i % 3 === 0) {
    const v = A.volcano(), side = r() < 0.5 ? -1 : 1;
    place(v, d0 + 20, side * (W + 75), bankY(75, bm, d0 + 20, side) - 2);
    ch.group.add(v); ch.updaters.push(v.userData.update);
  }
  if (bm.key === 'savanna' || bm.key === 'sea') {
    for (let k = 0; k < 3; k++) {
      const d = d0 + r() * CH, side = r() < 0.5 ? -1 : 1;
      if (bm.key === 'savanna') { const l = A.lily(); place(l, d, side * (W - 1 - r() * 1.5), 0.02); ch.group.add(l); }
    }
  }

  // 바이옴 입구 아치
  if (i % BIOME_LEN === 0) {
    const arch = new THREE.Group();
    for (const sd of [-1, 1]) A.P(arch, A.G.cyl, 0x8a5c2e, [sd * (W + 1.5), 4, 0], [0.5, 9, 0.5]);
    A.P(arch, A.G.box, 0x8a5c2e, [0, 8.4, 0], [2 * W + 5, 0.6, 0.6]);
    const lb = label(bm.name, '#fff6d8'); lb.material.depthTest = true; lb.position.set(0, 10, 0); lb.scale.set(14, 2.9, 1);
    arch.add(lb);
    for (let k = -3; k <= 3; k++) A.P(arch, A.G.cone, [0xff4d4d, 0xffd23f, 0x3bb4ff, 0x5cd65c][(k + 3) % 4], [k * 2.5, 7.6, 0], [0.5, 1.2, 0.1], [Math.PI, 0, 0]);
    place(arch, d0 + 6, 0, 0);
    arch.rotation.y = -Math.atan(slopeAt(d0 + 6));
    ch.group.add(arch);
  }

  // 아이템 (첫 청크는 비워 둠)
  if (i > 0) {
    const pat = Math.floor(r() * 4);
    const lane = [-5, 0, 5][Math.floor(r() * 3)];
    for (let k = 0; k < 7; k++) {
      const d = d0 + 4 + k * 3.2;
      let off = lane;
      if (pat === 1) off = Math.sin(k * 0.9) * 5;
      if (pat === 2) off = -5 + k * (10 / 6);
      if (pat === 3) off = lane + Math.sin(k / 6 * Math.PI) * (lane > 0 ? -3 : 3);
      addItem(ch, 'coin', d, off);
    }
    const obsN = i < 3 ? 1 : 1 + (r() < 0.45 ? 1 : 0);
    for (let k = 0; k < obsN; k++) {
      const d = d0 + 28 + k * 6 + r() * 4;
      const kind = bm.obstacles[Math.floor(r() * bm.obstacles.length)];
      const off = (r() - 0.5) * (2 * W - 5);
      if (kind === 'barrel') { for (let b = 0; b < 3; b++) addItem(ch, 'barrel', d + b * 0.2, off + (b - 1) * 1.7); }
      else addItem(ch, kind, d, off);
    }
    if (r() < 0.18) addItem(ch, 'chest', d0 + 36, (r() - 0.5) * 10);
  }

  // 동물 친구들
  if (i > 0) {
    if (r() < 0.9) addAnimal(ch, nextAnimal(bm, 'land'), d0 + 12 + r() * 16, r);
    if (r() < 0.65) addAnimal(ch, nextAnimal(bm, 'water'), d0 + 6 + r() * 26, r);
    if (r() < 0.3) addAnimal(ch, nextAnimal(bm, 'air'), d0 + r() * CH, r);
  }
  return ch;
}

function addItem(ch, type, d, off) {
  let obj, rad = 1.2, y = 0.1;
  switch (type) {
    case 'coin': obj = A.coin(); rad = 1.1; y = 1.0; break;
    case 'chest': obj = A.chest(); rad = 1.4; y = 0.1; break;
    case 'barrel': obj = A.barrel(); rad = 0.9; break;
    case 'rock': obj = A.waterRock(); rad = 1.6; break;
    case 'ice': obj = A.iceFloe(); rad = 1.6; break;
    case 'log': obj = A.log(); rad = 1.7; break;
  }
  place(obj, d, off, y);
  if (type === 'log') obj.rotation.y = Math.random() - 0.5;
  ch.group.add(obj);
  ch.items.push({ type, d, off, obj, rad, y, alive: true, seed: Math.random() * 6 });
}

function addAnimal(ch, key, d, r) {
  if (!key) return;
  const def = A.ANIMALS[key];
  const a = def.make();
  let off, y = 0;
  const side = r() < 0.5 ? -1 : 1;
  if (def.where === 'land') {
    const u = def.far ? 13 + r() * 4 : 4 + r() * 5;
    off = side * (W + u); y = bankY(u, ch.bm, d, side) - 0.1;
  } else if (def.where === 'water') {
    off = side * (W - (def.big ? 2.5 : 2.2));
    if (key === 'duck') off = side * (W - 3);
  } else { off = (r() - 0.5) * 8; y = 0; }
  place(a.root, d, off, y);
  // 강을 보면서 다가오는 배 쪽으로 살짝
  if (def.where !== 'air') {
    const dirx = -side * 0.75, dirz = 0.65;
    a.root.rotation.y = Math.atan2(dirx, dirz);
    if (key === 'dolphin' || key === 'croc' || key === 'duck') a.root.rotation.y = Math.PI * (key === 'duck' ? 1 : 0) - Math.atan(slopeAt(d));
  }
  ch.group.add(a.root);
  ch.animals.push({ key, def, a, d, off, greet: -1 });
}

function disposeChunk(ch) {
  scene.remove(ch.group);
  ch.group.traverse(o => { if (o.geometry && o.geometry.type === 'BufferGeometry' && o.material === bankMat) o.geometry.dispose(); if (o.isSprite) { o.material.map.dispose(); o.material.dispose(); } });
}

function updateChunks(d) {
  const cur = Math.floor(d / CH);
  for (let i = cur - BEHIND; i <= cur + AHEAD; i++) if (i >= 0 && !chunks.has(i)) chunks.set(i, makeChunk(i));
  for (const [i, ch] of chunks) if (i < cur - BEHIND || i > cur + AHEAD + 1) { disposeChunk(ch); chunks.delete(i); }
}
function resetWorld() {
  for (const ch of chunks.values()) disposeChunk(ch);
  chunks.clear();
  for (const k in biomeCycle) delete biomeCycle[k];
}

// ───────────── 배 ─────────────
const boat = A.makeBoat();
scene.add(boat.root);
const st = {
  phase: 'menu', d: 0, off: 0, vOff: 0, speed: 15, steer: 0, time: ROUND_TIME,
  score: 0, coins: 0, combo: 0, boost: 0, boostCd: 0, fireCd: 0, bump: 0, met: new Set(), newMet: new Set(), barrels: 0,
};
const BASE_SPEED = 15;
const cannonballs = [];
const ballMat = A.M(0x22222a);

// ───────────── 입력 ─────────────
const input = { phone: 0, phoneActive: false, key: 0, touch: 0 };
const keys = {};
addEventListener('keydown', e => {
  keys[e.code] = true;
  if (e.code === 'Space') { e.preventDefault(); fire(); }
  if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'ArrowUp') boost();
  if (e.code === 'Enter' && st.phase !== 'play' && st.phase !== 'count') startGame();
});
addEventListener('keyup', e => { keys[e.code] = false; });
function hold(id, fn) {
  const el = $(id);
  const on = e => { e.preventDefault(); el.classList.add('on'); fn(true); };
  const off = e => { e.preventDefault(); el.classList.remove('on'); fn(false); };
  el.addEventListener('pointerdown', on); el.addEventListener('pointerup', off); el.addEventListener('pointercancel', off); el.addEventListener('pointerleave', off);
}
const tdir = { L: false, R: false };
hold('tL', v => { tdir.L = v; }); hold('tR', v => { tdir.R = v; });
hold('tF', v => { if (v) fire(); }); hold('tB', v => { if (v) boost(); });
const isTouch = matchMedia('(pointer: coarse)').matches;

function fire() {
  if (st.phase !== 'play' || st.fireCd > 0) return;
  st.fireCd = 0.45;
  const m = new THREE.Mesh(A.G.sphLo, ballMat);
  m.scale.setScalar(0.38);
  scene.add(m);
  cannonballs.push({ m, d: st.d + 2.5, off: st.off, vy: 3.5, y: 1.4, t: 0 });
  burst(boat.cannon.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.3, 0)), 0xdddddd, 8, 3, 0.4, 0.5);
  boat.cannon.position.z = -1.3;
  sfx('cannon');
  send({ t: 'buzz', ms: 40 });
}
function boost() {
  if (st.phase !== 'play' || st.boostCd > 0) return;
  st.boost = 2.2; st.boostCd = 6;
  sfx('boost');
  toast('🚀 슈웅!', '', 900);
}

// ───────────── 휴대폰 핸들 연결 (PeerJS / WebRTC) ─────────────
let peer = null, conn = null;
function roomCode() {
  let c = localStorage.getItem('kkoma-room');
  if (!c) { c = String(1000 + Math.floor(Math.random() * 9000)); localStorage.setItem('kkoma-room', c); }
  return c;
}
let code = roomCode(), peerTries = 0;
function showQR() {
  const url = new URL('controller.html?room=' + code, location.href).href;
  $('code').textContent = code;
  $('ctrlurl').textContent = url;
  try {
    const qr = qrcode(0, 'M'); qr.addData(url); qr.make();
    $('qr').innerHTML = qr.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
  } catch { $('qr').textContent = url; }
  if (location.protocol === 'file:' || /^(localhost|127\.)/.test(location.hostname)) {
    $('connstate').innerHTML = '⚠️ 휴대폰 연결은 https 주소(예: GitHub Pages)에서 열어야 해요';
  }
}
function startPeer() {
  if (typeof Peer === 'undefined') { $('connstate').textContent = '⚠️ 핸들 연결 모듈을 불러오지 못했어요'; return; }
  showQR();
  peer = new Peer('kkomaboat-' + code, { debug: 0 });
  peer.on('open', () => { peerTries = 0; if (!conn) $('connstate').textContent = '📡 휴대폰 연결을 기다려요…'; });
  peer.on('connection', c => {
    if (conn) try { conn.close(); } catch {}
    conn = c;
    c.on('open', () => { setConn(true); sendState(); });
    c.on('data', onPhone);
    c.on('close', () => { if (conn === c) { conn = null; setConn(false); } });
    c.on('error', () => {});
  });
  peer.on('disconnected', () => { setTimeout(() => { try { peer.reconnect(); } catch {} }, 1500); });
  peer.on('error', e => {
    if (e.type === 'unavailable-id') {
      peer.destroy();
      if (++peerTries < 3) setTimeout(startPeer, 2500);
      else { code = String(1000 + Math.floor(Math.random() * 9000)); localStorage.setItem('kkoma-room', code); peerTries = 0; startPeer(); }
    } else if (e.type === 'network' || e.type === 'server-error' || e.type === 'socket-error') {
      $('connstate').textContent = '⚠️ 인터넷 연결이 필요해요 (키보드·터치로는 바로 할 수 있어요)';
    }
  });
}
function setConn(on) {
  input.phoneActive = on;
  $('conn').textContent = on ? '📱 핸들 연결됨' : '📱 핸들 없음';
  $('connstate').innerHTML = on ? '<span class="ok">✅ 핸들 연결 완료! 휴대폰에서 출발을 눌러도 돼요</span>' : '📡 휴대폰 연결을 기다려요…';
  if (on) { sfx('ding'); }
  updateTouchUI();
}
function onPhone(m) {
  if (!m || typeof m !== 'object') return;
  if (m.t === 's') input.phone = Math.max(-1, Math.min(1, +m.v || 0));
  else if (m.t === 'fire') fire();
  else if (m.t === 'boost') boost();
  else if (m.t === 'start') { if (st.phase === 'menu' || st.phase === 'end') startGame(); }
}
function send(m) { if (conn && conn.open) try { conn.send(m); } catch {} }
let lastSent = 0;
function sendState(force) {
  const now = performance.now();
  if (!force && now - lastSent < 400) return;
  lastSent = now;
  send({ t: 'st', phase: st.phase, score: st.score, time: Math.ceil(st.time), friends: st.met.size });
}

// ───────────── HUD ─────────────
let toastTimer = 0;
function toast(main, sub = '', ms = 2200) {
  const el = $('toast');
  el.innerHTML = main + (sub ? `<small>${sub}</small>` : '');
  el.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('on'), ms);
}
function bigText(t, ms = 800) {
  const el = $('big');
  el.textContent = t;
  el.animate([{ opacity: 0, transform: 'scale(.4)' }, { opacity: 1, transform: 'scale(1.1)', offset: 0.3 }, { opacity: 1, transform: 'scale(1)', offset: 0.75 }, { opacity: 0, transform: 'scale(1.3)' }], { duration: ms, easing: 'ease-out' });
}
function updateTouchUI() {
  $('touch').style.display = st.phase === 'play' && isTouch && !input.phoneActive ? 'flex' : 'none';
}
let shownBiome = null;
function updateHUD() {
  $('score').textContent = st.score;
  $('friendsN').textContent = st.met.size;
  $('timefill').style.width = (st.time / ROUND_TIME * 100) + '%';
  const bm = biomeOf(st.d);
  if (bm !== shownBiome) { shownBiome = bm; $('biome').textContent = bm.name; }
}

// ───────────── 게임 흐름 ─────────────
let countT = 0;
function startGame() {
  unlockAudio();
  $('menu').classList.remove('show'); $('end').classList.remove('show');
  resetWorld();
  Object.assign(st, { phase: 'count', d: 0, off: 0, vOff: 0, speed: 0, time: ROUND_TIME, score: 0, coins: 0, combo: 0, boost: 0, boostCd: 0, fireCd: 0, bump: 0, barrels: 0 });
  st.met = new Set(); st.newMet = new Set();
  countT = 3.6;
  bigText('3');
  music.start();
  sendState(true);
  requestWake();
}
function endGame() {
  st.phase = 'end';
  updateTouchUI();
  music.stop();
  sfx('fanfare');
  const stars = st.score >= 900 ? 3 : st.score >= 450 ? 2 : 1;
  $('stars').textContent = '⭐'.repeat(stars) + '☆'.repeat(3 - stars);
  $('finalScore').textContent = st.score;
  $('finalSub').textContent = `금화 ${st.coins}개 · 나무통 ${st.barrels}개 · 동물 친구 ${st.met.size}마리`;
  const saw = JSON.parse(localStorage.getItem('kkoma-met') || '[]');
  const all = new Set([...saw, ...st.met]);
  localStorage.setItem('kkoma-met', JSON.stringify([...all]));
  $('friendList').innerHTML = [...st.met].map(k => `<span class="${saw.includes(k) ? '' : 'new'}">${A.ANIMALS[k].emoji} ${A.ANIMALS[k].name}${saw.includes(k) ? '' : ' 🆕'}</span>`).join('') || '<span>다음엔 동물 친구를 만나 봐요!</span>';
  setTimeout(() => $('end').classList.add('show'), 900);
  speak(`탐험 끝! 동물 친구 ${st.met.size}마리를 만났어요`);
  sendState(true);
}
function goHome() {
  $('end').classList.remove('show'); $('menu').classList.add('show');
  st.phase = 'menu'; resetWorld(); st.d = 0; st.off = 0; sendState(true);
}
$('startBtn').onclick = startGame;
$('againBtn').onclick = startGame;
$('homeBtn').onclick = goHome;
$('fsBtn').onclick = () => { unlockAudio(); const el = document.documentElement; (el.requestFullscreen || el.webkitRequestFullscreen)?.call(el)?.catch?.(() => {}); };
$('sndBtn').onclick = () => { unlockAudio(); setMuted(!isMuted()); $('sndBtn').textContent = isMuted() ? '🔇 소리 꺼짐' : '🔊 소리 켜짐'; };
addEventListener('pointerdown', unlockAudio, { once: true });

let wake = null;
async function requestWake() { try { if (!wake && navigator.wakeLock) { wake = await navigator.wakeLock.request('screen'); wake.addEventListener('release', () => { wake = null; }); } } catch {} }

// ───────────── 메인 루프 ─────────────
const clock = new THREE.Clock();
let T = 0, wakeT = 0;
const tmpV = new THREE.Vector3();
const fogC = new THREE.Color(), skyC = new THREE.Color(), watC = new THREE.Color();

function frame() {
  const dt = Math.min(0.05, clock.getDelta());
  T += dt;

  // 상태별 진행
  if (st.phase === 'count') {
    const prev = Math.ceil(countT - 0.6);
    countT -= dt;
    const now = Math.ceil(countT - 0.6);
    if (now !== prev && now > 0) { bigText(String(now)); sfx('tick'); }
    if (countT <= 0.6 && prev > 0) { bigText('출발!', 1000); sfx('go'); speak('출발!'); }
    if (countT <= 0) { st.phase = 'play'; updateTouchUI(); sendState(true); }
  }

  let steer = 0;
  if (st.phase === 'play') {
    const k = (keys.ArrowLeft || keys.KeyA ? -1 : 0) + (keys.ArrowRight || keys.KeyD ? 1 : 0) + (tdir.L ? -1 : 0) + (tdir.R ? 1 : 0);
    steer = input.phoneActive && Math.abs(input.phone) > 0.04 ? input.phone : Math.max(-1, Math.min(1, k));
    st.time -= dt;
    if (st.time <= 0) { st.time = 0; endGame(); }
  } else if (st.phase === 'menu' || st.phase === 'end') {
    // 데모 주행
    steer = Math.max(-1, Math.min(1, (Math.sin(T * 0.4) * 4 - st.off) * 0.4));
  }
  st.steer += (steer - st.steer) * Math.min(1, dt * 10);

  const target = st.phase === 'count' ? 0 : (st.phase === 'play' ? BASE_SPEED : 11) * (st.boost > 0 ? 1.65 : 1) * (st.bump > 0 ? 0.45 : 1);
  st.speed += (target - st.speed) * Math.min(1, dt * (st.bump > 0 ? 6 : 1.6));
  st.boost = Math.max(0, st.boost - dt); st.boostCd = Math.max(0, st.boostCd - dt);
  st.fireCd = Math.max(0, st.fireCd - dt); st.bump = Math.max(0, st.bump - dt);
  st.d += st.speed * dt;

  // 좌우 이동
  const tv = st.steer * 11;
  st.vOff += (tv - st.vOff) * Math.min(1, dt * 6);
  st.off += st.vOff * dt;
  const lim = W - 1.7;
  if (Math.abs(st.off) > lim) {
    st.off = Math.sign(st.off) * lim;
    if (Math.abs(st.vOff) > 4 && st.phase === 'play') { st.vOff *= -0.5; bump(); } else st.vOff = 0;
  }

  updateChunks(st.d);

  // 배 위치/방향
  const bx = centerX(st.d) + st.off, bz = -st.d;
  const yaw = -Math.atan(slopeAt(st.d) + st.vOff / Math.max(6, st.speed));
  boat.root.position.set(bx, Math.sin(T * 2.2) * 0.08, bz);
  boat.root.rotation.y = yaw;
  boat.root.rotation.z = -st.vOff * 0.018 + (st.bump > 0 ? Math.sin(T * 40) * 0.06 : 0);
  boat.root.rotation.x = Math.sin(T * 1.7) * 0.03 - (st.boost > 0 ? 0.06 : 0);
  boat.oars.forEach((o, i) => { const a = T * (st.boost > 0 ? 9 : 5.5); o.rotation.x = Math.sin(a) * 0.6; o.rotation.z = (i ? -1 : 1) * Math.cos(a) * 0.25; });
  boat.flag.rotation.y = Math.sin(T * 6) * 0.25;
  boat.head.rotation.y = st.steer * 0.4;
  boat.arms.forEach((a, i) => { a.rotation.z = (i ? -1 : 1) * 0.2 - st.steer * 0.4; });
  boat.cannon.position.z += (-1.6 - boat.cannon.position.z) * Math.min(1, dt * 8);

  // 물보라
  wakeT -= dt;
  if (wakeT <= 0 && st.speed > 3) {
    wakeT = 0.06;
    for (const sd of [-1, 1]) {
      tmpV.set(sd * 1.1, 0.1, 1.6).applyEuler(boat.root.rotation).add(boat.root.position);
      burst(tmpV, 0xffffff, 1, 1.5, 0.14, 0.45);
    }
  }

  // 카메라
  const camD = st.d - 11.5;
  const camX = centerX(camD) + st.off * 0.75;
  camera.position.x += (camX - camera.position.x) * Math.min(1, dt * 4);
  camera.position.y = 6.6;
  camera.position.z = -camD;
  camera.lookAt(centerX(st.d + 16) + st.off * 0.8, 0.6, -(st.d + 16));
  if (st.bump > 0.25) camera.position.y += Math.sin(T * 50) * 0.08;

  // 물·하늘
  water.position.set(Math.round(bx / TILE) * TILE, 0, Math.round(bz / TILE) * TILE);
  wTex.offset.set(Math.sin(T * 0.3) * 0.04, T * 0.03);
  const bm = biomeOf(st.d + 30);
  const k = Math.min(1, dt * 0.8);
  skyC.set(bm.sky); fogC.set(bm.fog); watC.set(bm.water);
  scene.background.lerp(skyC, k); scene.fog.color.lerp(fogC, k); waterMat.color.lerp(watC, k);
  clouds.position.set(camera.position.x, 0, camera.position.z);
  snow.position.set(camera.position.x, 0, camera.position.z - 20);
  snowMat.opacity += ((bm.key === 'snow' ? 0.9 : 0) - snowMat.opacity) * k;
  snow.visible = snowMat.opacity > 0.02;
  if (snow.visible) { const p = snowGeo.attributes.position; for (let i = 0; i < p.count; i++) { let y = p.getY(i) - dt * 3; if (y < 0) y += 30; p.setY(i, y); } p.needsUpdate = true; }
  sun.position.set(bx - 30, 60, bz + 20); sun.target.position.set(bx, 0, bz);

  // 아이템·동물
  for (const ch of chunks.values()) {
    for (const u of ch.updaters) u(T);
    for (const it of ch.items) {
      if (!it.alive) continue;
      if (it.type === 'coin') { it.obj.rotation.y = T * 3 + it.seed; it.obj.position.y = 1 + Math.sin(T * 3 + it.seed) * 0.15; }
      else if (it.type !== 'rock') it.obj.position.y = it.y + Math.sin(T * 2 + it.seed) * 0.08;
      const dd = it.d - st.d, doff = it.off - st.off;
      if (st.phase === 'play' && Math.abs(dd) < it.rad + 0.6 && Math.abs(doff) < it.rad + 0.9) hit(it);
    }
    for (const an of ch.animals) {
      if (an.greet < 0 && st.d > an.d - 24 && st.d < an.d + 5) greet(an);
      an.a.update(T, an.greet < 0 ? 99 : T - an.greet);
      if (an.lbl) {
        const age = T - an.greet;
        const s = age < 0.3 ? age / 0.3 : age > 3.2 ? Math.max(0, 1 - (age - 3.2) / 0.4) : 1;
        an.lbl.scale.set(9.6 * s * 0.75, 2 * s * 0.75, 1);
        if (age > 3.6) { an.a.root.remove(an.lbl); an.lbl.material.map.dispose(); an.lbl.material.dispose(); an.lbl = null; }
      }
    }
  }

  // 대포알
  for (let i = cannonballs.length - 1; i >= 0; i--) {
    const c = cannonballs[i];
    c.t += dt; c.d += (st.speed + 38) * dt; c.vy -= 6 * dt; c.y += c.vy * dt;
    c.m.position.set(centerX(c.d) + c.off, c.y, -c.d);
    let done = c.t > 1.3 || c.y < -0.3;
    for (const ch of chunks.values()) for (const it of ch.items) {
      if (!it.alive || done) continue;
      if ((it.type === 'barrel' || it.type === 'chest') && Math.abs(it.d - c.d) < 1.6 && Math.abs(it.off - c.off) < 1.6) { hit(it, true); done = true; }
    }
    if (c.y < -0.3) burst(c.m.position, 0xbfe9ff, 6, 4, 0.3, 0.6);
    if (done) { scene.remove(c.m); cannonballs.splice(i, 1); }
  }

  updateParts(dt);
  updateHUD();
  sendState();
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}

function bump() {
  if (st.bump > 0.3) return;
  st.bump = 0.8; st.combo = 0;
  sfx('bump');
  send({ t: 'buzz', ms: 180 });
  burst(boat.root.position.clone().add(new THREE.Vector3(0, 0.5, -2)), 0xffffff, 12, 6, 0.35, 0.7);
}

function hit(it, byBall = false) {
  const p = it.obj.getWorldPosition(new THREE.Vector3());
  switch (it.type) {
    case 'coin':
      it.alive = false; it.obj.visible = false;
      st.combo++; st.coins++;
      st.score += 10 + Math.min(st.combo, 10);
      sfx('coin', st.combo);
      burst(p, 0xffd23f, 7, 5, 0.22, 0.6);
      break;
    case 'chest':
      it.alive = false; it.obj.visible = false;
      st.score += 100; st.coins += 10;
      sfx('treasure'); toast('💰 보물상자!', '+100', 1500);
      burst(p, 0xffd23f, 26, 9, 0.3, 1.1);
      send({ t: 'buzz', ms: 80 });
      break;
    case 'barrel':
      it.alive = false; it.obj.visible = false;
      burst(p, 0xb06a2c, 12, 8, 0.3, 0.9);
      if (byBall) { st.score += 30; st.barrels++; sfx('boom'); burst(p, 0xffd23f, 10, 7, 0.25, 0.8); }
      else { bump(); }
      break;
    default:
      if (!byBall) { bump(); st.off += Math.sign(st.off - it.off || 1) * 0.6; st.vOff = Math.sign(st.off - it.off || 1) * 5; }
  }
}

function greet(an) {
  an.greet = T;
  const def = an.def;
  if (st.phase !== 'play') return;
  const first = !st.met.has(an.key);
  st.met.add(an.key);
  an.lbl = label(`${def.emoji} ${def.name}`);
  an.lbl.position.set(0, def.where === 'air' ? 15 : an.a.labelY, 0);
  an.a.root.add(an.lbl);
  if (an.a.roar) sfx('roar', an.key === 'trex' ? 1 : 0.6);
  else if (def.where === 'water') sfx('splash');
  if (first) {
    st.score += 50;
    toast(`${def.emoji} ${def.name}`, '새 친구를 만났어요! +50', 2200);
    sfx('friend');
    send({ t: 'friend', name: def.name, emoji: def.emoji });
  }
  speak(def.name + (first ? ' 안녕!' : ''));
}

// 시작
showQR();
startPeer();
requestAnimationFrame(frame);
document.fonts?.ready?.then(() => {});
window.__game = { st, startGame, input };
