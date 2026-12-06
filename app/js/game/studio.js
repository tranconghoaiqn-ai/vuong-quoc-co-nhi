"use strict";
/* ================= recording studio: a parent records their own voice for the praise lines =================
   Clips are kept in IndexedDB on this device and play instead of the machine voice for the same sentence. */
const Studio = (() => {
  const DB = "coNhi-voice", STORE = "clips";
  let dbp = null, rec = null, recId = null, chunks = [];
  function db() {
    if (dbp) return dbp;
    dbp = new Promise((res, rej) => {
      try {
        const r = indexedDB.open(DB, 1);
        r.onupgradeneeded = () => r.result.createObjectStore(STORE);
        r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
      } catch (e) { rej(e); }
    });
    return dbp;
  }
  const tx2 = (mode, fn) => db().then(d => new Promise((res, rej) => { const t = d.transaction(STORE, mode), st = t.objectStore(STORE), out = fn(st); t.oncomplete = () => res(out && out.result); t.onerror = () => rej(t.error); }));
  function load() {
    return tx2("readonly", st => { const keys = st.getAllKeys(), vals = st.getAll(); return { get result() { return [keys.result, vals.result]; } }; })
      .then(([keys, vals]) => { keys.forEach((k, i) => { const old = CLIPS.own.get(k); if (old) URL.revokeObjectURL(old); CLIPS.own.set(k, URL.createObjectURL(vals[i])); }); voiceNote(); })
      .catch(() => {});
  }
  function put(id, blob) { return tx2("readwrite", st => { st.put(blob, id); }).then(() => { const old = CLIPS.own.get(id); if (old) URL.revokeObjectURL(old); CLIPS.own.set(id, URL.createObjectURL(blob)); }); }
  function del(id) { return tx2("readwrite", st => { st.delete(id); }).then(() => { const old = CLIPS.own.get(id); if (old) URL.revokeObjectURL(old); CLIPS.own.delete(id); }); }
  /* the praise lines, cut into the same sentences the player looks up */
  function lines() {
    const pool = [].concat(T.praise, T.captured, T.win, T.right, T.botWow, [T.mateWin, T.promo, T.landDone, T.botLost, TD.goalDone]);
    const langs = S().lang === "both" ? ["vi", "en"] : [ui()], seen = new Set(), out = [];
    for (const l of langs) for (const o of pool) for (const sg of VoiceLines.segments([[l, o[l]]])) if (!seen.has(sg.id)) { seen.add(sg.id); out.push(sg); }
    return out;
  }
  function note(t) { $("studioNote").textContent = t; }
  function render() {
    const box = $("studioList"); box.textContent = "";
    for (const sg of lines()) {
      const row = el("div", "studio-row"), has = CLIPS.own.has(sg.id);
      row.append(el("span", "studio-text", sg.text));
      const play = el("button", "plain-btn", "▶"); play.type = "button"; play.disabled = !has; play.setAttribute("aria-label", "Nghe / Play");
      play.onclick = () => { const a = new Audio(CLIPS.own.get(sg.id)); a.play().catch(() => {}); };
      const recB = el("button", "plain-btn" + (recId === sg.id ? " danger" : ""), recId === sg.id ? "⏹" : "🔴"); recB.type = "button"; recB.setAttribute("aria-label", "Thu / Record");
      recB.onclick = () => (recId === sg.id ? stop() : start(sg.id));
      const rm = el("button", "plain-btn danger", "🗑"); rm.type = "button"; rm.disabled = !has; rm.setAttribute("aria-label", "Xóa / Delete");
      rm.onclick = () => del(sg.id).then(render);
      row.append(play, recB, rm); box.append(row);
    }
  }
  async function start(id) {
    if (rec) stop();
    if (!navigator.mediaDevices || !window.MediaRecorder) return note("Máy này không thu âm được. · Recording is not supported here.");
    let stream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (e) { return note("Chưa được phép dùng micro. · Microphone permission was not given."); }
    chunks = []; recId = id;
    rec = new MediaRecorder(stream);
    rec.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
    rec.onstop = () => {
      stream.getTracks().forEach(t => t.stop());
      const blob = new Blob(chunks, { type: rec.mimeType || "audio/webm" }), done = recId; rec = null; recId = null;
      if (blob.size > 1000) put(done, blob).then(() => { note("Đã lưu. · Saved."); render(); }, () => { note("Không lưu được. · Could not save."); render(); });
      else render();
    };
    rec.start(); note("Đang thu… · Recording…"); render();
    setTimeout(() => { if (recId === id) stop(); }, 8000);
  }
  function stop() { if (rec && rec.state !== "inactive") rec.stop(); }
  function open() { hush(); note(""); render(); $("studio").classList.add("on"); }
  $("openStudio").onclick = open;
  $("closeStudio").onclick = () => { stop(); $("studio").classList.remove("on"); };
  if (window.indexedDB) load();
  return { open, load, lines };
})();
