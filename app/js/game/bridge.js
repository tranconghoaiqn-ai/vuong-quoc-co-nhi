"use strict";
/* Bridge for a host app (the future AI Assistant). The host loads the game in an iframe with ?embed=1 and gets events
   by postMessage: { source: "conhi", type, data }. Types: ready, level-start, level-win, level-fail, duo-end.
   The host may ask { target: "conhi", cmd: "progress" } and gets { source: "conhi", type: "progress", data }.
   Outside an iframe, the same events are fired on window as "conhi:<type>" CustomEvents.
   Nhà Học Nhí (the family hub) opens the game with ?embed=1&hub=1&child=<childId> and speaks the shared bridge:
     "hello", child {id, name, av} -> uses (or makes) the profile linked to that child and answers with its summary;
     "summary" (all: true)        -> the summary of the current child, or of every linked child;
     "pause"                      -> stops the game in progress (time is up) and answers { paused: true }.
   After each level or duo game the game also sends a "summary" on its own. ?quiet=1 = loaded hidden, only to answer. */
const Bridge = (() => {
  const params = new URLSearchParams(location.search);
  const embedded = params.get("embed") === "1" && window.parent !== window;
  const hub = embedded && params.get("hub") === "1", quiet = hub && params.get("quiet") === "1", childParam = hub && !quiet ? params.get("child") : null;
  if (childParam) document.documentElement.classList.add("in-hub");
  function post(msg) { try { window.parent.postMessage(msg, "*"); } catch (e) {} }
  function emit(type, data) {
    const detail = data || {};
    try { window.dispatchEvent(new CustomEvent("conhi:" + type, { detail })); } catch (e) {}
    if (embedded) post({ source: "conhi", type, data: detail });
    const p = me();
    if (hub && p && p.childId && (type === "level-win" || type === "level-fail" || type === "duo-end")) post({ source: "conhi", type: "summary", data: summaryOf(p) });
  }
  /* the shared summary every game in Nhà Học Nhí sends */
  function dayKey(d) { return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); }
  function summaryOf(p) {
    const log = p.log || {}, d = new Date(); let week = 0;
    for (let i = 0; i < 7; i++) { const e = log[dayKey(d)]; if (e) week += e.sec || 0; d.setDate(d.getDate() - 1); }
    const done = Object.keys(p.done || {}).length; let next = "";
    try { const c = coachPick(p); next = "Chơi tiếp: " + keyName(c.li === "a" ? "a-" + c.i : c.li + "-" + c.i); } catch (e) {}
    const stuck = Object.keys(p.lv || {}).filter(k => k[0] !== "c" && !(p.done || {})[k] && p.lv[k].fails >= 3).slice(0, 4);
    let weak = []; try { weak = stuck.map(k => keyName(k)); } catch (e) {}
    return { childId: p.childId, name: p.name, minutesToday: Math.round(((p.day === today() ? p.daySec : 0) || 0) / 60), minutesWeek: Math.round(week / 60), streak: streak(p),
      done, total: TOTAL, label: "Qua " + done + "/" + TOTAL + " màn", next, weak };
  }
  const norm = s => String(s || "").replace(/\s+/g, " ").trim().toLocaleLowerCase("vi");
  /* the profile for a hub child: already linked, or an old one with the same name, or a new one */
  function linkChild(c) {
    if (!c || typeof c.id !== "string" || !c.id) return null;
    let p = DATA.profiles.find(x => x.childId === c.id) || DATA.profiles.find(x => !x.childId && norm(x.name) === norm(c.name));
    if (!p) { p = { id: "p" + Date.now().toString(36) + Math.floor(Math.random() * 1e4), name: String(c.name || "Bé").trim().slice(0, 20), av: c.av || AVATARS[0], done: {}, bot: 0, wins: 0, games: 0, created: Date.now() }; DATA.profiles.push(p); }
    p.childId = c.id.slice(0, 40);
    if (c.name) p.name = String(c.name).trim().slice(0, 20) || p.name;
    if (c.av) p.av = String(c.av).slice(0, 8);
    const changed = curId !== p.id; curId = p.id; save();
    if (changed || on("profiles") || on("home")) { G = null; openWorld(true); }
    return p;
  }
  /* at start inside the hub: go straight to the linked child's world (hello follows and fixes anything else) */
  function boot() {
    if (quiet) { ttsOff = true; say = () => {}; }
    if (!childParam) return false;
    const p = DATA.profiles.find(x => x.childId === childParam);
    if (p) { curId = p.id; saveLocal(); openWorld(true); }
    return true;
  }
  function pause() { if (G) { G = null; openWorld(true); } return { paused: true }; }
  function summary() {
    return DATA.profiles.map(p => ({ id: p.id, name: p.name, av: p.av, done: Object.keys(p.done || {}).length, total: TOTAL, wins: p.wins || 0, games: p.games || 0,
      minutesToday: Math.round(((p.day === today() ? p.daySec : 0) || 0) / 60), minutesTotal: Math.round(((p.st || {}).sec || 0) / 60) }));
  }
  window.addEventListener("message", e => {
    const m = e.data;
    if (!embedded || !m || m.target !== "conhi" || e.source !== window.parent) return;
    const reply = (type, data) => e.source.postMessage({ source: "conhi", type, id: m.id, data }, e.origin === "null" ? "*" : e.origin);
    if (m.cmd === "progress") reply("progress", summary());
    if (!hub) return;
    if (m.cmd === "hello" && !quiet) { const p = linkChild(m.child); reply("hello", p ? summaryOf(p) : null); }
    if (m.cmd === "summary") { const p = me(); reply("summary", m.all ? DATA.profiles.filter(x => x.childId).map(summaryOf) : p && p.childId ? summaryOf(p) : null); }
    if (m.cmd === "pause") reply("pause", pause());
  });
  return { emit, summary, summaryOf, linkChild, boot, embedded, hub, quiet };
})();
