"use strict";
/* Bridge for a host app (the future AI Assistant). The host loads the game in an iframe with ?embed=1 and gets events
   by postMessage: { source: "conhi", type, data }. Types: ready, level-start, level-win, level-fail, duo-end.
   The host may ask { target: "conhi", cmd: "progress" } and gets { source: "conhi", type: "progress", data }.
   Outside an iframe, the same events are fired on window as "conhi:<type>" CustomEvents. */
const Bridge = (() => {
  const params = new URLSearchParams(location.search);
  const embedded = params.get("embed") === "1" && window.parent !== window;
  function emit(type, data) {
    const detail = data || {};
    try { window.dispatchEvent(new CustomEvent("conhi:" + type, { detail })); } catch (e) {}
    if (embedded) try { window.parent.postMessage({ source: "conhi", type, data: detail }, "*"); } catch (e) {}
  }
  function summary() {
    return DATA.profiles.map(p => ({ id: p.id, name: p.name, av: p.av, done: Object.keys(p.done || {}).length, total: TOTAL, wins: p.wins || 0, games: p.games || 0,
      minutesToday: Math.round(((p.day === today() ? p.daySec : 0) || 0) / 60), minutesTotal: Math.round(((p.st || {}).sec || 0) / 60) }));
  }
  window.addEventListener("message", e => {
    const m = e.data;
    if (!embedded || !m || m.target !== "conhi" || e.source !== window.parent) return;
    if (m.cmd === "progress") e.source.postMessage({ source: "conhi", type: "progress", data: summary() }, e.origin === "null" ? "*" : e.origin);
  });
  return { emit, summary, embedded };
})();
