"use strict";
/* ================= face to face: two players at the two ends of one tablet =================
   Each player gets a panel at their own edge, turned to face them (180° apart in portrait, 90° / -90° in landscape,
   where the players sit at the short ends). The board turns toward whoever moves next, unless the parent turns that off;
   then the board stays flat and seen from straight above. */
const Table = (() => {
  const box = $("game"), P = { w: $("tpW"), b: $("tpB") };
  const GLYPH = { w: { P: "♙", R: "♖", B: "♗", N: "♘", Q: "♕", K: "♔" }, b: { P: "♟", R: "♜", B: "♝", N: "♞", Q: "♛", K: "♚" } };
  let live = false;
  const land = () => box.clientWidth > box.clientHeight * 1.08;
  /* roll of the picture for the player at each edge */
  const seats = () => (land() ? { w: Math.PI / 2, b: -Math.PI / 2 } : { w: 0, b: Math.PI });
  function cam(side, ms) {
    const r = seats();
    if (S().duoSpin === false) return { table: true, yaw: 0, roll: r.w, tilt: .0001, faceOwner: true, ms };
    return { table: true, yaw: side === "w" ? 0 : Math.PI, roll: r[side], faceOwner: true, ms };
  }
  function layout() { box.classList.toggle("land", land()); }
  function names() {
    const n = G && G.pvp && G.pvp.names;
    return { w: (n && n.w) || two("Đội Trắng", "White team"), b: (n && n.b) || two("Đội Tím", "Purple team") };
  }
  function paint() {
    if (!live || !G || !G.pvp) return;
    const nm = names(), t = G.pvp.turn;
    for (const side of ["w", "b"]) {
      const el = P[side], mine = side === t && !G.over;
      el.classList.toggle("active", mine);
      el.querySelector(".tp-name").textContent = nm[side];
      el.querySelector(".tp-turn").textContent = G.over ? "" : mine ? two("Lượt của bạn!", "Your turn!") : two("Chờ bạn nhé…", "Wait…");
      el.querySelector(".tp-caps").textContent = (G.pvp.caps[side] || []).map(k => GLYPH[side === "w" ? "b" : "w"][k] || "").join("");
    }
  }
  /* called once the game screen is showing, before the board is built */
  function enter(on) {
    live = !!on;
    box.classList.toggle("table", live);
    for (const side of ["w", "b"]) { P[side].classList.remove("over", "won"); P[side].querySelector(".tp-result").textContent = ""; P[side].querySelector(".tp-chip").textContent = ""; }
    if (!live) { V.setView({ table: false }); return; }
    layout(); V.setView(cam("w", 0)); paint();
  }
  function turn() {
    if (!live) return null;
    paint();
    return V.setView(cam(G.pvp.turn, 900));
  }
  function end(winner) {
    if (!live) return;
    for (const side of ["w", "b"]) {
      const el = P[side];
      el.classList.add("over"); el.classList.toggle("won", side === winner);
      el.querySelector(".tp-result").textContent = !winner ? two("🤝 Hòa rồi!", "🤝 It's a draw!") : side === winner ? two("🏆 Bạn thắng rồi!", "🏆 You win!") : two("👏 Bạn chơi hay lắm!", "👏 Well played!");
    }
    paint();
  }
  function chip(text) {
    if (!live || !G || !G.pvp) return;
    const c = P[G.pvp.turn].querySelector(".tp-chip"); c.textContent = text;
    clearTimeout(chip.t); chip.t = setTimeout(() => { c.textContent = ""; }, 2200);
  }
  function arm(b) {
    b.dataset.sure = "1"; b.classList.add("sure");
    setTimeout(() => { delete b.dataset.sure; b.classList.remove("sure"); }, 2500);
  }
  $("tablePanels").addEventListener("click", e => {
    const b = e.target.closest("[data-act]"); if (!b || !G || !G.pvp) return;
    const side = b.closest(".tp").dataset.side, act = b.dataset.act;
    if (act === "hear") { if (lastMsg) say(lastMsg); return; }
    if (act === "replay") { if (G.over && Replay.last) Replay.open(Replay.last); else sfx.no(); return; }
    if (act === "hint") { if (G.pvp.turn !== side || G.over || G.busy) { sfx.no(); return; } return pvpHint(); }
    /* leaving or restarting a game in progress needs a second tap, so a stray hand does not end it */
    if (!G.over && !b.dataset.sure) { sfx.tap(); arm(b); return; }
    if (act === "home") { G = null; hush(); enter(false); return openDuo(); }
    if (act === "retry") return startPvp(G.pvp.kind, "local", "both", null);
  });
  window.addEventListener("resize", () => {
    if (!live || !G || !G.pvp) return;
    layout(); V.setView(cam(G.pvp.turn, 0));
  });
  return { enter, turn, end, chip, paint, get on() { return live; } };
})();
