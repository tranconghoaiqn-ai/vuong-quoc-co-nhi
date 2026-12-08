// Plays the real game in headless Chrome or Edge: loads every level, wins the first one, checks the backup,
// the offline cache and the face-to-face layout. Screenshots go to tests/e2e/out/ for a look by eye.
// Skipped when no browser is found (set CHROME_PATH to point at one).
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { launch, findBrowser } from "./cdp.mjs";
import { serve } from "../../tools/serve.mjs";

const OUT = fileURLToPath(new URL("./out/", import.meta.url));
const skip = !findBrowser() && "no Chrome/Edge found";
let srv, br, page, url;
const errors = [];
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function until(expr, ms = 8000) {
  const t = Date.now();
  while (Date.now() - t < ms) { if (await page.eval(expr)) return true; await sleep(100); }
  throw new Error("timed out waiting for: " + expr);
}
async function snap(name) { await sleep(450); /* let enter animations settle */ mkdirSync(OUT, { recursive: true }); writeFileSync(OUT + name + ".png", await page.shot()); }

before(async () => {
  if (skip) return;
  srv = await serve(0); url = "http://localhost:" + srv.address().port + "/";
  br = await launch(); page = br.page;
  page.on(m => {
    if (m.method === "Runtime.exceptionThrown") errors.push(m.params.exceptionDetails.exception ? m.params.exceptionDetails.exception.description : m.params.exceptionDetails.text);
    if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") errors.push(m.params.args.map(a => a.value || a.description).join(" "));
  });
  await page.size(1280, 800);
  await page.goto(url);
  await until("typeof V !== 'undefined' && document.readyState === 'complete'");
});
after(async () => { if (br) await br.close(); if (srv) srv.close(); });

test("home screen loads without script errors and the 3D board starts", { skip }, async () => {
  assert.equal(await page.eval("V.ok"), true, "WebGL board did not start");
  assert.equal(await page.eval("on('home')"), true);
  assert.deepEqual(errors, []);
  await snap("home");
});

test("home shows the way to Nhà Học Nhí: explains the hub, then opens it", { skip }, async () => {
  assert.equal(await page.eval("$('hubBtn').hidden"), false);
  assert.ok((await page.eval("HubLink.url")).endsWith("/nha-hoc-nhi/"));
  await page.eval("$('hubBtn').click(); 1");
  assert.equal(await page.eval("on('hubMove')"), true);
  await snap("h1-hub-move");
  await page.eval("window.__opened = null; window.open = u => (window.__opened = u, {}); $('hubGo').click(); 1");
  assert.ok((await page.eval("window.__opened")).endsWith("/nha-hoc-nhi/"));
  assert.equal(await page.eval("on('hubMove')"), false);
});

test("a parent can add a child profile and reach the map", { skip }, async () => {
  await page.eval(`$("playBtn").click(); 1`);
  await until("on('profiles')");
  await page.eval(`document.querySelector(".who-card.add").click(); $("nameInput").value = "Bin"; $("addForm").requestSubmit(); 1`);
  await until("on('world')");
  assert.equal(await page.eval("me().name"), "Bin");
  assert.equal(await page.eval("document.querySelectorAll('#lands .land-card').length"), 11);
});

test("only a grown-up can add a second child: the gate comes first, and there is a limit", { skip }, async () => {
  await page.eval(`openProfiles(true); document.querySelector(".who-card.add").click(); 1`);
  assert.equal(await page.eval(`$("gate").classList.contains("on")`), true, "the parent gate must open");
  assert.equal(await page.eval(`$("addProfile").classList.contains("on")`), false, "the form must wait for the gate");
  /* a wrong answer keeps the form closed */
  await page.eval(`for (const k of ["1", "ok"]) document.querySelector('#gatePad [data-k="' + k + '"]').click(); 1`);
  assert.equal(await page.eval(`$("addProfile").classList.contains("on")`), false);
  await page.eval(`for (const k of [...String(gateAns), "ok"]) document.querySelector('#gatePad [data-k="' + k + '"]').click(); 1`);
  assert.equal(await page.eval(`$("addProfile").classList.contains("on")`), true, "the right answer opens the form");
  assert.equal(await page.eval(`$("parent").classList.contains("on")`), false, "not the parent corner");
  await page.eval(`$("cancelProfile").click(); 1`);
  const n = await page.eval("DATA.profiles.length");
  await page.eval(`for (let k = DATA.profiles.length; k < MAX_PROFILES; k++) DATA.profiles.push({ id: "x" + k, name: "x", av: "🐱", done: {} }); openProfiles(true); document.querySelector(".who-card.add").click(); 1`);
  assert.equal(await page.eval(`$("gate").classList.contains("on")`), false, "no gate past the limit");
  await page.eval(`DATA.profiles.splice(${n}); openWorld(true); 1`);
  assert.deepEqual(errors, []);
});

test("every level and every arena friend opens without errors", { skip }, async () => {
  const n = await page.eval(`(() => { let n = 0; LANDS.forEach((L, li) => L.levels.forEach((_, i) => { startLevel(li, i, false, true); n++; })); BOTS.forEach((_, i) => { startLevel("a", i, false, true); n++; }); return n; })()`);
  assert.ok(n > 40, "expected more than 40 levels, got " + n);
  assert.deepEqual(errors, []);
});

test("level 1 of Pawn Village can be won by tapping and saves the star", { skip }, async () => {
  const seen = page.eval(`new Promise(r => window.addEventListener("conhi:level-win", e => r(e.detail.key), { once: true }))`);
  await page.eval(`startLevel(0, 0, true, true); 1`);
  await until("G && !G.busy && G.s.cols === 3");
  await page.eval("tap(10); tap(7); 1");
  await until("G && !G.busy && G.s.sq[7]");
  await page.eval("tap(7); tap(4); 1");
  await until("G && G.over");
  assert.equal(await seen, "0-0");
  assert.equal(await page.eval(`!!me().done["0-0"]`), true);
  assert.equal(await page.eval(`JSON.parse(localStorage.getItem("coNhi")).profiles[0].done["0-0"]`), true);
});

test("the progress file round-trips and merges without losing stars", { skip }, async () => {
  const r = await page.eval(`(() => {
    const file = JSON.stringify(ProfileIO.makeExport(DATA, APP.version));
    const back = ProfileIO.parseImport(file);
    const other = { profiles: [{ id: "x1", name: "Na", av: "🐼", done: { "1-0": true } }], settings: {}, ts: 1 };
    const merged = ProfileIO.mergeData(back.data, other);
    return { ok: back.ok, n: merged.profiles.length, star: !!merged.profiles[0].done["0-0"] };
  })()`);
  assert.deepEqual(r, { ok: true, n: 2, star: true });
});

test("the parent corner opens with the device's fingerprint/face (virtual authenticator)", { skip }, async () => {
  await page.send("WebAuthn.enable", { enableUI: false });
  await page.send("WebAuthn.addVirtualAuthenticator", { options: { protocol: "ctap2", transport: "internal", hasResidentKey: true, hasUserVerification: true, isUserVerified: true, automaticPresenceSimulation: true } });
  await page.eval("GateKey.check()");
  assert.equal(await page.eval("GateKey.available"), true);
  await page.eval("GateKey.enable()");
  assert.ok(await page.eval(`!!localStorage.getItem("coNhi.gateKey")`));
  await page.eval(`$("gear").click(); 1`);
  await until(`$("parent").classList.contains("on") && !$("gate").classList.contains("on")`);
  await page.eval(`$("closeParent").click(); localStorage.removeItem("coNhi.gateKey"); 1`);
  assert.deepEqual(errors, []);
});

test("parent corner shows backup, install help and the praise recording studio", { skip }, async () => {
  await page.eval(`openParent(); 1`);
  await until(`$("parent").classList.contains("on")`);
  const r = await page.eval(`({ install: $("installNote").textContent.length > 10, version: $("appVersion").textContent, sync: $("syncNote").textContent })`);
  assert.ok(r.install); assert.match(r.version, new RegExp(JSON.parse(readFileSync(new URL("../../package.json", import.meta.url), "utf8")).version.replace(/\./g, "\\."))); assert.match(r.sync, /Sao lưu/);
  await page.eval(`$("exportBtn").click(); 1`);
  assert.match(await page.eval(`$("backupNote").textContent`), /co-nhi-tien-do-/);
  await snap("parent-corner");
  assert.equal(await page.eval(`Cloud.enabled && !$("acct").hidden && !$("acctOut").hidden`), true, "family account panel");
  assert.equal(await page.eval(`$("acctPk").hidden === !Cloud.passkeyOk()`), true, "passkey sign-in button follows browser support");
  await page.eval(`$("acctEmail").value = "khong-hop-le"; $("acctIn").click(); 1`);
  await until(`/email/i.test($("acctState").textContent)`);
  await page.eval(`$("openStudio").click(); 1`);
  await until(`$("studio").classList.contains("on")`);
  assert.ok(await page.eval(`document.querySelectorAll(".studio-row").length`) >= 10);
  await snap("studio");
  await page.eval(`$("closeStudio").click(); $("closeParent").click(); 1`);
  assert.deepEqual(errors, []);
});

test("a recorded clip plays for its sentence, the device voice for the rest", { skip }, async () => {
  const r = await page.eval(`(async () => {
    const id = VoiceLines.lineId("vi", "Giỏi quá!");
    /* 0.3 s of silence as a WAV file */
    const n = 4800, b = new DataView(new ArrayBuffer(44 + n * 2)), w = (o, t) => [...t].forEach((c, i) => b.setUint8(o + i, c.charCodeAt(0)));
    w(0, "RIFF"); b.setUint32(4, 36 + n * 2, true); w(8, "WAVEfmt "); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true);
    b.setUint32(24, 16000, true); b.setUint32(28, 32000, true); b.setUint16(32, 2, true); b.setUint16(34, 16, true); w(36, "data"); b.setUint32(40, n * 2, true);
    CLIPS.pack[id] = URL.createObjectURL(new Blob([b.buffer], { type: "audio/wav" }));
    S().lang = "vi"; S().voice = true; S().clips = true;
    let played = null; const P = Audio.prototype.play; Audio.prototype.play = function () { played = this.src; return P.call(this); };
    say({ vi: "Giỏi quá! Bé ơi.", en: "Great job!" });
    await new Promise(r => setTimeout(r, 200));
    Audio.prototype.play = P; delete CLIPS.pack[id]; hush();
    return { played: played === CLIPS.pack[id] || (played || "").startsWith("blob:") };
  })()`);
  assert.equal(r.played, true);
  assert.deepEqual(errors, []);
});

test("cloud sync brings the other device's stars into this one (fake server)", { skip }, async () => {
  const r = await page.eval(`(async () => {
    const id = DATA.profiles[0].id;
    let row = { data: { profiles: [{ id, name: "Bin", av: "🦊", done: { "3-0": true } }], settings: {}, ts: 1 }, rev: 7 };
    Cloud._useApi({ get: async () => row, insert: async () => 0, update: async (data, rev) => rev === row.rev ? ((row = { data, rev: rev + 1 }), row.rev) : 0 }, { id: "u1", email: "test@example.com" });
    await Cloud.sync();
    return { local: !!me().done["3-0"] && !!me().done["0-0"], cloud: !!row.data.profiles[0].done["0-0"], rev: row.rev, status: Cloud.status };
  })()`);
  assert.deepEqual(r, { local: true, cloud: true, rev: 8, status: "ok" });
  await page.eval("Cloud._useApi({}, null); 1");
  assert.deepEqual(errors, []);
});

test("face to face, portrait: panels at both ends, purple turned 180°, board turns after a move", { skip }, async () => {
  await page.size(800, 1280, true);
  await page.eval(`S().duoSeat = "face"; S().duoSpin = true; openDuo(); 1`);
  await sleep(300); await snap("duo-menu");
  await page.eval(`startPvp("pawns", "local", "both", null); 1`);
  await until("on('game') && $('game').classList.contains('table')");
  await sleep(1200);
  const st = await page.eval(`(() => {
    const t = id => getComputedStyle(document.querySelector(id + " .tp-inner")).transform;
    const rb = $("tpB").getBoundingClientRect(), rw = $("tpW").getBoundingClientRect();
    return { land: $("game").classList.contains("land"), b: t("#tpB"), w: t("#tpW"), bTop: rb.top, wBottom: Math.round(rw.bottom), active: $("tpW").classList.contains("active") };
  })()`);
  assert.equal(st.land, false);
  assert.equal(st.bTop, 0);
  assert.equal(st.wBottom, 1280);
  assert.match(st.b, /^matrix\(-1, [^,]+, [^,]+, -1/);
  assert.equal(st.active, true);
  await snap("duo-portrait-white");
  // white pawn a1-file moves one step: pawns board is 4 columns x 5 rows, white pawns on row 4
  await page.eval("tap(16); tap(12); 1");
  await until("G.pvp.turn === 'b' && !G.busy", 5000);
  assert.equal(await page.eval(`$("tpB").classList.contains("active")`), true);
  await snap("duo-portrait-purple");
  assert.deepEqual(errors, []);
});

test("face to face, landscape: panels on the short ends, turned 90° and -90°", { skip }, async () => {
  await page.size(1480, 924, true);
  await sleep(600);
  const st = await page.eval(`(() => {
    const t = id => getComputedStyle(document.querySelector(id + " .tp-inner")).transform;
    return { land: $("game").classList.contains("land"), b: t("#tpB"), w: t("#tpW"), wLeft: $("tpW").getBoundingClientRect().left, bRight: Math.round($("tpB").getBoundingClientRect().right) };
  })()`);
  assert.equal(st.land, true);
  assert.equal(st.wLeft, 0);
  assert.equal(st.bRight, 1480);
  assert.match(st.w, /^matrix\([^,]+, 1, -1,/);
  assert.match(st.b, /^matrix\([^,]+, -1, 1,/);
  await snap("duo-landscape-purple");
  await page.eval("tap(1); tap(5); 1");
  await until("G.pvp.turn === 'w' && !G.busy", 5000);
  await snap("duo-landscape-white");
  await page.eval(`pvpEnd(TD.wWin, "w"); 1`);
  await sleep(300);
  assert.equal(await page.eval(`$("tpW").classList.contains("won") && $("tpB").classList.contains("over") && !$("win").classList.contains("on")`), true);
  await snap("duo-landscape-end");
  assert.deepEqual(errors, []);
});

test("side by side keeps the classic layout", { skip }, async () => {
  await page.size(1280, 800);
  await page.eval(`S().duoSeat = "side"; startPvp("mini", "local", "both", null); 1`);
  await until("on('game')");
  assert.equal(await page.eval(`$("game").classList.contains("table")`), false);
  assert.equal(await page.eval(`getComputedStyle($("side")).display !== "none"`), true);
});

async function gardenRounds(li, i, answer) {
  await page.eval(`openWorld(true); startLevel(${li}, ${i}); 1`);
  await until("on('game') && G.key === " + JSON.stringify(li + "-" + i) + " || on('game') && G.li === " + li + " && G.i === " + i);
  for (let k = 0; k < 8; k++) {
    await until("G.over || (G.want && !G.busy)", 20000);
    if (await page.eval("G.over")) break;
    await page.eval(answer);
  }
  await until("G.over", 20000);
  return page.eval("!!me().done[G.key]");
}
test("Word Garden: balloons by colour, counting stars, moving the King by direction", { skip }, async () => {
  await page.size(1280, 800);
  const li = await page.eval("LANDS.findIndex(L => L.free)");
  assert.ok(li > 0, "Word Garden land is missing");
  await page.eval(`openWorld(true); startLevel(${li}, 0); 1`);
  await until("on('game') && G.want && !G.busy", 20000);
  const wrong0 = await page.eval("stat(me()).wrong");
  await page.eval(`(() => { for (const [i, k] of G.items) if (k !== G.want) return Garden.tap(i); })(); 1`);
  assert.equal(await page.eval("stat(me()).wrong"), wrong0 + 1, "a wrong balloon should count as a mistake");
  assert.equal(await page.eval("G.left"), 3, "a wrong balloon must not count as a round");
  await snap("garden-color");
  assert.equal(await gardenRounds(li, 0, `(() => { for (const [i, k] of G.items) if (k === G.want) return Garden.tap(i); })(); 1`), true);
  await page.eval(`$("win").classList.remove("on"); 1`);
  assert.equal(await gardenRounds(li, 1, `(() => { if ($("numPad").hidden) throw new Error("number pad hidden"); $("numPad").children[G.want - 1].click(); })(); 1`), true);
  await page.eval(`$("win").classList.remove("on"); 1`);
  await snap("garden-count");
  assert.equal(await gardenRounds(li, 2, `(() => { const d = VOCAB.DIRS[G.want], c = G.s.cols; Garden.tap((Math.floor(G.king / c) + d.dr) * c + (G.king % c) + d.dc); })(); 1`), true);
  await page.eval(`$("win").classList.remove("on"); 1`);
  assert.deepEqual(errors, []);
});

test("the sticker book trades 2 stars for a sticker and keeps it in the backup", { skip }, async () => {
  await page.eval("Stickers.open(); 1");
  await until("on('stickers')");
  const before = await page.eval("Stickers.balance(me())");
  assert.ok(before >= 2, "expected at least 2 stars, got " + before);
  await page.eval(`document.querySelector("#stGrid .st-card.can").click(); 1`);
  assert.equal(await page.eval("me().stickers.length"), 1);
  assert.equal(await page.eval("Stickers.balance(me())"), before - 2);
  assert.equal(await page.eval(`document.querySelectorAll("#stGrid .st-card.has").length`), 1);
  const exp = await page.eval("JSON.stringify(ProfileIO.makeExport(DATA, APP.version))");
  assert.match(exp, /"stickers":\["animals-0"\]|"stickers":\["[a-z]+-\d"\]/);
  await snap("stickers");
  assert.deepEqual(errors, []);
});

test("game review: a finished arena game is kept and replayed move by move with comments", { skip }, async () => {
  await page.size(1280, 800);
  await page.eval(`openWorld(true); startLevel("a", 0, false, true); 1`);
  await until("on('game') && G && G.lv.arena");
  /* plays three white moves and the bot's answers straight through the rules, then ends the game */
  await page.eval(`(() => {
    G.hist = [];
    for (let k = 0; k < 6; k++) { const side = k % 2 ? "b" : "w", ms = Chess.legal(G.s, side); if (!ms.length) break; const m = ms[0]; G.hist.push(m); G.s = Chess.apply(G.s, m); }
    fail(T.draw);
  })(); 1`);
  assert.ok(await page.eval("me().replays.length >= 1"));
  assert.equal(await page.eval(`(openWorld(true), $("replayBtn").hidden)`), false, "the 🎬 button shows on the map");
  await page.eval(`$("replayBtn").click(); 1`);
  await until("on('game') && Replay.on && !$('reviewBar').hidden");
  const n = await page.eval("Replay.notes.length");
  assert.ok(n >= 2);
  await page.eval(`$("rvNext").click(); 1`);
  await until("Replay.at === 1 && !G.busy");
  await page.eval(`$("rvNext").click(); 1`);
  await until("Replay.at === 2 && !G.busy");
  assert.match(await page.eval(`$("rvCount").textContent`), /2 \/ /);
  await snap("review");
  await page.eval(`$("rvPrev").click(); 1`);
  assert.equal(await page.eval("Replay.at"), 1);
  await page.eval(`$("toLand").click(); 1`);
  await until("on('world')");
  assert.equal(await page.eval(`$("reviewBar").hidden`), true);
  assert.deepEqual(errors, []);
});

test("Đấu Với Máy: 8 levels, the computer answers from the worker, a move can be taken back", { skip }, async () => {
  await page.size(1280, 800);
  await page.eval(`openWorld(true); 1`);
  assert.ok(await page.eval(`[...document.querySelectorAll("#lands .land-card")].some(b => b.textContent.includes("Đấu Với Máy"))`));
  await page.eval(`CPU.open(); 1`);
  assert.equal(await page.eval(`document.querySelectorAll("#cpuBots .bot-card").length`), 8);
  await snap("cpu-levels");
  await page.eval(`startLevel("c", 6, true); 1`);
  await until("on('game') && G && G.lv.cpu && !G.busy && G.s.cols === 8");
  assert.equal(await page.eval(`$("undoBtn").hidden`), false);
  await page.eval(`tap(52); tap(36); 1`);   /* e2-e4 */
  await until("G.hist && G.hist.length === 2 && !G.busy", 15000);
  await snap("cpu-game");
  await page.eval(`$("undoBtn").click(); 1`);
  assert.equal(await page.eval(`G.hist.length`), 0);
  assert.equal(await page.eval(`!!G.s.sq[52] && !G.s.sq[36]`), true);
  assert.deepEqual(errors, []);
});

test("Trường Chiến Thuật: a wrong move is taken back, the right line wins and saves the star", { skip }, async () => {
  await page.eval(`G = null; Tactics.openHome(); 1`);
  assert.equal(await page.eval(`document.querySelectorAll("#tacThemes .land-card").length`), 8);
  await snap("tactics-home");
  const sq = u => (8 - Number(u[1])) * 8 + (u.charCodeAt(0) - 97);
  /* first puzzle of the knight-fork class: three plies */
  const [, line] = await page.eval(`TACTICS[2].p[0]`);
  const mv = line.split(" ");
  await page.eval(`S().unlock = true; Tactics.openTheme(2); startLevel("t2", 0, true); 1`);
  await until("on('game') && G && G.lv.goal === 'tactic' && !G.busy");
  await snap("tactics-puzzle");
  /* a wrong move: any other legal move of the child */
  const wrong = await page.eval(`(() => { const m = Chess.legal(G.s, "w").find(x => !(x.from === ${sq(mv[0])} && x.to === ${sq(mv[0].slice(2))})); return [m.from, m.to]; })()`);
  await page.eval(`tap(${wrong[0]}); tap(${wrong[1]}); 1`);
  await until("G.tries === 1 && !G.busy", 6000);
  assert.equal(await page.eval(`G.step`), 0);
  await page.eval(`tap(${sq(mv[0])}); tap(${sq(mv[0].slice(2))}); 1`);
  await until("G.step === 2 && !G.busy", 8000);
  await page.eval(`tap(${sq(mv[2])}); tap(${sq(mv[2].slice(2))}); 1`);
  await until("G.over");
  assert.equal(await page.eval(`!!me().done["t2-0"]`), true);
  assert.deepEqual(errors, []);
});

test("the service worker caches every file for offline play", { skip }, async () => {
  const r = await page.eval(`(async () => {
    const reg = await Promise.race([navigator.serviceWorker.ready, new Promise(r => setTimeout(() => r(null), 15000))]);
    if (!reg) return { reg: false };
    for (let k = 0; k < 100; k++) { const keys = await caches.keys(); if (keys.some(x => x.startsWith("conhi-shell-"))) break; await new Promise(r => setTimeout(r, 150)); }
    const key = (await caches.keys()).find(k => k.startsWith("conhi-shell-"));
    const c = await caches.open(key), have = (await c.keys()).length;
    return { reg: true, key, have };
  })()`);
  assert.equal(r.reg, true, "service worker did not register");
  assert.ok(r.have >= 30, "only " + r.have + " files cached");
});
