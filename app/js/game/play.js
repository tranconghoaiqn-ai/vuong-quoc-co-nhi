"use strict";
/* ================= game ================= */
let G = null, idleT = 0, lastScold = 0, failedKey = null;
const levelOf = (li, i) => (li === "a" ? BOTS[i].lv : li === "c" ? CPU.level(i) : Tactics.isT(li) ? Tactics.level(li, i) : LANDS[li].levels[i]);
const countOf = li => (li === "a" ? BOTS.length : li === "d" ? 1 : li === "c" ? CPU.count() : Tactics.isT(li) ? Tactics.count(li) : LANDS[li].levels.length);
const look = li => (li === "a" ? ARENA : li === "d" ? DUO : li === "c" ? CPU.LOOK : Tactics.isT(li) ? Tactics.themeOf(li) : LANDS[li]);
const parCache = {};
function parOf(key, lv) {
  if (key in parCache) return parCache[key];
  let nodes = 0, res = 0;
  const s0 = Chess.parse(lv.g, lv.o || {}), q = [[s0, new Set(s0.stars), 0]], seen = new Set();
  while (q.length && !res && nodes < 6000) {
    const [s, st, d] = q.shift(), k = s.sq.map(p => (p ? p.s + p.t : ".")).join("") + [...st].join(",");
    if (seen.has(k) || d > 8) continue; seen.add(k);
    for (const m of Chess.legal(s, "w")) {
      nodes++; const a = Chess.apply(s, m), st2 = new Set(st); st2.delete(m.to); if (m.jump !== undefined) st2.delete(m.jump);
      const won = (lv.goal === "stars" && !st2.size) || (lv.goal === "capture" && !a.sq.some(p => p && p.s === "b")) || (lv.goal === "promote" && a.sq[m.to].t !== s.sq[m.from].t) || (lv.goal === "check" && Chess.inCheck(a, "b"));
      if (won) { res = d + 1; break; } q.push([a, st2, d + 1]);
    }
  }
  return (parCache[key] = res);
}
function startLevel(li, i, fresh, skipDemo) {
  if (!V.ok) { $("no3d").classList.add("on"); return; }
  if (checkLock()) return;
  const p = me(), L = typeof li === "number" ? LANDS[li] : null;
  if (fresh && p) { stat(p).started++; failedKey = null; lvLog(p, li + "-" + i).tries++; }
  if (L && L.demo && i === 0 && fresh && !skipDemo && p && !p.done[li + "-0"]) return playDemo(li);
  const lv = levelOf(li, i), s = Chess.parse(lv.g, lv.o || {});
  G = { li, i, lv, s, stars: new Set(s.stars), sel: -1, selMoves: [], busy: false, over: false, n: 0, hint: 0, key: li + "-" + i };
  show("game"); Table.enter(false);
  $("game").style.setProperty("--c", look(li).css);
  Bridge.emit("level-start", { key: G.key, land: li, level: i });
  const foe = $("foe");
  $("undoBtn").hidden = true;
  if (li === "c") { V.build(s, G.stars, lv, look(li).tile); CPU.enter(i); return armIdle(); }
  if (lv.goal === "tactic") { V.build(s, G.stars, lv, look(li).tile); Tactics.enter(); return armIdle(); }
  if (li === "a") { foe.style.display = ""; $("foeAv").textContent = BOTS[i].av; $("foeMood").textContent = "😄"; $("foeName").textContent = tx(BOTS[i].name); } else foe.style.display = "none";
  V.build(s, G.stars, lv, look(li).tile);
  if (Garden.is(lv)) return Garden.start();
  if (lv.goal === "find") { G.left = lv.rounds; G.pool = []; s.sq.forEach((q, k) => { if (q) G.pool.push(q.t); }); s.stars.forEach(() => G.pool.push("*")); s.rocks.forEach(() => G.pool.push("#")); say(lv.t); const tk = G; setTimeout(() => { if (G === tk) nextFind(); }, 4200); return; }
  say(li === "a" ? T.botHi(BOTS[i].name) : lv.t); armIdle();
}
function playDemo(li) {
  const d = LANDS[li].demo, s = Chess.parse(d.g, {});
  G = { li, i: 0, lv: { g: d.g, goal: "demo" }, s, stars: new Set(), sel: -1, selMoves: [], busy: true, over: false, demo: true, key: "demo" };
  show("game"); Table.enter(false); $("foe").style.display = "none"; $("game").style.setProperty("--c", LANDS[li].css);
  V.build(s, G.stars, { awake: true }, LANDS[li].tile);
  say(d.t);
  const tk = G, t = s.sq.findIndex(q => q && q.t === LANDS[li].piece), type = LANDS[li].piece;
  const dur = 600 + (S().lang === "both" ? d.t.vi.length + d.t.en.length : d.t[S().lang].length) * 75;
  (async () => {
    let at = t; await wait(1400);
    for (let round = 0; round < 2; round++) for (const [r, c] of d.path) {
      if (G !== tk) return;
      /* the second round starts again from the first square: a jump back could look like a wrong move */
      if (round === 1 && at !== t && r === d.path[0][0] && c === d.path[0][1]) { V.build(s, G.stars, { awake: true }, LANDS[li].tile); at = t; await wait(700); if (G !== tk) return; }
      const to = r * s.cols + c; sfx.move(); await V.move(at, to, type === "N"); at = to; await wait(650);
    }
    await wait(Math.max(0, dur - 1400 - d.path.length * 2 * 1050));
    if (G === tk) startLevel(li, 0, false, true);
  })();
}
const wait = ms => new Promise(r => setTimeout(r, ms));
const small = () => G.s.rows * G.s.cols <= 36;

/* naming game */
function nextFind() {
  const opts = [...new Set(G.pool)].filter(k => k !== G.want);
  G.want = rand(opts); const n = PN[G.want], isP = "PRBNQK".includes(G.want);
  const viName = isP ? "bạn " + n.vi : n.vi, Cap = viName.charAt(0).toUpperCase() + viName.slice(1);
  say({ vi: Cap + " ở đâu nhỉ? Chạm vào " + viName + " nào!", en: "Where is the " + n.en + "? Tap the " + n.en + "!",
    mix: [["vi", Cap + " tiếng Anh là"], ["en", n.en + "."], ["vi", "Chạm vào"], ["en", n.en], ["vi", "nào!"]] });
  G.busy = false;
}
function whatAt(idx) { const q = G.s.sq[idx]; return q ? q.t : G.stars.has(idx) ? "*" : G.s.rocks.has(idx) ? "#" : null; }
function tapFind(idx) {
  const k = whatAt(idx); if (!k || !G.want) return;
  const p = me();
  if (k === G.want) {
    G.busy = true; sfx.star(); V.burst(idx, 0xffe27a); if (G.s.sq[idx]) V.nudge(idx);
    if (p) stat(p).moves++;
    G.left--; const n = PN[k];
    if (G.left <= 0) return win({});
    const r = rand(T.right); say({ vi: r.vi + " Đây là " + n.vi + ".", en: r.en + " This is the " + n.en + ".", mix: [["vi", r.vi + " Đây là " + n.vi + ","], ["en", n.en + "."]] });
    const tk = G; setTimeout(() => { if (G === tk && !G.over) nextFind(); }, 3200);
  } else {
    if (p) stat(p).wrong++;
    sfx.no(); if (G.s.sq[idx]) V.shake(idx);
    const n = PN[k], w = PN[G.want];
    say({ vi: "Đây là " + n.vi + ". Mình tìm " + w.vi + " nhé!", en: "This is the " + n.en + ". Let's find the " + w.en + "!", mix: [["vi", "Đây là " + n.vi + ","], ["en", n.en + "."], ["vi", "Mình tìm"], ["en", w.en], ["vi", "nhé!"]] });
  }
}

/* hints: three steps */
function objective(s, m, after) {
  const g = G.lv.goal;
  if (g === "stars") return G.stars.has(m.to) || (m.jump !== undefined && G.stars.has(m.jump));
  if (g === "capture") return m.cap !== undefined;
  if (g === "promote") return after.sq[m.to].t === "Q" && s.sq[m.from].t === "P";
  if (g === "check") return Chess.inCheck(after, "b");
  return false;
}
function hintMove() {
  const moves = Chess.legal(G.s, "w"); if (!moves.length) return null;
  if (G.lv.goal === "tactic") return Tactics.hint();
  if (G.lv.cpu) return Engine.pick(G.s, "w", { depth: small() ? 4 : 3, ms: 400 }).move;
  if (G.lv.bot) return Chess.best(G.s, "w", G.lv.goal === "mate" && small() ? 3 : 2).move;
  let budget = 15000;
  function reach(s, depth) {
    if (depth === 0 || budget <= 0) return 99;
    let best = 99;
    for (const m of Chess.legal(s, "w")) {
      budget--; const a = Chess.apply(s, m);
      if (objective(s, m, a)) return 1;
      const d = 1 + reach(a, depth - 1); if (d < best) best = d;
    }
    return best;
  }
  for (let depth = 1; depth <= 4; depth++) {
    let pick = null, bs = 99;
    for (const m of moves) { const a = Chess.apply(G.s, m), d = objective(G.s, m, a) ? 1 : 1 + reach(a, depth - 1); if (d < bs) { bs = d; pick = m; } }
    if (bs <= depth) return pick;
  }
  return moves[0];
}
function why(m) {
  const s = G.s, a = Chess.apply(s, m), me1 = PN[s.sq[m.from].t];
  let vi, en;
  if (Chess.kingAt(a, "b") >= 0 && !Chess.legal(a, "b").length && Chess.inCheck(a, "b")) { vi = "để chiếu hết Vua tím"; en = "to checkmate the purple King"; }
  else if (m.cap !== undefined) { const q = PN[s.sq[m.cap].t]; vi = "để bắt bạn " + q.vi + " tím"; en = "to capture the purple " + q.en; }
  else if (G.stars.has(m.to) || (m.jump !== undefined && G.stars.has(m.jump))) { vi = "để lấy ngôi sao"; en = "to get the star"; }
  else if (a.sq[m.to].t !== s.sq[m.from].t) { vi = "để về đích và biến thành Hoàng Hậu"; en = "to reach the end and become a Queen"; }
  else if (Chess.inCheck(a, "b")) { vi = "để chiếu Vua tím"; en = "to check the purple King"; }
  else if (Chess.inCheck(s, "w")) { vi = "để cứu Vua của mình"; en = "to save our King"; }
  else if (G.lv.bot && Chess.attacked(s, m.from, "b") && !Chess.attacked(a, m.to, "b")) { vi = "để chạy khỏi nguy hiểm"; en = "to get away from danger"; }
  else { vi = "theo mũi tên hồng, đó là một nước đi tốt"; en = "along the pink arrow, that is a good move"; }
  return { vi: "Đi bạn " + me1.vi + " này " + vi + " nhé!", en: "Move this " + me1.en + " " + en + "!" };
}
function hintStep() {
  if (G && G.pvp) return pvpHint();
  if (!G || G.busy || G.over || VOCAB.WORD_GOALS.includes(G.lv.goal) || G.demo) return;
  const h = hintMove(); if (!h) return;
  const p = me(); if (p) { stat(p).hints++; dayLog(p).hints++; lvLog(p, G.key).hints++; }
  G.hint = Math.min(3, G.hint + 1);
  if (G.hint === 1) {
    const from = [...new Set(Chess.legal(G.s, "w").map(m => m.from))];
    V.hint({ glow: from }); say(T.hint1);
  } else if (G.hint === 2) { V.hint({ ring: h.from }); say(T.hint2(PN[G.s.sq[h.from].t])); }
  else {
    select(h.from, Chess.legal(G.s, "w").filter(m => m.from === h.from), true);
    V.marks(G.selMoves.map(m => ({ idx: m.to, kind: m.to === h.to ? "best" : markKind(m) })));
    V.hint({ arrow: [h.from, h.to] }); say(G.lv.goal === "tactic" ? Tactics.why() : why(h));
  }
}
const markKind = m => (m.cap !== undefined && !m.ep ? "cap" : "move");
function select(idx, ms, quiet) {
  G.sel = idx; G.selMoves = ms; V.select(idx); V.hint(null);
  const list = ms.map(m => ({ idx: m.to, kind: markKind(m) }));
  const side = G.s.sq[idx].s, foe = side === "w" ? "b" : "w";
  if (G.s.sq[idx].t === "K") for (const m of Chess.pseudo(G.s, idx, false)) if (!ms.some(x => x.to === m.to)) list.push({ idx: m.to, kind: "danger" });
  if ((G.lv.bot || G.pvp) && G.s.sq[idx].t !== "K") for (const m of ms) if (Chess.attacked(Chess.apply(G.s, m), m.to, foe)) list.push({ idx: m.to, kind: "risk" });
  V.marks(list);
  if (!quiet) sayWord(G.s.sq[idx].t);
}
function scold(idx, msg) {
  const p = me(); if (p) { stat(p).wrong++; dayLog(p).wrong++; }
  sfx.no(); if (idx >= 0) V.shake(idx);
  if (Date.now() - lastScold > 4500) { lastScold = Date.now(); say(msg); }
}
function armIdle() {
  clearTimeout(idleT);
  idleT = setTimeout(() => { if (G && !G.over && !G.busy && !G.pvp && on("game")) { hintStep(); armIdle(); } }, 15000);
}
function tap(idx) {
  if (!G || G.over) return;
  if (G.demo) { const li = G.li; hush(); return startLevel(li, 0, false, true); }
  if (G.pvp) return tapPvp(idx);
  if (G.busy) return;
  if (Garden.is(G.lv)) return Garden.tap(idx);
  if (G.lv.goal === "find") return tapFind(idx);
  armIdle();
  const p = G.s.sq[idx];
  if (p && p.s === "w") {
    const ms = Chess.legal(G.s, "w").filter(m => m.from === idx);
    if (ms.length) { select(idx, ms); sfx.tap(); } else scold(idx, T.blocked);
    return;
  }
  if (G.sel >= 0) {
    const m = G.selMoves.find(m => m.to === idx);
    if (m) return doMove(m);
    return scold(G.sel, T.cantGo);
  }
  const h = hintMove(); if (h) V.nudge(h.from);
  scold(-1, T.tapPiece);
}
V.onTap = tap;

async function doMove(m, remote) {
  G.busy = true; V.marks([]); V.hint(null); V.select(-1); G.sel = -1; G.selMoves = [];
  const before = G.s.sq[m.from], was = before.t, side = before.s, token = G;
  const ev = { cap: m.cap !== undefined, star: false, promo: false };
  G.lastMove = m; if (side === "w") G.before = G.s;
  if (ev.cap) { if (G.pvp) G.pvp.caps[side].push(G.s.sq[m.cap].t); V.remove(m.cap); }
  if (G.lv.bot || G.pvp) (G.hist = G.hist || []).push(m);
  G.s = Chess.apply(G.s, m); G.n++;
  if (G.pvp && G.pvp.mode === "net" && !remote) sendMove(m);
  if (side === "w") { G.hint = 0; const p = me(); if (p) { stat(p).moves++; dayLog(p).moves++; } }
  if (ev.cap) sfx.cap(); else sfx.move();
  if (m.castle) V.move(m.castle.rf, m.castle.rt, false);
  await V.move(m.from, m.to, was === "N");
  if (G !== token || G.over) return;
  if (G.s.sq[m.to].t !== was) { ev.promo = true; V.promote(m.to, side); sfx.star(); }
  if (side === "w") for (const i of [m.to, m.jump]) if (i !== undefined && G.stars.delete(i)) { ev.star = true; V.takeStar(i); sfx.star(); }
  afterMove(side, ev);
}
function mood(m) { if (G && G.li === "a") $("foeMood").textContent = m; }
function afterMove(side, ev) {
  if (G.pvp) return pvpAfter(side, ev);
  if (G.lv.goal === "tactic") return Tactics.after(side, ev, G.lastMove);
  const lv = G.lv, s = G.s;
  if (side === "w") {
    const foes = s.sq.some(p => p && p.s === "b"), bk = Chess.kingAt(s, "b") >= 0;
    const em = lv.bot ? Chess.legal(s, "b") : null;
    const won = (lv.goal === "stars" && G.stars.size === 0) || (lv.goal === "capture" && !foes) || (lv.goal === "promote" && (ev.promo || (lv.arena && !foes))) ||
      (lv.goal === "check" && Chess.inCheck(s, "b")) || (lv.goal === "mate" && bk && !em.length && Chess.inCheck(s, "b"));
    if (won) return win(ev);
    if (lv.bot) {
      if (!em.length) { if (bk) return fail(T.draw); return checkPlayer(ev); }
      if (ev.promo) say(T.promo); else if (bk && Chess.inCheck(s, "b")) { say(T.gaveCheck); mood("😮"); }
      else if (ev.cap) { if (lv.arena) { say(rand(T.botWow)); mood("😮"); } else say(rand(T.captured)); }
      else mood("🤔");
      return setTimeout(botMove, 850, G);
    }
    if (ev.promo) say(T.promo); else if (ev.cap) say(rand(T.captured)); else if (ev.star) say(rand(T.praise));
    return checkPlayer(ev);
  }
  if (ev.promo && lv.race) return fail(T.raceLost, true);
  mood(ev.cap ? "😋" : "😄");
  checkPlayer(ev, true);
}
function checkPlayer(ev, afterBot) {
  const s = G.s, pm = Chess.legal(s, "w"), wk = Chess.kingAt(s, "w") >= 0;
  if (!pm.length) {
    if (wk && Chess.inCheck(s, "w")) return fail(T.mated, true);
    if (G.lv.bot && wk) return fail(T.draw);
    return fail(G.lv.bot ? T.raceLost : T.stuck, G.lv.bot);
  }
  const bareKings = Chess.kingAt(s, "w") >= 0 && Chess.kingAt(s, "b") >= 0 && s.sq.every(p => !p || p.t === "K");
  if (G.lv.bot && (bareKings || G.n > 300 || (G.lv.cpu && repeated()))) return fail(T.draw);
  if (afterBot && wk && Chess.inCheck(s, "w")) say(T.check);
  G.busy = false; armIdle();
}
/* the same position for the third time with the same side to move: a draw (only the computer games check this) */
function repeated() {
  const k = G.s.sq.map(q => (q ? q.s + q.t : ".")).join("");
  G.seen = G.seen || {}; G.seen[k] = (G.seen[k] || 0) + 1;
  return G.seen[k] >= 3;
}
function botMove(token) {
  if (G !== token || G.over || !on("game")) return;
  const p = me(), lv = G.lv, moves = Chess.legal(G.s, "b");
  if (!moves.length) { G.busy = false; return; }
  if (lv.cpu) { mood("🤔"); return CPU.move(token); }
  let mv;
  const easy = p && (p.lossRow || 0) >= 2 ? .25 : 0;   /* two losses in a row: the bot makes mistakes on purpose */
  if (lv.arena) {
    const b = BOTS[G.i];
    mv = Math.random() < Math.min(1, b.blunder + easy) ? rand(moves) : Chess.best(G.s, "b", small() ? b.depth + 1 : b.depth).move;
  } else if (lv.battle) {
    const L = Math.max(0, Math.min(5, Math.floor(p ? p.bot || 0 : 0)));
    const depth = (small() ? [1, 1, 2, 2, 3, 3] : [1, 1, 1, 2, 2, 2])[L];
    mv = Math.random() < Math.min(1, [.8, .55, .35, .18, .07, 0][L] + easy) ? rand(moves) : Chess.best(G.s, "b", depth).move;
  } else {
    const quiet = moves.filter(m => m.cap === undefined);
    mv = lv.goal === "mate" || !quiet.length || Math.random() < .3 ? rand(moves) : rand(quiet);
  }
  doMove(mv);
}
function fail(msg, lost) {
  G.over = true; clearTimeout(idleT); sfx.no();
  const p = me();
  if (p) {
    stat(p).fails++; failedKey = G.key; dayLog(p).fails++; lvLog(p, G.key).fails++; if (G.lv.battle || G.lv.arena) dayLog(p).games++;
    if (G.lv.cpu) { p.games = (p.games || 0) + 1; CPU.result(p, G.i, lost ? "l" : "d"); }
    else if (G.lv.battle || G.lv.arena) { p.games = (p.games || 0) + 1; if (lost) { p.bot = Math.max(0, (p.bot || 0) - 1); p.lossRow = (p.lossRow || 0) + 1; } }
    save();
  }
  Bridge.emit("level-fail", { key: G.key, lost: !!lost });
  Replay.keep(lost ? "lose" : "draw");
  if ((G.lv.arena || G.lv.cpu) && lost) { mood("🤗"); say({ vi: msg.vi + " " + T.botWon.vi, en: msg.en + " " + T.botWon.en }); } else say(msg);
  const token = G;
  setTimeout(() => { if (G === token && on("game")) startLevel(token.li, token.i, false); }, G.lv.arena || G.lv.cpu ? 9000 : 4500);
}
function win(ev) {
  G.over = true; clearTimeout(idleT);
  const p = me(), last = G.i === countOf(G.li) - 1;
  if (p) {
    const st = stat(p);
    const wasDone = !!p.done[G.key], dl = dayLog(p), ll = lvLog(p, G.key);
    if (!G.lv.cpu) p.done[G.key] = true;
    st.finished++; dl.done++; ll.done = today(); ll.best = Math.min(ll.best || 999, G.n || 1);
    if (G.lv.battle || G.lv.arena) { dl.games++; dl.wins++; }
    G.goalHit = dl.done === 3;
    if (failedKey === G.key) st.comebacks++;
    if (!G.lv.bot && G.lv.goal !== "tactic" && !VOCAB.WORD_GOALS.includes(G.lv.goal)) { const par = parOf(G.key, G.lv); if (par) { st.par += par; st.pmoves += Math.max(par, G.n); } }
    if (G.lv.cpu) { p.games = (p.games || 0) + 1; p.wins = (p.wins || 0) + 1; CPU.result(p, G.i, "w"); }
    else if (G.lv.battle || G.lv.arena) { p.games = (p.games || 0) + 1; p.wins = (p.wins || 0) + 1; p.bot = Math.min(5, (p.bot || 0) + .5); p.lossRow = 0; }
    save();
  }
  failedKey = null;
  Bridge.emit("level-win", { key: G.key, moves: G.n, done: p ? Object.keys(p.done).length : 0, total: TOTAL });
  Replay.keep("win"); $("winReplay").hidden = !(G.hist && G.hist.length >= 2);
  sfx.win(); confetti(); V.cheer(); mood("👏");
  const tail = G.lv.arena || G.lv.cpu ? T.botLost : G.lv.goal === "tactic" ? G.lv.tactic.done : last ? T.landDone : G.goalHit ? TD.goalDone : rand(T.win);
  const head = G.lv.goal === "mate" ? T.mateWin : ev.promo ? T.promo : null;
  say(head ? { vi: head.vi + " " + tail.vi, en: head.en + " " + tail.en } : tail);
  $("winNext").style.display = last || (G.li === "a" && !botOpen(p || { done: {} }, G.i + 1)) ? "none" : "";
  const winTk = G; setTimeout(() => { if (G === winTk && G.over && on("game")) $("win").classList.add("on"); }, 1500);
}
function confetti() {
  if (matchMedia("(prefers-reduced-motion:reduce)").matches) return;
  const colors = ["#ffc93c", "#ff5d7a", "#58c06a", "#8a5cd6", "#4db8ff"];
  for (let i = 0; i < 40; i++) {
    const d = el("div", "confetti");
    d.style.left = Math.random() * 100 + "%"; d.style.background = rand(colors);
    d.style.animationDelay = Math.random() * .6 + "s"; d.style.animationDuration = 1.6 + Math.random() * 1.2 + "s";
    document.body.append(d); setTimeout(() => d.remove(), 3600);
  }
}


