"use strict";
/* ================= buttons ================= */
$("playBtn").onclick = () => { tone(660, .15); DATA.profiles.length && me() ? openWorld() : openProfiles(); };
$("whoBtn").onclick = () => openProfiles();
$("landBack").onclick = () => (Tactics.isT(curLand) ? Tactics.openHome() : openWorld(true));
$("cpuBack").onclick = () => openWorld(true);
$("tacBack").onclick = () => openWorld(true);
$("cpuBoard").addEventListener("click", e => { const b = e.target.closest("[data-board]"); if (b) CPU.pick(b.dataset.board); });
$("undoBtn").onclick = () => CPU.undo();
$("arenaBack").onclick = () => openWorld(true);
$("toLand").onclick = () => { if (G && G.review) return Replay.exit(); if (G && G.pvp && G.pvp.mode === "net" && MATCH && MATCH.id === G.pvp.id && MATCH.state === "playing") { MATCH.state = "ended"; writeMatch(); } const li = G ? G.li : curLand; G = null; hush(); openLand(li); };
$("duoBack").onclick = () => openWorld(true);
$("duoLocal").onclick = () => startPvp(duoKind, "local", "both", null);
$("duoNet").onclick = netButton;
$("duoSeat").addEventListener("click", e => { const b = e.target.closest("[data-seat]"); if (b) { S().duoSeat = b.dataset.seat; save(); sfx.tap(); renderDuo(); } });
$("opt-spin").onchange = e => { S().duoSpin = e.target.checked; save(); };
$("duoKinds").addEventListener("click", e => { const b = e.target.closest("[data-kind]"); if (b) { duoKind = b.dataset.kind; sfx.tap(); renderDuo(); } });
$("winMap").onclick = () => { if (G && G.pvp) { if (G.pvp.mode === "net" && MATCH && MATCH.id === G.pvp.id) { MATCH.state = "ended"; writeMatch(); } G = null; return openDuo(); } const li = G ? G.li : curLand, last = G && G.i === countOf(li) - 1; G = null; last ? (Tactics.isT(li) ? Tactics.openHome() : li === "c" ? CPU.open() : openWorld()) : openLand(li); };
$("retry").onclick = () => { if (!G) return; if (G.review) { hush(); return Replay.jump(0); } if (G.pvp) { if (G.pvp.mode === "local") startPvp(G.pvp.kind, "local", "both", null); return; } startLevel(G.li, G.i, false, true); };
$("hintBtn").onclick = () => { armIdle(); hintStep(); };
$("winNext").onclick = () => G && startLevel(G.li, G.i + 1, true);
$("dragonBtn").onclick = () => lastMsg && say(lastMsg);
$("close3d").onclick = () => $("no3d").classList.remove("on");
window.addEventListener("resize", () => V.fit());

