"use strict";
/* ================= two players: one device, or two devices on the same account ================= */
const DUO = { css: "#19a999", tile: 0x8fe0d2 };
const DUO_LV = { pawns: BOTS[0].lv, mini: BOTS[2].lv, full: BOTS[4].lv };
const DEV = (() => { const mk = () => "d" + Math.random().toString(36).slice(2, 10); try { let d = sessionStorage.getItem("coNhi.dev"); if (!d) { d = mk(); sessionStorage.setItem("coNhi.dev", d); } return d; } catch (e) { return mk(); } })();
let MATCH = null, matchRef = null, matchW = Promise.resolve(), duoKind = "pawns", lastWait = 0;
const freshRoom = () => MATCH && MATCH.state === "waiting" && Date.now() - (MATCH.ts || 0) < 30 * 60000;
function openDuo() {
  const p = me(); if (!p) return openProfiles();
  curLand = "d"; G = null; show("duo"); $("duoTitle").textContent = tx(TD.title); renderDuo(); say(TD.pick);
}
function renderDuo() {
  for (const b of $("duoKinds").children) b.classList.toggle("done", b.dataset.kind === duoKind);
  $("duoLocalT").textContent = two("Chung một máy", "On this device");
  const net = $("duoNet"), note = $("duoNote");
  net.disabled = !matchRef; note.textContent = "";
  const seat = S().duoSeat === "side" ? "side" : "face";
  for (const b of document.querySelectorAll(".seat-btn")) { b.classList.toggle("sel", b.dataset.seat === seat); b.setAttribute("aria-checked", String(b.dataset.seat === seat)); b.setAttribute("role", "radio"); }
  $("seatFaceT").textContent = two("Ngồi đối diện (máy tính bảng)", "Face to face (tablet)");
  $("seatSideT").textContent = two("Ngồi cạnh nhau (máy tính)", "Side by side (computer)");
  $("spinT").textContent = two("Bàn cờ quay về phía bạn đang đi", "Turn the board to the player who moves");
  $("opt-spin").checked = S().duoSpin !== false; $("spinRow").hidden = seat !== "face";
  if (!matchRef) { $("duoNetT").textContent = two("Hai máy", "Two devices"); note.textContent = window.claude ? two("Chế độ hai máy cần mở game qua link trong Chrome, cùng một tài khoản Claude trên cả hai máy.", "Two-device play needs the game opened from the link in Chrome, with the same Claude account on both devices.") : two("Chơi trên hai máy sẽ có khi game có đồng bộ đám mây (giai đoạn 4).", "Two-device play comes with cloud sync (phase 4)."); }
  else if (freshRoom() && MATCH.host === DEV) { $("duoNetT").textContent = two("Đang chờ máy kia… (chạm để hủy)", "Waiting for the other device… (tap to cancel)"); note.textContent = two("Trên máy kia: mở game, vào Hai Bạn Cùng Chơi, rồi chạm Vào phòng.", "On the other device: open the game, go to Two Players, then tap Join."); }
  else if (freshRoom()) $("duoNetT").textContent = two("Vào phòng của " + MATCH.hostName, "Join " + MATCH.hostName + "'s room");
  else $("duoNetT").textContent = two("Hai máy: mở phòng", "Two devices: open a room");
}
function writeMatch() { if (!matchRef || !MATCH) return; const body = JSON.parse(JSON.stringify(MATCH)); matchW = matchW.then(() => matchRef.set(body)).catch(() => {}); }
function netButton() {
  const p = me(); if (!matchRef || !p) return;
  if (freshRoom() && MATCH.host === DEV) { MATCH.state = "ended"; writeMatch(); }
  else if (freshRoom()) { MATCH.state = "playing"; MATCH.guest = DEV; MATCH.guestName = p.name; writeMatch(); }
  else { MATCH = { id: "m" + Date.now().toString(36), kind: duoKind, state: "waiting", host: DEV, hostName: p.name, guest: null, guestName: null, moves: [], ts: Date.now() }; writeMatch(); }
  renderDuo();
}
function onMatch(m) {
  MATCH = m;
  if (on("duo")) renderDuo();
  if (!m) return;
  const mine = m.host === DEV || m.guest === DEV;
  if (m.state === "playing" && mine) {
    if (!G || !G.pvp || G.pvp.id !== m.id) { if (me()) startPvp(m.kind, "net", m.host === DEV ? "w" : "b", m); }
    else applyRemote();
  } else if (m.state === "ended" && G && G.pvp && G.pvp.id === m.id && !G.over) { G = null; openDuo(); say(TD.left); }
}
function sendMove(m) { if (!MATCH) return; MATCH.moves.push({ f: m.from, t: m.to }); writeMatch(); }
function applyRemote() {
  if (!G || !G.pvp || G.pvp.mode !== "net" || G.busy || G.over || !MATCH || MATCH.id !== G.pvp.id) return;
  const mv = MATCH.moves[G.n]; if (!mv) return;
  const m = Chess.legal(G.s, G.pvp.turn).find(x => x.from === mv.f && x.to === mv.t);
  if (m) doMove(m, true);
}
function startPvp(kind, mode, my, match) {
  if (!V.ok) { $("no3d").classList.add("on"); return; }
  const base = DUO_LV[kind] || DUO_LV.pawns, lv = Object.assign({}, base, { bot: false, pvp: true, awake: true, arena: false, battle: false });
  const s = Chess.parse(lv.g, lv.o || {});
  const table = mode === "local" && S().duoSeat !== "side";
  G = { li: "d", i: 0, lv, s, stars: new Set(), sel: -1, selMoves: [], busy: false, over: false, n: 0, hint: 0, key: "duo",
    pvp: { kind, mode, my, turn: "w", table, caps: { w: [], b: [] }, id: match ? match.id : null, names: match ? { w: match.hostName, b: match.guestName } : null } };
  show("game"); $("game").style.setProperty("--c", DUO.css); $("foe").style.display = "";
  Table.enter(table);
  V.build(s, G.stars, lv, DUO.tile, my === "b");
  turnLabel(); say(TD.start); Bridge.emit("duo-start", { kind, mode, table });
  if (mode === "net") setTimeout(applyRemote, 1200);
}
function turnLabel() {
  const t = G.pvp.turn;
  if (G.pvp.table) return Table.turn();
  $("foeAv").textContent = t === "w" ? "⚪" : "🟣"; $("foeMood").textContent = "";
  $("foeName").textContent = G.pvp.names ? two("Lượt của ", "Turn: ") + (G.pvp.names[t] || "?") : t === "w" ? two("Lượt quân trắng", "White's turn") : two("Lượt quân tím", "Purple's turn");
}
function tapPvp(idx) {
  if (G.busy || G.over) return;
  const side = G.pvp.turn;
  if (G.pvp.mode === "net" && side !== G.pvp.my) { if (Date.now() - lastWait > 4000) { lastWait = Date.now(); say(TD.wait); } return; }
  const p = G.s.sq[idx];
  if (p && p.s === side) {
    const ms = Chess.legal(G.s, side).filter(m => m.from === idx);
    if (ms.length) { select(idx, ms); sfx.tap(); } else { sfx.no(); V.shake(idx); }
    return;
  }
  if (G.sel >= 0) { const m = G.selMoves.find(m => m.to === idx); if (m) return doMove(m); sfx.no(); V.shake(G.sel); }
}
function pvpHint() {
  if (G.busy || G.over) return;
  const side = G.pvp.turn; if (G.pvp.mode === "net" && side !== G.pvp.my) return;
  const h = Chess.best(G.s, side, 2).move; if (!h) return;
  select(h.from, Chess.legal(G.s, side).filter(m => m.from === h.from), true);
  V.marks(G.selMoves.map(m => ({ idx: m.to, kind: m.to === h.to ? "best" : markKind(m) })));
  V.hint({ arrow: [h.from, h.to] }); say(TD.arrow);
}
function pvpEnd(msg, winner) {
  G.over = true; sfx.win(); confetti(); V.cheer(); say(msg);
  const p = me(); if (p) { dayLog(p).duo = (dayLog(p).duo || 0) + 1; save(); }
  Replay.keep(winner || "draw"); $("winReplay").hidden = !(G.hist && G.hist.length >= 2);
  Bridge.emit("duo-end", { kind: G.pvp.kind, winner: winner || null, moves: G.n });
  if (G.pvp.table) return Table.end(winner);
  $("winNext").style.display = "none";
  const winTk = G; setTimeout(() => { if (G === winTk && G.over && on("game")) $("win").classList.add("on"); }, 1500);
}
function pvpAfter(side, ev) {
  const s = G.s, opp = side === "w" ? "b" : "w", winMsg = side === "w" ? TD.wWin : TD.bWin;
  if (G.lv.race && (ev.promo || !s.sq.some(p => p && p.s === opp))) return pvpEnd(winMsg, side);
  const om = Chess.legal(s, opp), ok = Chess.kingAt(s, opp) >= 0;
  if (!om.length) {
    if (ok) return Chess.inCheck(s, opp) ? pvpEnd(winMsg, side) : pvpEnd(T.draw);
    if (!Chess.legal(s, side).length) return pvpEnd(T.draw);
  } else {
    if ((Chess.kingAt(s, "w") >= 0 && Chess.kingAt(s, "b") >= 0 && s.sq.every(p => !p || p.t === "K")) || G.n > 400) return pvpEnd(T.draw);
    G.pvp.turn = opp; const spin = turnLabel();
    if (ok && Chess.inCheck(s, opp)) say(T.gaveCheck);
    if (spin) { const tk = G; spin.then(() => { if (G === tk && !G.over) G.busy = false; }); return; }
  }
  G.busy = false; applyRemote();
}

