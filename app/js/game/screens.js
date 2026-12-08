"use strict";
/* ================= profiles ================= */
let draft = null;
function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }
function openProfiles(quiet) {
  show("profiles");
  const box = $("profList"); box.textContent = "";
  for (const p of DATA.profiles) {
    const b = el("button", "who-card");
    b.append(el("span", "av", p.av), el("span", "nm", p.name), el("span", "st", "⭐ " + Object.keys(p.done || {}).length + "/" + TOTAL));
    b.onclick = () => { curId = p.id; saveLocal(); sfx.tap(); if (!checkLock()) openWorld(); };
    box.append(b);
  }
  const addB = el("button", "who-card add");
  addB.append(el("span", "av", "➕"), el("span", "nm", two("Thêm bé", "Add a child"))); addB.onclick = tryAdd; box.append(addB);
  if (!quiet) say(T.who);
}
/* a child cannot make profiles alone: from the second profile on, a grown-up answers the gate first */
const MAX_PROFILES = 8;
function tryAdd() {
  sfx.tap();
  if (DATA.profiles.length >= MAX_PROFILES) { sfx.no(); return say({ vi: "Nhà mình đã có đủ " + MAX_PROFILES + " hồ sơ rồi. Bố mẹ có thể xóa bớt trong góc phụ huynh nhé.", en: "There are already " + MAX_PROFILES + " profiles. A grown-up can remove one in the parent corner." }); }
  if (!DATA.profiles.length) return openAdd();
  say({ vi: "Nhờ bố mẹ giúp tạo hồ sơ mới nhé!", en: "Ask a grown-up to help make a new profile!" });
  askParent(openAdd);
}
function openAdd() {
  draft = { av: AVATARS[DATA.profiles.length % AVATARS.length] };
  $("addTitle").textContent = two("Hồ sơ của bé", "Child's profile");
  $("nameLabel").textContent = two("Tên của bé", "Child's name");
  $("saveProfile").textContent = two("Lưu hồ sơ", "Save profile");
  $("cancelProfile").textContent = two("Hủy", "Cancel");
  $("nameInput").value = ""; $("nameErr").textContent = "";
  const box = $("avPick"); box.textContent = "";
  for (const a of AVATARS) {
    const b = el("button", "av-opt" + (a === draft.av ? " sel" : ""), a); b.type = "button"; b.setAttribute("aria-label", "avatar " + a);
    b.onclick = () => { draft.av = a; for (const x of box.children) x.classList.toggle("sel", x === b); };
    box.append(b);
  }
  $("addProfile").classList.add("on"); $("nameInput").focus();
}
$("addForm").addEventListener("submit", e => {
  e.preventDefault();
  const name = $("nameInput").value.trim().slice(0, 20);
  if (!name) { $("nameErr").textContent = two("Hãy nhập tên của bé.", "Please type the child's name."); return; }
  const p = { id: "p" + Date.now().toString(36) + Math.floor(Math.random() * 1e4), name, av: draft.av, done: {}, bot: 0, wins: 0, games: 0, created: Date.now() };
  DATA.profiles.push(p); curId = p.id; save();
  $("addProfile").classList.remove("on"); openWorld();
});
$("cancelProfile").onclick = () => $("addProfile").classList.remove("on");

/* ================= world, land, arena ================= */
const PORTRAIT = {};
const landDone = (p, li) => LANDS[li].levels.filter((_, i) => p.done[li + "-" + i]).length;
const landFull = (p, li) => landDone(p, li) >= LANDS[li].levels.length;
const landOpen = (p, li) => li === 0 || !!LANDS[li].free || S().unlock || landFull(p, li - 1);
function botOpen(p, i) {
  if (S().unlock) return true;
  const b = BOTS[i];
  if (b.kind === "pawns" ? !landFull(p, 0) : ![0, 1, 2, 3, 4].every(l => landFull(p, l))) return false;
  return i === 0 || !!p.done["a-" + (i - 1)];
}
function card(css, icon, img, name, stars, open, done) {
  const b = el("button", "land-card" + (done ? " done" : "")); b.disabled = !open; b.style.setProperty("--c", css);
  if (open && img) { const im = el("img", "pic"); im.src = img; im.alt = ""; b.append(im); } else b.append(el("span", "ic", open ? icon : "🔒"));
  b.append(el("span", "nm", name), el("span", "st", stars));
  return b;
}
function openWorld(quiet) {
  const p = me(); if (!p) return openProfiles();
  if (checkLock()) return;
  show("world");
  $("whoBtn").textContent = p.av + " " + p.name;
  const box = $("lands"); box.textContent = "";
  LANDS.forEach((L, li) => {
    const n = landDone(p, li), b = card(L.css, L.icon, PORTRAIT[L.piece], tx(L.name), "⭐ " + n + "/" + L.levels.length, landOpen(p, li), n >= L.levels.length);
    b.onclick = () => { sfx.tap(); openLand(li); }; box.append(b);
  });
  const an = BOTS.filter((_, i) => p.done["a-" + i]).length;
  const ab = card(ARENA.css, "🏆", null, tx(T.arena), "⭐ " + an + "/" + BOTS.length, botOpen(p, 0), an >= BOTS.length);
  ab.onclick = () => { sfx.tap(); openArena(); }; box.append(ab);
  const cw = Object.keys(p.cpu || {}).filter(k => p.cpu[k].w).length;
  const cb = card(CPU.LOOK.css, "🤖", null, two("Đấu Với Máy", "Play the Computer"), cw ? "🏆 " + cw : "8 " + two("cấp", "levels"), true, false);
  cb.onclick = () => { sfx.tap(); CPU.open(); }; box.append(cb);
  const tn = Object.keys(p.done).filter(k => k[0] === "t").length;
  const tb = card(Tactics.LOOK.css, "🎯", null, two("Trường Chiến Thuật", "Tactics School"), "⭐ " + tn + "/" + Tactics.total(), true, tn >= Tactics.total());
  tb.onclick = () => { sfx.tap(); Tactics.openHome(); }; box.append(tb);
  const db2 = card(DUO.css, "🤝", null, tx(TD.title), freshRoom() && MATCH.host !== DEV ? "📡" : "👫", true, false);
  db2.classList.add("wide"); db2.onclick = () => { sfx.tap(); openDuo(); }; box.append(db2);
  Stickers.wallet(); Replay.button();
  const c = coachPick(p), done = dayLog(p).done, st = streak(p);
  $("coachBtn").textContent = "▶ " + c.label;
  $("coachBtn").onclick = () => { sfx.tap(); if (c.ease) lvLog(p, c.ease).eased = true; startLevel(c.li, c.i, true); };
  $("goal").textContent = "⭐".repeat(Math.min(3, done)) + "☆".repeat(Math.max(0, 3 - done)) + (st > 1 ? "  🔥 " + st : "");
  if (!quiet) { const h = T.hello(p.name), m = done >= 3 ? TD.goalDone : c.msg; say({ vi: "Chào " + p.name + "! " + m.vi, en: "Hello " + p.name + "! " + m.en }); }
}
let curLand = 0;
function openLand(li) {
  const p = me(); if (!p) return openProfiles();
  if (li === "a") return openArena();
  if (li === "d") return openDuo();
  if (li === "c") return CPU.open();
  if (li === "T") return Tactics.openHome();
  if (Tactics.isT(li)) return Tactics.openTheme(Number(li.slice(1)));
  curLand = li; show("land");
  const L = LANDS[li];
  $("landTitle").textContent = tx(L.name); $("land").style.setProperty("--c", L.css);
  const box = $("houses"); box.textContent = "";
  L.levels.forEach((lv, i) => {
    const done = !!p.done[li + "-" + i], open = i === 0 || S().unlock || !!p.done[li + "-" + (i - 1)];
    const b = el("button", "house" + (done ? " done" : ""), open ? ({ find: "🔤", color: "🎈", count: "🔢", dir: "🧭" }[lv.goal] || String(i + 1)) : "🔒"); b.disabled = !open;
    b.setAttribute("aria-label", two("Màn ", "Level ") + (i + 1));
    if (done) b.append(el("span", "badge", "⭐"));
    b.onclick = () => startLevel(li, i, true);
    box.append(b);
  });
  say(T.pick);
}
function openArena() {
  const p = me(); if (!p) return openProfiles();
  curLand = "a"; show("arena");
  const box = $("bots"); box.textContent = "";
  BOTS.forEach((b, i) => {
    const open = botOpen(p, i), c = el("button", "bot-card" + (p.done["a-" + i] ? " done" : "")); c.disabled = !open;
    c.append(el("span", "av", open ? b.av : "🔒"), el("span", "nm", tx(b.name)), el("span", "st", b.kind === "pawns" ? "♟︎♟︎" : b.kind === "mini" ? "5×5" : "8×8"));
    if (p.done["a-" + i]) c.append(el("span", "badge", "⭐"));
    c.onclick = () => startLevel("a", i, true);
    box.append(c);
  });
  say(T.arenaPick);
}

