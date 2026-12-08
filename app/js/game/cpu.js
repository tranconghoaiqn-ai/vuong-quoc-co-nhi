"use strict";
/* ================= Đấu Với Máy: play the computer at 8 levels, on the small 5×5 board or the real 8×8 board ================= */
const CPU = (() => {
  const LOOK = { css: "#3b82e0", tile: 0x9cc2f5 };
  const BOARDS = {
    mini: { g: ["..k.r", ".ppp.", ".....", ".PPP.", "R.KQ."], o: { promo: true } },
    full: { g: ["rnbqkbnr", "pppppppp", "........", "........", "........", "........", "PPPPPPPP", "RNBQKBNR"], o: { double: true, promo: true, full: true } }
  };
  const B = (av, vi, en, tip) => ({ av, name: { vi, en }, tip });
  /* tip: what a parent sees about the level */
  const LEVELS = [
    B("🐣", "Gà Con", "Chick", "Đi gần như ngẫu nhiên, hay để mất quân"),
    B("🐢", "Rùa Con", "Turtle", "Biết ăn quân khi thấy, vẫn hay sơ hở"),
    B("🐰", "Thỏ Con", "Bunny", "Nhìn trước 2 nước, đôi khi đi bừa"),
    B("🐱", "Mèo Con", "Kitten", "Nhìn trước 2 nước, ít sơ hở hơn"),
    B("🦊", "Cáo Nhỏ", "Little Fox", "Nhìn trước 3 nước, biết đòn đơn giản"),
    B("🐼", "Gấu Trúc", "Panda", "Nhìn trước 4 nước, chơi chắc"),
    B("🦉", "Cú Mèo", "Owl", "Suy nghĩ tới 1,5 giây mỗi nước"),
    B("🐉", "Rồng Lửa", "Fire Dragon", "Mạnh nhất: suy nghĩ tới 3 giây mỗi nước")
  ];
  const board = () => (S().cpuBoard === "mini" ? "mini" : "full");
  const statKey = (b, i) => b + "-" + i;
  function rec(p, i) { p.cpu = p.cpu || {}; return (p.cpu[statKey(board(), i)] = p.cpu[statKey(board(), i)] || { w: 0, l: 0, d: 0 }); }
  function level(i) {
    const b = BOARDS[board()];
    return { g: b.g, o: b.o, goal: "mate", bot: true, awake: true, battle: true, cpu: true, board: board() };
  }
  /* the next level to try: one above the best level won on this board */
  function suggest(p) {
    let best = -1; const c = p.cpu || {};
    LEVELS.forEach((_, i) => { if ((c[statKey(board(), i)] || {}).w) best = i; });
    return Math.min(LEVELS.length - 1, best + 1);
  }
  function open() {
    const p = me(); if (!p) return openProfiles();
    curLand = "c"; show("cpu");
    $("cpuTitle").textContent = two("Đấu Với Máy", "Play the Computer");
    for (const b of document.querySelectorAll("#cpuBoard [data-board]")) b.classList.toggle("sel", b.dataset.board === board());
    $("cpuMiniT").textContent = two("Bàn nhỏ 5×5", "Small 5×5");
    $("cpuFullT").textContent = two("Bàn thật 8×8", "Real 8×8");
    const box = $("cpuBots"); box.textContent = "";
    const sug = suggest(p);
    LEVELS.forEach((b, i) => {
      const r = (p.cpu || {})[statKey(board(), i)] || {};
      const c = el("button", "bot-card" + (r.w ? " done" : "") + (i === sug ? " next" : ""));
      c.append(el("span", "av", b.av), el("span", "nm", tx(b.name)), el("span", "st", two("Cấp ", "Level ") + (i + 1) + (r.w || r.l || r.d ? " · 🏆" + (r.w || 0) + "/" + ((r.w || 0) + (r.l || 0) + (r.d || 0)) : "")));
      c.title = b.tip;
      if (r.w) c.append(el("span", "badge", "⭐"));
      c.onclick = () => { sfx.tap(); startLevel("c", i, true); };
      box.append(c);
    });
    say({ vi: "Chọn một bạn máy để đấu nhé! Bạn " + LEVELS[sug].name.vi + " hợp với bạn đấy.", en: "Pick a computer friend to play! " + LEVELS[sug].name.en + " is a good match for you." });
  }

  /* thinking happens in a worker; without one (old browser) it runs here at the same strength */
  let worker = null, seq = 0;
  const waiting = new Map();
  function getWorker() {
    if (worker !== null) return worker;
    try {
      worker = new Worker("js/core/engine-worker.js");
      worker.onmessage = e => { const f = waiting.get(e.data.id); if (f) { waiting.delete(e.data.id); f(e.data); } };
      worker.onerror = () => { worker = false; for (const [, f] of waiting) f(null); waiting.clear(); };
    } catch (e) { worker = false; }
    return worker;
  }
  function think(state, side, i) {
    const opts = Engine.LEVELS[i];
    const w = getWorker();
    if (!w) return Promise.resolve(Engine.pick(state, side, opts));
    return new Promise(res => {
      const id = ++seq;
      waiting.set(id, d => res(d && d.move ? d : Engine.pick(state, side, opts)));
      w.postMessage({ id, state, side, opts });
    });
  }
  async function move(token) {
    const t0 = Date.now(), r = await think(token.s, "b", token.i);
    if (G !== token || G.over) return;
    await wait(Math.max(0, 700 - (Date.now() - t0)));
    if (G !== token || G.over || !r.move) return;
    /* the move object from the worker is a copy: use the game's own one */
    const m = Chess.legal(G.s, "b").find(x => x.from === r.move.from && x.to === r.move.to) || r.move;
    doMove(m);
  }
  /* take back our last move and the computer's answer */
  function undo() {
    if (!G || !G.lv.cpu || G.busy || G.over || !G.hist || G.hist.length < 2) { sfx.no(); return; }
    G.hist.splice(-2);
    let s = Chess.parse(G.lv.g, G.lv.o);
    for (const m of G.hist) s = Chess.apply(s, m);
    G.s = s; G.n = Math.max(0, G.n - 2); G.sel = -1; G.selMoves = []; G.hint = 0; G.undos = (G.undos || 0) + 1;
    V.build(s, G.stars, G.lv, LOOK.tile);
    sfx.tap(); say({ vi: "Mình đi lại nhé! Lần này nghĩ kỹ hơn nào.", en: "Let's take that back! Think carefully this time." });
    armIdle();
  }
  function enter(i) {
    const b = LEVELS[i];
    $("foe").style.display = ""; $("foeAv").textContent = b.av; $("foeMood").textContent = "😄"; $("foeName").textContent = tx(b.name) + " · " + two("Cấp ", "Level ") + (i + 1);
    $("undoBtn").hidden = false;
    say({ vi: "Mình là " + b.name.vi + ", máy cấp " + (i + 1) + ". Bạn đi trước nhé!", en: "I am " + b.name.en + ", computer level " + (i + 1) + ". You go first!" });
  }
  function result(p, i, res) { const r = rec(p, i); r[res]++; }
  function pick(b) { S().cpuBoard = b; save(); sfx.tap(); open(); }
  return { LOOK, LEVELS, level, open, move, undo, enter, result, pick, suggest, count: () => LEVELS.length };
})();
