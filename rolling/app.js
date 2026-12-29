import { FONTS, PAPERS, DECOS, inksFor, wordsOf, renderCard, renderPoster } from "./render.js";

const $ = id => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem("rolling-" + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem("rolling-" + k, JSON.stringify(v)); } catch { /* 저장 못 해도 계속 */ } }
};
const newSeed = () => Math.floor(Math.random() * 2 ** 31);
const newId = n => { const a = "abcdefghijklmnopqrstuvwxyz0123456789", b = new Uint8Array(n * 2); let s = ""; while (s.length < n) for (const x of crypto.getRandomValues(b)) if (x < 252 && s.length < n) s += a[x % 36]; return s; };
let toastT;
function toast(msg) {
  const t = $("toast"); (document.querySelectorAll("dialog[open]").length ? [...document.querySelectorAll("dialog[open]")].pop() : document.body).append(t);
  t.textContent = msg; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, 3500);
}

/* ── 창 열고 닫기: 휴대폰 뒤로 가기로도 닫힙니다 ── */
const open = [];
function show(id) { const d = $(id); if (d.open) return; d.showModal(); open.push(d); history.pushState({ depth: open.length }, ""); }
let onClosed = null;
function hide() { return new Promise(r => { if (!open.length) return r(); onClosed = r; history.back(); }); }
addEventListener("popstate", e => {
  const depth = e.state?.depth || 0;
  while (open.length > depth) { const d = open.pop(); if (d.contains($("toast"))) document.body.append($("toast")); d.close(); }
  onClosed?.(); onClosed = null;
});
document.querySelectorAll("dialog").forEach(d => d.addEventListener("cancel", e => { e.preventDefault(); hide(); }));
document.querySelectorAll("[data-close]").forEach(b => { b.onclick = hide; });

/* ── Firebase ── */
const SDK = "https://www.gstatic.com/firebasejs/10.12.2";
let fsP;
function firebase() {
  fsP ||= (async () => {
    const config = (await import("./firebase-config.js")).default;
    if (!config) throw Object.assign(new Error("설정 없음"), { code: "nocfg" });
    const [a, f] = await Promise.all([import(`${SDK}/firebase-app.js`), import(`${SDK}/firebase-firestore.js`)]);
    return { ...f, db: f.getFirestore(a.initializeApp(config)) };
  })();
  fsP.catch(() => { fsP = null; });
  return fsP;
}
const why = e => e?.code === "permission-denied" ? "Firebase 규칙에 롤링페이퍼(rolls) 허용이 필요해요. rolling/README.md의 ‘처음 한 번’을 따라 해 주세요."
  : e?.code === "nocfg" ? "Firebase 설정이 없어 함께 쓰기를 할 수 없어요." : "연결하지 못했어요. 인터넷을 확인하고 다시 해 주세요.";
const within = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(Object.assign(new Error("시간 초과"), { code: "slow" })), ms))]);
// 인터넷이 느려도 이 휴대폰에는 바로 보이고, 연결되면 서버에 올라갑니다.
async function write(p) { try { await within(p, 6000); return true; } catch (e) { if (e.code === "slow") { toast("인터넷이 느려요. 이 화면을 켜 두면 연결될 때 올라가요."); return true; } toast(why(e)); return false; } }

const room = new URLSearchParams(location.search).get("room") || "";
let info = null, cards = [], who = null, mine = store.get("mine", {}), owner = store.get("owner", {});
const linkOf = r => `${location.origin}${location.pathname}?room=${r}`;
const nameOf = id => info?.people.find(p => p.id === id)?.name || "";

/* ── 첫 화면 ── */
function startHome() {
  $("home").hidden = false;
  renderCard({ text: "올 한 해\n정말 고마웠어요", from: "동백", font: "brush", paper: "hanji", deco: "camellia", ink: 0, em: [3], seed: 11 }, .75).then(c => $("sample").replaceChildren(c));
  const list = store.get("rooms", []);
  if (list.length) $("recent").append(el("span", { className: "lab", textContent: "이어서 열기" }), el("div", { className: "row" }, ...list.map(r => el("a", { href: linkOf(r.id), textContent: r.title, style: "color:var(--deep);padding:10px 4px;font-weight:700" }))));
  $("solo").onclick = () => startWrite(null);
  $("make").onsubmit = async e => {
    e.preventDefault(); const names = [...new Set($("mkNames").value.split(/[,\n，、]/).map(s => s.trim().slice(0, 12)).filter(Boolean))].slice(0, 40);
    if (!names.length) return;
    $("mkGo").disabled = true; $("mkGo").textContent = "만드는 중…"; $("mkErr").hidden = true;
    try {
      const f = await within(firebase(), 15000), id = newId(20);
      await within(f.setDoc(f.doc(f.db, "rolls", id), { title: $("mkTitle").value.trim() || "우리 팀 롤링페이퍼", people: names.map(name => ({ id: newId(6), name })), createdAt: Date.now() }), 15000);
      owner[id] = 1; store.set("owner", owner); location.href = linkOf(id);
    } catch (err) { $("mkErr").textContent = why(err); $("mkErr").hidden = false; $("mkGo").disabled = false; $("mkGo").textContent = "롤링페이퍼 만들기"; }
  };
}

/* ── 함께 쓰는 화면 ── */
function status(msg) { $("status").textContent = msg || ""; $("status").hidden = !msg; }
let f, unsub = [];
async function startRoom() {
  $("room").hidden = false; $("compose").disabled = true;
  if (!/^[a-z0-9]{20}$/.test(room)) { $("title").textContent = "링크를 확인해 주세요"; status("초대 링크가 잘렸어요. 받은 링크를 다시 눌러 주세요."); return; }
  $("title").textContent = "불러오는 중…"; ["invite", "poster", "manage"].forEach(i => { $(i).disabled = true; });
  try { f = await within(firebase(), 20000); } catch (e) { return fail(e); }
  unsub.push(f.onSnapshot(f.doc(f.db, "rolls", room), { includeMetadataChanges: true }, s => {
    if (!s.exists()) { if (s.metadata.fromCache) { status("연결하는 중이에요…"); return; } info = null; $("compose").disabled = true; $("title").textContent = "찾을 수 없어요"; status("이 링크의 롤링페이퍼가 없어요. 받은 링크를 다시 눌러 주세요."); return; }
    status(""); info = s.data(); if (!info.people.some(p => p.id === who)) who = info.people[0]?.id;
    ["invite", "poster", "manage", "compose"].forEach(i => { $(i).disabled = false; });
    const list = store.get("rooms", []).filter(r => r.id !== room); store.set("rooms", [{ id: room, title: info.title }, ...list].slice(0, 5));
    paint();
  }, fail));
  unsub.push(f.onSnapshot(f.collection(f.db, "rolls", room, "cards"), s => { cards = s.docs.map(d => ({ ...d.data(), id: d.id })).sort((a, b) => a.createdAt - b.createdAt); paint(); }, fail));
}
function fail(e) { $("title").textContent = info?.title || "열지 못했어요"; status(why(e)); }

const pics = new Map(); let busy = Promise.resolve();
const keyOf = c => JSON.stringify([c.text, c.from, c.font, c.paper, c.deco, c.ink, c.em, c.align, c.seed, nameOf(c.to)]);
const dress = c => ({ ...c, to: nameOf(c.to) });
const toBlob = (canvas, type = "image/png") => new Promise((ok, no) => canvas.toBlob(b => (b ? ok(b) : no(new Error("그림 만들기 실패"))), type, .92));
// 벽의 작은 그림은 한 번에 하나씩 그려 휴대폰이 버벅이지 않게 합니다.
function thumb(c, img) {
  const key = keyOf(c), old = pics.get(c.id); if (old?.key === key) { img.src = old.url; return; }
  busy = busy.then(async () => {
    if (!img.isConnected) return; let p = pics.get(c.id);
    if (p?.key !== key) { const cv = await renderCard(dress(c), .5); const url = URL.createObjectURL(await toBlob(cv, "image/jpeg")); cv.width = 0; p = { key, url }; pics.set(c.id, p); }
    img.src = p.url; img.style.minHeight = "";
  }).catch(() => {});
}
const list = () => cards.filter(c => c.to === who);
function paint() {
  if (!info) return;
  document.title = info.title; $("title").textContent = info.title;
  $("tabs").replaceChildren(...info.people.map(p => { const b = el("button", { textContent: `${p.name} ${cards.filter(c => c.to === p.id).length}`, onclick: () => { who = p.id; paint(); } }); b.setAttribute("aria-pressed", p.id === who); return b; }));
  $("tabs").hidden = info.people.length < 2;
  const cs = list();
  $("wall").replaceChildren(...cs.map((c, i) => { const img = el("img", { alt: `${c.from || "익명"}: ${c.text}` }); img.style.minHeight = "150px"; img.onload = () => { img.style.minHeight = ""; }; return el("button", { onclick: () => openView(i) }, img); }));
  cs.forEach((c, i) => thumb(c, $("wall").children[i].firstChild));
  $("empty").hidden = cs.length > 0; $("poster").disabled = !cs.length; $("compose").textContent = `${nameOf(who)}에게 쓰기`;
}

/* ── 쓰기 ── */
let d = null, editing = null, drawT, drawN = 0;
const blank = () => ({ text: "", from: store.get("from", ""), font: "brush", paper: "hanji", deco: "camellia", ink: 0, em: [], align: "center", seed: newSeed(), toName: "" });
const draftKey = () => "draft-" + (room ? room + "-" + who : "solo");
function startWrite(card) {
  editing = card?.id || null; d = card ? { ...blank(), ...card } : { ...blank(), ...store.get(draftKey(), {}) };
  $("wTo").textContent = room ? `${nameOf(who)}에게` : "카드 만들기"; $("wSave").textContent = !room ? "완성" : editing ? "저장" : "붙이기"; $("wSave").disabled = false;
  $("toBox").hidden = !!room; $("toName").value = d.toName || ""; $("text").value = d.text; $("from").value = d.from;
  options(); show("write"); draw(0); document.querySelector("#write .form").scrollTop = 0;
}
function changed(wait = 160) { if (!editing) store.set(draftKey(), d); draw(wait); }
const current = () => ({ ...d, to: room ? nameOf(who) : d.toName, text: d.text.trim() || $("text").placeholder });
function draw(wait) {
  clearTimeout(drawT); const n = ++drawN;
  drawT = setTimeout(async () => { const c = await renderCard(current(), .6); if (n === drawN) $("prev").replaceChildren(c); }, wait);
}
function chips(id, items, on, choose) { const s = $(id).scrollLeft; $(id).replaceChildren(...items.map(([key, ...kids]) => { const b = el("button", { type: "button", onclick: () => { choose(key); options(); changed(0); } }, ...kids); b.setAttribute("aria-pressed", on(key)); return b; })); $(id).scrollLeft = s; }
const dot = c => { const s = el("span", { className: "dot" }); s.style.background = c; return s; };
function options() {
  chips("fonts", FONTS.map(x => { const s = el("span", { textContent: "고마워요" }); s.style.fontFamily = `"${x.family}"`; return [x.id, s, el("small", { textContent: x.name })]; }), k => k === d.font, k => { d.font = k; });
  chips("papers", PAPERS.map(x => [x.id, dot(x.bg), x.name]), k => k === d.paper, k => { d.paper = k; });
  chips("inks", inksFor(d.paper).map(([c, n], i) => [i, dot(c), n]), k => k === d.ink, k => { d.ink = k; });
  chips("decos", DECOS.map(x => [x.id, x.name]), k => k === d.deco, k => { d.deco = k; });
  chips("aligns", [["center", "가운데"], ["left", "왼쪽"]], k => k === d.align, k => { d.align = k; });
  words();
}
function words() {
  const ws = wordsOf(d.text); d.em = d.em.filter(i => i < ws.length); $("count").textContent = `${d.text.length}/300`;
  if (ws.length) chips("words", ws.map((w, i) => [i, w]), i => d.em.includes(i), i => { d.em = d.em.includes(i) ? d.em.filter(x => x !== i) : [...d.em, i]; });
  else $("words").replaceChildren(el("small", { textContent: "글을 쓰면 단어가 나와요." }));
}
$("text").oninput = () => { d.text = $("text").value; words(); changed(); };
$("from").oninput = () => { d.from = $("from").value.trim(); store.set("from", d.from); changed(); };
$("toName").oninput = () => { d.toName = $("toName").value.trim(); changed(); };
$("again").onclick = () => { d.seed = newSeed(); changed(0); };
const LOOKS = [["brush", "hanji", "camellia", 0], ["bold", "red", "none", 1], ["pen", "pink", "heart", 0], ["round", "sky", "snow", 1], ["bold", "hanji", "pine", 0], ["brush", "night", "snow", 0], ["neat", "grid", "heart", 1], ["flower", "kraft", "pine", 0], ["old", "red", "snow", 0], ["rough", "hanji", "none", 2], ["pen", "sky", "camellia", 1], ["brush", "pink", "camellia", 0]];
$("shuffle").onclick = () => {
  const o = LOOKS.filter(l => l[0] !== d.font || l[1] !== d.paper), l = o[Math.floor(Math.random() * o.length)]; [d.font, d.paper, d.deco, d.ink] = l; d.seed = newSeed();
  // 강조를 직접 고르지 않았다면, 마음이 담긴 단어를 찾아 크게 씁니다
  const ws = wordsOf(d.text); if (!d.em.length && ws.length > 2) { const i = ws.findIndex(w => /고마|감사|사랑|최고|덕분|행복|응원|축하|수고|화이팅|파이팅|든든|새해/.test(w)); if (i >= 0) d.em = [i]; }
  options(); changed(0);
};
$("wClose").onclick = hide;
$("prev").onclick = () => viewCanvas(current(), "미리보기");
$("wSave").onclick = async () => {
  if (!d.text.trim()) { toast("하고 싶은 말을 적어 주세요."); $("text").focus(); return; }
  if (!room) return viewCanvas(current(), "완성된 카드");
  $("wSave").disabled = true;
  const { text, from, font, paper, deco, ink, em, align, seed } = d, now = Date.now(), id = editing || newId(16), ref = f.doc(f.db, "rolls", room, "cards", id);
  const body = { text: text.trim(), from, font, paper, deco, ink, em, align, seed, updatedAt: now };
  const ok = await write(editing ? f.updateDoc(ref, body) : f.setDoc(ref, { ...body, to: who, createdAt: now }));
  $("wSave").disabled = false; if (!ok) return;
  if (!editing) { mine[id] = 1; store.set("mine", mine); store.set(draftKey(), {}); }
  const added = !editing; await hide(); if (added) toast("카드를 붙였어요.");
};
$("compose").onclick = () => startWrite(null);

/* ── 크게 보기·저장 ── */
let at = 0, seq = [], blob = null, url = null, fname = "", viewN = 0;
async function put(make, caption, name, tall) {
  const n = ++viewN; blob = null; $("vCap").textContent = caption; fname = name; $("view").classList.toggle("tall", !!tall);
  $("vPic").replaceChildren(el("p", { textContent: "그리는 중…" })); $("vShare").disabled = $("vDown").disabled = true; show("view");
  try {
    const c = await make(), b = await toBlob(c, tall ? "image/jpeg" : "image/png"); c.width = 0; if (n !== viewN) return;
    blob = b; if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(b);
    $("vPic").replaceChildren(el("img", { src: url, alt: caption })); $("vShare").disabled = $("vDown").disabled = false;
    $("vShare").hidden = !canShare();
  } catch { if (n === viewN) $("vPic").replaceChildren(el("p", { textContent: "그림을 만들지 못했어요. 닫고 다시 해 주세요." })); }
}
const file = () => new File([blob], fname, { type: blob.type });
const canShare = () => { try { return !!navigator.canShare?.({ files: [file()] }); } catch { return false; } };
const clean = s => s.replace(/[\\/:*?"<>|\s]+/g, "_").slice(0, 40);
function buttons(c) { const many = seq.length > 1 && c; $("vPrev").style.visibility = $("vNext").style.visibility = many ? "" : "hidden"; $("vEdit").hidden = $("vDel").hidden = !(c && (mine[c.id] || owner[room])); $("vEdit").hidden ||= !mine[c?.id]; }
function viewCanvas(card, caption) { seq = []; buttons(null); put(() => renderCard(card, 1), caption, `카드_${clean(card.from || "익명")}.png`); }
function openView(i) { seq = list(); at = i; step(0); }
function step(n) { if (!seq.length) return; at = (at + n + seq.length) % seq.length; const c = seq[at]; buttons(c); put(() => renderCard(dress(c), 1), `${at + 1} / ${seq.length}`, `${clean(nameOf(c.to))}에게_${clean(c.from || "익명")}.png`); }
$("vPrev").onclick = () => step(-1); $("vNext").onclick = () => step(1); $("vClose").onclick = hide;
$("view").addEventListener("keydown", e => { if (e.key === "ArrowLeft") step(-1); if (e.key === "ArrowRight") step(1); });
let sx = null; $("vPic").addEventListener("touchstart", e => { sx = e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true });
$("vPic").addEventListener("touchend", e => { if (sx === null || !seq.length) return; const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 60) step(dx < 0 ? 1 : -1); sx = null; });
$("vShare").onclick = async () => { try { await navigator.share({ files: [file()] }); } catch (e) { if (e.name !== "AbortError") toast("공유하지 못했어요. 그림을 길게 눌러 저장해 주세요."); } };
$("vDown").onclick = () => { const a = el("a", { href: url, download: fname }); document.body.append(a); a.click(); a.remove(); };
$("vEdit").onclick = async () => { const c = seq[at]; await hide(); startWrite(c); };
$("vDel").onclick = () => show("ask");
$("askYes").onclick = async () => { const c = seq[at]; $("askYes").disabled = true; const ok = await write(f.deleteDoc(f.doc(f.db, "rolls", room, "cards", c.id))); $("askYes").disabled = false; await hide(); if (ok) { await hide(); toast("카드를 지웠어요."); } };
$("poster").onclick = () => { const cs = list().map(dress), n = nameOf(who); seq = []; buttons(null); put(() => renderPoster(`${n}에게`, info.title, cs.map(c => ({ ...c, to: "" }))), `${n}에게 온 카드 ${cs.length}장`, `${clean(n)}_롤링페이퍼.jpg`, true); };
if (/KAKAOTALK/i.test(navigator.userAgent)) { $("kakao").hidden = false; $("kakao").onclick = () => { location.href = "kakaotalk://web/openExternal?url=" + encodeURIComponent(location.href); }; }

/* ── 초대·이름 ── */
$("invite").onclick = () => { const q = qrcode(0, "M"); q.addData(linkOf(room)); q.make(); $("qr").innerHTML = q.createSvgTag({ cellSize: 6, margin: 24, scalable: true }); $("link").value = linkOf(room); $("sGo").hidden = !navigator.share; show("share"); };
$("sGo").onclick = async () => { try { await navigator.share({ title: info.title, text: `${info.title}에 한마디 남겨 주세요`, url: linkOf(room) }); } catch { /* 취소 */ } };
$("sCopy").onclick = async () => { try { await navigator.clipboard.writeText(linkOf(room)); toast("링크를 복사했어요."); } catch { $("link").select(); toast("링크를 길게 눌러 복사해 주세요."); } };
const nameRow = (p = { id: "", name: "" }) => { const i = el("input", { type: "text", maxLength: 12, value: p.name }); i.dataset.id = p.id; i.setAttribute("aria-label", "받는 사람 이름"); return el("div", { className: "row" }, i); };
$("manage").onclick = () => { $("eTitle").value = info.title; $("names").replaceChildren(...info.people.map(nameRow)); show("edit"); };
$("addName").onclick = () => { const r = nameRow(); $("names").append(r); r.firstChild.focus(); };
$("editForm").onsubmit = async e => {
  e.preventDefault(); const people = [];
  for (const i of $("names").querySelectorAll("input")) {
    const name = i.value.trim(), id = i.dataset.id;
    if (name) people.push({ id: id || newId(6), name });
    else if (id && cards.some(c => c.to === id)) { toast(`${nameOf(id)}님은 받은 카드가 있어서 뺄 수 없어요.`); return; }
  }
  if (!people.length) { toast("받는 사람을 한 명 이상 적어 주세요."); return; }
  if (await write(f.updateDoc(f.doc(f.db, "rolls", room), { title: $("eTitle").value.trim() || info.title, people }))) await hide();
};

history.replaceState({ depth: 0 }, "");
if (room) startRoom(); else startHome();
