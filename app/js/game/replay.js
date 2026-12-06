"use strict";
/* ================= watch a finished game again, with Little Dragon's comment on every move ================= */
const Replay = (() => {
  const bar = $("reviewBar");
  let R = null, last = null, timer = 0;
  const talkMs = m => 900 + (S().lang === "both" ? m.vi.length + m.en.length : (m[S().lang] || m.vi).length) * 70;
  const ICON = { great: "🌟", good: "👍", oops: "🤔", foe: "🟣", move: "♟️" };

  /* called when a game with an opponent ends: keeps it for the win card and for the map */
  function keep(res) {
    if (!G || G.review || !G.hist || G.hist.length < 2) return;
    last = Review.record(G.lv, G.hist, { key: G.key, li: G.li, coach: G.pvp ? "both" : "w", res });
    const p = me(); if (p) { p.replays = Review.remember(p.replays, last); save(); }
    button();
  }
  function button() { const p = me(); $("replayBtn").hidden = !(p && p.replays && p.replays.length); }
  function open(game) {
    game = game || last || (me() && me().replays && me().replays[0]);
    if (!game || !V.ok) return;
    hush(); stop();
    const a = Review.analyze(game, game.coach);
    if (!a.moves.length) return;
    const li = game.li === undefined ? "a" : game.li;
    G = { review: true, li, i: -1, lv: { g: game.g, o: game.o }, s: a.states[0], stars: new Set(), sel: -1, selMoves: [], busy: false, over: true, n: 0, key: "review" };
    R = { a, at: 0, li, tile: look(li).tile };
    $("win").classList.remove("on");
    show("game"); Table.enter(false); $("foe").style.display = "none";
    $("game").style.setProperty("--c", look(li).css); $("game").classList.add("review");
    bar.hidden = false;
    paint(); jump(0);
    say(Review.SAY.open);
    Bridge.emit("review-open", { key: game.key || null, moves: a.moves.length });
  }
  function paint() {
    if (!R) return;
    const n = R.a.moves.length, note = R.at ? R.a.notes[R.at - 1] : null;
    $("rvCount").textContent = (note ? ICON[note.kind] + " " : "") + R.at + " / " + n;
    $("rvPrev").disabled = R.at === 0; $("rvNext").disabled = R.at === n;
    $("rvPlay").textContent = timer ? "⏸" : "⏯";
  }
  /* shows position k without animation */
  function jump(k) {
    R.at = k; G.s = R.a.states[k];
    V.build(G.s, new Set(), G.lv, R.tile); V.marks([]); V.hint(null);
    const note = k ? R.a.notes[k - 1] : null;
    if (note) { V.marks([{ idx: note.from, kind: "move" }, { idx: note.to, kind: note.kind === "oops" ? "risk" : "best" }]); if (note.better) V.hint({ arrow: [note.better.from, note.better.to] }); }
    paint();
  }
  /* plays the next move with its animation and comment */
  async function step() {
    if (!R || !G || !G.review || G.busy) return;
    if (R.at >= R.a.moves.length) return finish();
    G.busy = true; V.marks([]); V.hint(null);
    const k = R.at, m = R.a.moves[k], s = R.a.states[k], note = R.a.notes[k], tk = G, was = s.sq[m.from].t;
    if (m.cap !== undefined) { V.remove(m.cap); sfx.cap(); } else sfx.move();
    if (m.castle) V.move(m.castle.rf, m.castle.rt, false);
    await V.move(m.from, m.to, was === "N");
    if (G !== tk) return;
    const after = R.a.states[k + 1];
    if (after.sq[m.to].t !== was) V.promote(m.to, s.sq[m.from].s);
    R.at = k + 1; G.s = after; G.busy = false;
    V.marks([{ idx: m.from, kind: "move" }, { idx: m.to, kind: note.kind === "oops" ? "risk" : "best" }]);
    if (note.better) V.hint({ arrow: [note.better.from, note.better.to] });
    if (note.kind === "great") { sfx.star(); V.burst(m.to, 0xffe27a); }
    say(note); paint();
    if (R.at === R.a.moves.length && !timer) setTimeout(() => { if (G === tk && R && R.at === R.a.moves.length) finish(); }, talkMs(note));
    return note;
  }
  function finish() { stop(); if (R) say(R.a.summary); }
  function play() {
    if (timer) return stop();
    if (R.at >= R.a.moves.length) jump(0);
    const tick = async () => {
      if (!R || !timer) return;
      const note = await step();
      if (!R || !timer) return;
      if (!note || R.at >= R.a.moves.length) { timer = 0; paint(); if (R) setTimeout(() => R && finish(), note ? talkMs(note) : 0); return; }
      timer = setTimeout(tick, talkMs(note));
    };
    timer = setTimeout(tick, 10); paint();
  }
  function stop() { clearTimeout(timer); timer = 0; paint(); }
  function exit() {
    stop(); hush(); R = null; G = null; bar.hidden = true; $("game").classList.remove("review"); openWorld(true);
  }
  $("rvNext").onclick = () => { sfx.tap(); stop(); step(); };
  $("rvPrev").onclick = () => { if (!R || G.busy || !R.at) return; sfx.tap(); stop(); hush(); jump(R.at - 1); };
  $("rvPlay").onclick = () => { if (!R) return; sfx.tap(); play(); };
  $("rvExit").onclick = () => { sfx.tap(); exit(); };
  $("replayBtn").onclick = () => { sfx.tap(); open(me() && me().replays && me().replays[0]); };
  $("winReplay").onclick = () => { sfx.tap(); open(last); };
  return { keep, open, step, jump, exit, button, get on() { return !!R; }, get at() { return R ? R.at : -1; }, get notes() { return R ? R.a.notes : []; }, get last() { return last; } };
})();
