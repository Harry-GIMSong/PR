// 글을 손글씨·캘리그라피 그림으로 그리는 부분. 모든 좌표는 가로 1080 기준이고, 같은 seed면 언제나 같은 그림이 나옵니다.
export const FONTS = [
  { id: "brush", name: "붓펜", family: "Nanum Brush Script", k: 1.12, lh: 1.02, brush: .55, jit: 1 },
  { id: "bold", name: "굵은 먹", family: "East Sea Dokdo", k: 1.18, lh: .98, brush: .9, jit: 1, bold: .012 },
  { id: "rough", name: "거친 붓", family: "Dokdo", k: .98, lh: 1.08, brush: 1, jit: .8 },
  { id: "pen", name: "펜글씨", family: "Nanum Pen Script", k: 1.08, lh: 1.04, brush: 0, jit: .9 },
  { id: "neat", name: "또박또박", family: "Gaegu", k: .86, lh: 1.25, tr: .9, brush: 0, jit: .7, bold: .012 },
  { id: "round", name: "동글동글", family: "Hi Melody", k: .9, lh: 1.2, tr: .9, brush: 0, jit: .7, bold: .01 },
  { id: "flower", name: "꾹꾹 눌러", family: "Gamja Flower", k: .88, lh: 1.2, tr: .9, brush: 0, jit: .7 },
  { id: "old", name: "옛 간판", family: "Yeon Sung", k: .84, lh: 1.22, brush: .3, jit: .5 }
];
export const PAPERS = [
  { id: "hanji", name: "한지", bg: "#fbf8ef" },
  { id: "grid", name: "모눈", bg: "#ffffff" },
  { id: "pink", name: "분홍 수채", bg: "#fff6f6" },
  { id: "sky", name: "하늘 수채", bg: "#f5fafe" },
  { id: "kraft", name: "크라프트", bg: "#d3b08a" },
  { id: "night", name: "밤하늘", bg: "#1b2a4e", dark: true },
  { id: "red", name: "연하장", bg: "#b3142f", dark: true }
];
export const DECOS = [
  { id: "camellia", name: "동백꽃" }, { id: "pine", name: "솔가지" }, { id: "snow", name: "눈송이" },
  { id: "heart", name: "하트" }, { id: "none", name: "없음" }
];
const LIGHT_INKS = [["#1d1a1c", "먹"], ["#1f3a7a", "남색"], ["#b3142f", "동백"], ["#1f5a3d", "솔"]];
const DARK_INKS = [["#fffaf0", "흰색"], ["#f6cf6b", "금색"], ["#ffc4cd", "분홍"], ["#bfe3ff", "하늘"]];
const pick = (list, id) => list.find(x => x.id === id) || list[0];
export const inksFor = paper => (pick(PAPERS, paper).dark ? DARK_INKS : LIGHT_INKS);

export function rng(seed) {
  let a = (seed | 0) || 1;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const seg = typeof Intl !== "undefined" && Intl.Segmenter ? new Intl.Segmenter("ko", { granularity: "grapheme" }) : null;
const glyphs = s => (seg ? [...seg.segment(s)].map(x => x.segment) : Array.from(s));
export const wordsOf = text => text.split(/\s+/).filter(Boolean);
const mk = (w, h) => { const c = document.createElement("canvas"); c.width = Math.round(w); c.height = Math.round(h); return c; };
const stack = f => `"${f.family}","Nanum Pen Script","Apple SD Gothic Neo","Noto Sans KR",sans-serif`;

// 구글 폰트는 쓰인 글자 조각만 내려받으므로, 그리기 전에 그 글자들을 기다립니다. 느리면 7초 뒤 그냥 그립니다.
export async function loadFont(family, text) {
  const wait = new Promise(r => setTimeout(r, 7000));
  try { await Promise.race([Promise.all([`40px "${family}"`, `40px "Nanum Pen Script"`].map(f => document.fonts.load(f, text || "가"))), wait]); } catch { /* 폰트 없이 그림 */ }
}

function layout(ctx, words, f, fs, width) {
  const lines = []; let line = [], w = 0;
  const flush = () => { lines.push({ items: line, w, s: line.reduce((m, g) => Math.max(m, g.s), 1) }); line = []; w = 0; };
  for (const tok of words) {
    if (tok === "\n") { flush(); continue; }
    const size = fs * tok.s;
    ctx.font = `${size}px ${stack(f)}`;
    const gs = tok.gs.map(g => ({ ...g, s: tok.s, em: tok.em, w: ctx.measureText(g.ch).width * g.z * (f.tr || 1) }));
    const tw = gs.reduce((a, g) => a + g.w, 0), space = line.length ? fs * .24 : 0;
    if (line.length && w + space + tw > width) flush(); else if (space) { w += space; line.push({ ch: "", w: space, s: 1 }); }
    for (const g of gs) { if (line.length && w + g.w > width) flush(); line.push(g); w += g.w; }
  }
  flush();
  return { lines, h: lines.reduce((a, l) => a + (l.items.length ? l.s : .6) * fs * f.lh, 0), w: Math.max(...lines.map(l => l.w)) };
}

function tokens(text, em, f, r) {
  let n = -1; const out = [];
  text.replace(/\r/g, "").trim().split("\n").forEach((p, i) => {
    if (i) out.push("\n");
    for (const w of wordsOf(p)) {
      n++; const on = em.includes(n);
      out.push({ s: on ? 1.5 : 1, em: on, gs: glyphs(w).map(ch => ({ ch, z: 1 + (r() - .5) * .16 * f.jit, a: (r() - .5) * .11 * f.jit, dy: (r() - .5) * .1 * f.jit, o: .84 + r() * .16 })) });
    }
  });
  return out;
}

function paper(ctx, p, W, H, r) {
  ctx.fillStyle = p.bg; ctx.fillRect(0, 0, W, H);
  const blot = (color, n, a) => {
    for (let i = 0; i < n; i++) {
      const top = i % 2, x = r() * W, y = top ? r() * H * .3 : H * (.72 + r() * .3), R = 200 + r() * 260;
      const g = ctx.createRadialGradient(x, y, R * .1, x, y, R);
      g.addColorStop(0, color + a); g.addColorStop(.75, color + a); g.addColorStop(1, color + "00");
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y, R, R * (.6 + r() * .3), r() * 3, 0, 7); ctx.fill();
    }
  };
  if (p.id === "pink") { blot("#ff9fb0", 7, "3a"); blot("#ffc98a", 3, "30"); }
  if (p.id === "sky") { blot("#7cc3ee", 7, "3a"); blot("#b9b4f2", 3, "30"); }
  if (p.id === "grid") {
    ctx.strokeStyle = "#cfe0ee"; ctx.lineWidth = 2; ctx.beginPath();
    for (let x = 30; x < W; x += 60) { ctx.moveTo(x, 0); ctx.lineTo(x, H); }
    for (let y = 30; y < H; y += 60) { ctx.moveTo(0, y); ctx.lineTo(W, y); }
    ctx.stroke();
  }
  if (p.id === "night") {
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#14213f"); g.addColorStop(1, "#34487c"); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 120; i++) { ctx.fillStyle = `rgba(255,250,225,${.2 + r() * .6})`; ctx.beginPath(); ctx.arc(r() * W, r() * H, .8 + r() * 2.6, 0, 7); ctx.fill(); }
  }
  if (p.id === "red") { ctx.strokeStyle = "#f6cf6b"; ctx.lineWidth = 5; ctx.strokeRect(36, 36, W - 72, H - 72); ctx.lineWidth = 1.5; ctx.strokeRect(50, 50, W - 100, H - 100); }
  if (p.id === "hanji" || p.id === "kraft") {
    const dark = p.id === "kraft"; ctx.lineCap = "round";
    for (let i = 0; i < 190; i++) {
      const x = r() * W, y = r() * H, a = r() * 6.3, l = 14 + r() * (dark ? 24 : 80);
      ctx.strokeStyle = dark ? (r() < .5 ? "rgba(95,60,25,.22)" : "rgba(255,240,215,.28)") : `rgba(150,120,70,${.05 + r() * .13})`;
      ctx.lineWidth = 1 + r() * 1.5; ctx.beginPath(); ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + Math.cos(a) * l, y + Math.sin(a) * l, x + Math.cos(a + .7) * l * 1.5, y + Math.sin(a + .7) * l * 1.5); ctx.stroke();
    }
  }
}

function leaf(ctx, x, y, a, l) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(a);
  const g = ctx.createLinearGradient(0, -l * .3, 0, l * .3); g.addColorStop(0, "#3f8a5c"); g.addColorStop(.5, "#23623f"); g.addColorStop(.52, "#1a4d32"); g.addColorStop(1, "#1f5a3a");
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(l * .3, -l * .36, l * .75, -l * .28, l, 0); ctx.bezierCurveTo(l * .75, l * .28, l * .3, l * .36, 0, 0); ctx.fill();
  ctx.strokeStyle = "rgba(200,235,205,.5)"; ctx.lineWidth = l * .014; ctx.beginPath(); ctx.moveTo(l * .06, 0); ctx.lineTo(l * .92, 0); ctx.stroke(); ctx.restore();
}
function flower(ctx, x, y, R, turn) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(turn);
  for (const [n, d, s] of [[5, .52, .56], [4, .3, .42]]) for (let i = 0; i < n; i++) {
    ctx.save(); ctx.rotate(i / n * 6.283 + (n === 4 ? .5 : 0)); ctx.translate(R * d, 0);
    const g = ctx.createRadialGradient(-R * .3, 0, R * .05, 0, 0, R * s * 1.05); g.addColorStop(0, "#a30f2c"); g.addColorStop(.7, "#dc2f4b"); g.addColorStop(1, "#f0607a");
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-R * d, 0);
    ctx.bezierCurveTo(-R * .1, -R * s * 1.25, R * s, -R * s * .95, R * s * .86, -R * .05); ctx.bezierCurveTo(R * s, R * s * .95, -R * .1, R * s * 1.25, -R * d, 0); ctx.fill();
    ctx.strokeStyle = "rgba(120,5,30,.35)"; ctx.lineWidth = R * .015; ctx.stroke(); ctx.restore();
  }
  ctx.fillStyle = "#f2a91d"; ctx.beginPath(); ctx.arc(0, 0, R * .2, 0, 7); ctx.fill();
  for (let i = 0; i < 18; i++) { const a = i * 2.4, d = R * .056 * Math.sqrt(i + 1); ctx.fillStyle = i % 3 ? "#ffd95a" : "#fff0ad"; ctx.beginPath(); ctx.arc(Math.cos(a) * d, Math.sin(a) * d, R * .036, 0, 7); ctx.fill(); }
  ctx.restore();
}
export function camellia(ctx, x, y, R) { [[-2.5, 1.5], [-.5, 1.6], [.55, 1.45], [-1.45, 1.4]].forEach(([a, l]) => leaf(ctx, x + Math.cos(a) * R * .45, y + Math.sin(a) * R * .45, a, R * l)); flower(ctx, x, y, R, .3); }

function sprig(ctx, x, y, a, l, r) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.lineCap = "round";
  ctx.strokeStyle = "#7a5534"; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(l * .5, 14, l, 0); ctx.stroke();
  for (let i = 0; i < 64; i++) {
    const t = .06 + i / 66, s = i % 2 ? 1 : -1, n = l * (.3 - t * .14) * (.8 + r() * .4), b = s * (.55 + r() * .3), py = 28 * t * (1 - t);
    ctx.strokeStyle = ["#1f5a3a", "#2f7a50", "#4b9a68"][i % 3]; ctx.lineWidth = 4.5; ctx.beginPath(); ctx.moveTo(l * t, py); ctx.lineTo(l * t + Math.cos(b) * n, py + Math.sin(b) * n); ctx.stroke();
  }
  ctx.restore();
}
function flake(ctx, x, y, R, a, color) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.strokeStyle = color; ctx.lineWidth = Math.max(2, R * .08); ctx.lineCap = "round"; ctx.beginPath();
  for (let i = 0; i < 6; i++) { const c = Math.cos(i * Math.PI / 3), s = Math.sin(i * Math.PI / 3); ctx.moveTo(0, 0); ctx.lineTo(c * R, s * R); for (const q of [.5, .75]) for (const d of [.6, -.6]) { const e = i * Math.PI / 3 + d; ctx.moveTo(c * R * q, s * R * q); ctx.lineTo(c * R * q + Math.cos(e) * R * .28, s * R * q + Math.sin(e) * R * .28); } }
  ctx.stroke(); ctx.restore();
}
function heart(ctx, x, y, R, a, color) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(0, R * .9);
  ctx.bezierCurveTo(-R * 1.5, -R * .1, -R * .8, -R * 1.1, 0, -R * .35); ctx.bezierCurveTo(R * .8, -R * 1.1, R * 1.5, -R * .1, 0, R * .9); ctx.fill(); ctx.restore();
}
function deco(ctx, id, p, W, H, r) {
  if (id === "camellia") { camellia(ctx, 110, H - 95, 118); leaf(ctx, W - 40, 60, 2.6, 130); flower(ctx, W - 50, 48, 78, 1); }
  if (id === "pine") {
    sprig(ctx, W + 20, 30, 2.75, 330, r); sprig(ctx, W + 10, 10, 2.1, 210, r); sprig(ctx, -20, H - 20, -.35, 300, r); sprig(ctx, -10, H, -1, 190, r);
    for (const [x, y] of [[W - 120, 96], [W - 82, 122], [W - 92, 76], [92, H - 92], [128, H - 74], [116, H - 112]]) { const g = ctx.createRadialGradient(x - 6, y - 7, 2, x, y, 21); g.addColorStop(0, "#ff7a86"); g.addColorStop(.5, "#d3203f"); g.addColorStop(1, "#97102a"); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 20, 0, 7); ctx.fill(); }
  }
  if (id === "snow") {
    const c = p.dark ? "rgba(255,255,255,.85)" : p.id === "kraft" ? "#fff" : "#8fc4e6";
    for (const [x, y, R] of [[W - 120, 110, 78], [W - 250, 70, 32], [W - 60, 240, 34], [120, H - 120, 88], [255, H - 72, 36], [62, H - 260, 30]]) flake(ctx, x, y, R, r(), c);
  }
  if (id === "heart") {
    const cs = p.id === "red" ? ["#f6cf6b", "#ffd9de", "#fff"] : ["#e8405c", "#ff93a4", "#ffc2cb"];
    [[W - 110, 110, 48], [W - 205, 78, 25], [W - 70, 208, 22], [105, H - 110, 54], [205, H - 80, 28], [72, H - 215, 22]].forEach(([x, y, R], i) => heart(ctx, x, y, R, (r() - .5) * .7, cs[i % 3]));
  }
}

function seal(ctx, name, x, y, gold) {
  const g = glyphs(name.replace(/[^\p{L}\p{N}]/gu, "")).slice(-2); if (!g.length) return;
  const w = 62, h = g.length > 1 ? 104 : 62;
  ctx.save(); ctx.translate(x, y); ctx.rotate(-.04); ctx.fillStyle = gold ? "#f6cf6b" : "#c3152f"; ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(0, -h / 2, w, h, 9); else ctx.rect(0, -h / 2, w, h); ctx.fill();
  ctx.fillStyle = gold ? "#8c0d23" : "#fff6ec"; ctx.font = '46px "Yeon Sung","Nanum Pen Script",sans-serif'; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  g.forEach((ch, i) => ctx.fillText(ch, w / 2, (g.length > 1 ? (i - .5) * 44 : 0) + 2, 52)); ctx.restore();
}

/** card: {text,to,from,font,paper,deco,ink,em,align,seed} → 캔버스 */
export async function renderCard(card, scale = 1) {
  const f = pick(FONTS, card.font), p = pick(PAPERS, card.paper), r = rng(card.seed);
  const text = card.text || " ", from = card.from || "", to = card.to || "";
  await Promise.all([loadFont(f.family, text + to + from + "에게.From"), from && loadFont("Yeon Sung", from)]);
  const n = text.length + (text.match(/\n/g) || []).length * 12;
  const W = 1080, H = n > 130 ? 1440 : n > 45 ? 1240 : 1080;
  const out = mk(W * scale, H * scale), ctx = out.getContext("2d"); ctx.scale(scale, scale);
  paper(ctx, p, W, H, r); deco(ctx, card.deco, p, W, H, r);

  const inks = inksFor(p.id), ink = (inks[card.ink] || inks[0])[0], accent = card.ink === 2 || p.id === "red" || p.dark ? (card.ink === 1 ? "#ffffff" : p.dark ? "#f6cf6b" : inks[0][0]) : "#b3142f";
  const layer = mk(W * scale, H * scale), t = layer.getContext("2d"); t.scale(scale, scale); t.textBaseline = "alphabetic";
  const toks = tokens(text, card.em || [], f, r);
  const top = to ? 215 : 150, boxH = H - top - 235, boxW = W - 200;
  let fs = 210 * f.k, L;
  while ((L = layout(t, toks, f, fs, boxW)).h > boxH && fs > 26) fs *= .95;
  // 한 단어가 줄 중간에서 끊기지 않도록 조금 더 줄여 봅니다
  t.font = `100px ${stack(f)}`;
  const longest = Math.max(...toks.map(k => (k === "\n" ? 0 : k.gs.reduce((a, g) => a + t.measureText(g.ch).width * g.z, 0) * k.s / 100)));
  if (longest * fs > boxW && boxW / longest > 60) fs = boxW / longest * .99;
  L = layout(t, toks, f, fs, boxW);
  // 줄 길이를 고르게: 줄 수가 늘지 않는 가장 좁은 폭을 찾습니다
  let lo = boxW * .45, hi = boxW; const lines = L.lines.length;
  for (let i = 0; i < 9; i++) { const m = (lo + hi) / 2; if (m >= longest * fs && layout(t, toks, f, fs, m).lines.length <= lines) hi = m; else lo = m; }
  L = layout(t, toks, f, fs, hi);

  const put = (g, x, y, size, color) => {
    t.save(); t.translate(x + g.w / 2, y + g.dy * size); t.rotate(g.a); t.scale(g.z, g.z); t.globalAlpha = g.o; t.font = `${size}px ${stack(f)}`; t.textAlign = "center"; t.fillStyle = color;
    t.fillText(g.ch, 0, 0); if (f.bold) { t.strokeStyle = color; t.lineWidth = size * f.bold; t.lineJoin = "round"; t.strokeText(g.ch, 0, 0); } t.restore();
  };
  const left = card.align === "left";
  t.save(); t.translate(W / 2, top + boxH / 2); t.rotate(f.brush ? -.022 : -.008); t.translate(-W / 2, -L.h / 2);
  let y = 0;
  for (const l of L.lines) {
    const lh = (l.items.length ? l.s : .6) * fs * f.lh;
    let x = (left ? (W - L.w) / 2 : (W - l.w) / 2) + (r() - .5) * fs * .16 * f.jit;
    for (const g of l.items) { if (g.ch) put(g, x, y + lh * .78, fs * g.s, g.em ? accent : ink); x += g.w; }
    y += lh;
  }
  t.restore();
  const small = (s, x, yy, right) => {
    const size = 76 * f.k; t.font = `${size}px ${stack(f)}`;
    let gs = glyphs(s).map(ch => ({ ch, z: 1, a: (r() - .5) * .08, dy: (r() - .5) * .05, o: .92, w: t.measureText(ch).width })), w = gs.reduce((a, g) => a + g.w, 0);
    const q = Math.min(1, 560 / w); if (q < 1) gs = gs.map(g => ({ ...g, w: g.w * q })); w *= q;
    if (right) x -= w; for (const g of gs) { put(g, x, yy, size * q, ink); x += g.w; }
  };
  if (to) small(`${to}에게`, 92, 142);
  if (from) small(from, W - 178, H - 88, true);

  // 붓 질감: 글자 위에서만 가는 결을 지워 마른 붓 느낌을 냅니다
  t.globalCompositeOperation = "destination-out"; t.lineCap = "round";
  for (let i = 0, N = f.brush ? 1500 * f.brush : 0; i < N; i++) {
    const x = r() * W, yy = r() * H, l = 20 + r() * 90; t.strokeStyle = `rgba(0,0,0,${.12 + r() * .5 * f.brush})`; t.lineWidth = .5 + r() * 1.7;
    t.beginPath(); t.moveTo(x, yy); t.lineTo(x + l, yy - l * (.08 + r() * .22)); t.stroke();
  }
  t.fillStyle = "rgba(0,0,0,.35)";
  for (let i = 0; i < 2600; i++) t.fillRect(r() * W, r() * H, 1 + r() * 1.6, 1 + r() * 1.6);

  if (f.brush && !p.dark) { ctx.save(); ctx.shadowColor = ink + "55"; ctx.shadowBlur = 7 * scale; ctx.drawImage(layer, 0, 0, W, H); ctx.restore(); }
  else ctx.drawImage(layer, 0, 0, W, H);
  if (from) seal(ctx, from, W - 154, H - 112, p.id === "red");
  layer.width = 0;
  return out;
}

/** 한 사람이 받은 카드를 한 장으로 모읍니다. iPhone 캔버스 한도(약 1,600만 화소)를 넘지 않게 줄입니다. */
export async function renderPoster(title, sub, cards) {
  const cols = cards.length < 2 ? 1 : cards.length < 5 ? 2 : cards.length < 13 ? 3 : 4, CW = 600, G = 44, M = 80, HEAD = 330;
  await loadFont("Nanum Brush Script", title + sub);
  const pics = []; for (const c of cards) pics.push(await renderCard(c, CW / 1080 * (cards.length > 16 ? .75 : 1)));
  const ys = Array(cols).fill(HEAD), pos = pics.map(c => { const i = ys.indexOf(Math.min(...ys)), h = c.height / c.width * CW, at = [M + i * (CW + G), ys[i], h]; ys[i] += h + G; return at; });
  const W = M * 2 + cols * CW + (cols - 1) * G, H = Math.max(...ys) + 60, s = Math.min(1, Math.sqrt(15e6 / (W * H)), 8000 / H);
  const out = mk(W * s, H * s), ctx = out.getContext("2d"), r = rng(7); ctx.scale(s, s);
  ctx.fillStyle = "#b3142f"; ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < W * H / 26000; i++) { ctx.fillStyle = `rgba(255,255,255,${.1 + r() * .35})`; ctx.beginPath(); ctx.arc(r() * W, r() * H, 2 + r() * 5, 0, 7); ctx.fill(); }
  camellia(ctx, W - 90, 90, 130); if (cols > 1) camellia(ctx, 70, H - 40, 100);
  ctx.fillStyle = "#fff"; ctx.textAlign = "center";
  let fs = 190; do ctx.font = `${fs}px "Nanum Brush Script",sans-serif`; while (ctx.measureText(title).width > W - 420 && (fs -= 8) > 60);
  ctx.fillText(title, W / 2, 195); ctx.fillStyle = "#ffd9de"; ctx.font = '74px "Nanum Brush Script",sans-serif'; ctx.fillText(sub, W / 2, 278, W - 200);
  pics.forEach((c, i) => {
    const [x, y, h] = pos[i]; ctx.save(); ctx.translate(x + CW / 2, y + h / 2); ctx.rotate((r() - .5) * .035);
    ctx.shadowColor = "rgba(60,0,12,.45)"; ctx.shadowBlur = 22 * s; ctx.shadowOffsetY = 10 * s; ctx.drawImage(c, -CW / 2, -h / 2, CW, h); ctx.restore(); c.width = 0;
  });
  return out;
}
