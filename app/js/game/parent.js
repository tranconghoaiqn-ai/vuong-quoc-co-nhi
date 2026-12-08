"use strict";
/* ================= parent corner: maths gate, settings, report ================= */
let gateAns = 0, gateTyped = "", gateThen = null;
/* the gate opens the parent corner, or whatever a grown-up step asked for (adding a child) */
function passGate() { $("gate").classList.remove("on"); const f = gateThen || openParent; gateThen = null; f(); }
function askParent(then) { gateThen = then; openGate(); }
function openGate() {
  const a = 3 + Math.floor(Math.random() * 7), b = 3 + Math.floor(Math.random() * 7);
  gateAns = a * b; gateTyped = ""; $("gateQ").textContent = a + " × " + b + " = ?"; $("gateIn").textContent = "";
  $("gate").classList.add("on");
}
$("gear").onclick = () => openGate();
$("gatePad").addEventListener("click", e => {
  const k = e.target.dataset.k; if (!k) return;
  if (k === "x") { $("gate").classList.remove("on"); gateThen = null; return; }
  if (k === "del") gateTyped = gateTyped.slice(0, -1);
  else if (k === "ok") { if (Number(gateTyped) === gateAns) passGate(); else openGate(); return; }
  else if (gateTyped.length < 3) gateTyped += k;
  $("gateIn").textContent = gateTyped;
});
$("gateClose").onclick = () => { $("gate").classList.remove("on"); gateThen = null; };
function report(p) {
  const s = stat(p), pct = (a, b) => (b > 0 ? Math.round(100 * Math.min(1, a / b)) : null);
  return [["Khả năng tập trung · Focus", pct(s.finished, s.started), "số màn chơi tới cùng / số màn đã mở"],
    ["Tư duy không gian · Spatial thinking", pct(s.par, s.pmoves), "số nước ít nhất / số nước bé đã đi"],
    ["Trí nhớ ngắn hạn · Short-term memory", pct(s.moves, s.moves + s.wrong), "số lần chạm đúng luật / tổng số lần chạm"],
    ["Sự kiên nhẫn · Patience", s.fails ? pct(s.comebacks, s.fails) : null, "số lần thử lại và thắng / số lần chưa qua"]];
}
function openParent() {
  hush();
  $("lang-" + S().lang).checked = true;
  $("opt-voice").checked = S().voice; $("opt-claude").checked = S().claudeVoice !== false; $("opt-sound").checked = S().sound; $("opt-unlock").checked = S().unlock;
  $("opt-words").checked = S().words; $("opt-limit").value = String(S().limit); $("opt-bedOn").checked = S().bedOn; $("opt-bed").value = S().bed;
  $("opt-clips").checked = S().clips !== false; $("opt-spin").checked = S().duoSpin !== false;
  voiceNote(); Pwa.installNote();
  $("syncNote").textContent = docRef && cloudOK
    ? "Hồ sơ được lưu vào tài khoản Claude của bạn và dùng chung giữa các thiết bị. · Profiles are saved to your Claude account and shared across your devices."
    : "Hồ sơ đang chỉ lưu trên thiết bị này. Dùng mục Sao lưu bên dưới để chuyển sang máy khác. · Profiles are saved on this device only. Use Backup below to move them.";
  $("moreTime").style.display = lockReason() ? "" : "none";
  const box = $("profAdmin"); box.textContent = "";
  for (const p of DATA.profiles) {
    const blk = el("div", "rep"), row = el("div", "admin-row"), s = stat(p);
    row.append(el("strong", "", p.av + " " + p.name + " · ⭐ " + Object.keys(p.done || {}).length + "/" + TOTAL + " · 🏆 " + (p.wins || 0) + "/" + (p.games || 0) + " · ⏱ " + Math.round(s.sec / 60) + " phút (hôm nay " + Math.round(usedToday(p) / 60) + ")"));
    const del = el("button", "plain-btn danger", "Xóa · Delete"); del.type = "button";
    del.onclick = () => {
      if (del.dataset.sure) { DATA.profiles = DATA.profiles.filter(x => x.id !== p.id); DATA.deleted = Object.assign({}, DATA.deleted, { [p.id]: Date.now() }); if (curId === p.id) curId = null; save(); blk.remove(); }
      else { del.dataset.sure = "1"; del.textContent = "Bấm lần nữa để xóa · Tap again"; }
    };
    row.append(del); blk.append(row);
    for (const [name, v, how] of report(p)) {
      const r = el("div", "bar-row"), bar = el("div", "bar"), fill = el("div", "fill");
      fill.style.width = (v === null ? 0 : v) + "%"; bar.append(fill);
      r.append(el("span", "bar-name", name), bar, el("span", "bar-val", v === null ? "chưa đủ dữ liệu" : v + "%"));
      blk.append(r, el("p", "how", how));
    }
    const det = el("details", "diary"), sum = el("summary", "", "Nhật ký chi tiết · Detailed diary"); det.append(sum);
    const days = Object.keys(p.log || {}).slice(-7).reverse();
    if (!days.length) det.append(el("p", "", "Chưa có ngày chơi nào được ghi. · No play days recorded yet."));
    for (const k of days) {
      const d = p.log[k], acc = d.moves + d.wrong > 0 ? Math.round(100 * d.moves / (d.moves + d.wrong)) + "%" : "–", [y, mo, da] = k.split("-");
      det.append(el("p", "", da + "/" + mo + ": " + Math.round(d.sec / 60) + " phút · qua " + d.done + " màn · chưa qua " + d.fails + " lần · " + d.hints + " gợi ý · chạm đúng " + acc + (d.games ? " · thắng bot " + d.wins + "/" + d.games : "") + (d.duo ? " · " + d.duo + " ván hai người" : "")));
    }
    const stuck = Object.keys(p.lv || {}).filter(k => k[0] !== "c" && !p.done[k] && p.lv[k].fails >= 3);
    det.append(el("p", "strongp", stuck.length ? "Bé đang kẹt ở: " + stuck.map(k => keyName(k) + " (" + p.lv[k].fails + " lần)").join("; ") : "Hiện bé không kẹt ở màn nào."));
    LANDS.forEach((L, li) => {
      let f = 0, h = 0, t = 0; L.levels.forEach((_, i) => { const l = (p.lv || {})[li + "-" + i]; if (l) { f += l.fails; h += l.hints; t += l.tries; } });
      if (t) det.append(el("p", "", L.name.vi + ": " + landDone(p, li) + "/" + L.levels.length + " màn · " + t + " lượt chơi · " + f + " lần chưa qua · " + h + " gợi ý"));
    });
    TACTICS.forEach((t, k) => {
      let n = 0, tr = 0, h = 0; t.p.forEach((_, i) => { if (p.done["t" + k + "-" + i]) n++; const l = (p.lv || {})["t" + k + "-" + i]; if (l) { tr += l.tries; h += l.hints; } });
      if (tr) det.append(el("p", "", "Chiến thuật · " + t.name.vi + ": " + n + "/" + t.p.length + " bài · " + tr + " lượt · " + h + " gợi ý"));
    });
    const cpu = Object.keys(p.cpu || {}).sort();
    if (cpu.length) det.append(el("p", "", "Đấu với máy (thắng/thua/hòa): " + cpu.map(k => { const [b, i] = k.split("-"), r = p.cpu[k]; return (b === "mini" ? "5×5" : "8×8") + " cấp " + (Number(i) + 1) + ": " + r.w + "/" + r.l + "/" + r.d; }).join(" · ")));
    const c = coachPick(p); det.append(el("p", "strongp", "Rồng Nhỏ sẽ gợi ý tiếp: " + keyName(c.li + "-" + c.i) + (c.ease ? " (ôn lại vì màn kế tiếp đang khó)" : "")));
    blk.append(det); box.append(blk);
  }
  if (!DATA.profiles.length) box.textContent = "Chưa có hồ sơ nào. · No profiles yet.";
  $("parent").classList.add("on");
}
for (const r of document.querySelectorAll('input[name="lang"]')) r.onchange = () => { S().lang = r.value; save(); refreshText(); };
$("opt-voice").onchange = e => { S().voice = e.target.checked; save(); if (!S().voice) hush(); };
$("opt-claude").onchange = e => { S().claudeVoice = e.target.checked; save(); hush(); voiceNote(); };
$("opt-clips").onchange = e => { S().clips = e.target.checked; save(); hush(); voiceNote(); };
$("opt-sound").onchange = e => { S().sound = e.target.checked; save(); };
$("opt-unlock").onchange = e => { S().unlock = e.target.checked; save(); };
$("opt-words").onchange = e => { S().words = e.target.checked; save(); };
$("opt-limit").onchange = e => { S().limit = Number(e.target.value); save(); };
$("opt-bedOn").onchange = e => { S().bedOn = e.target.checked; save(); };
$("opt-bed").onchange = e => { if (e.target.value) { S().bed = e.target.value; save(); } };
$("moreTime").onclick = () => { graceUntil = Date.now() + 10 * 60000; $("moreTime").style.display = "none"; };
$("testVoice").onclick = () => say(T.hello(me() ? me().name : "bạn"));
$("closeParent").onclick = () => {
  $("parent").classList.remove("on"); hush();
  if (checkLock()) return;
  if (on("home")) return;
  if (on("profiles") || !me()) openProfiles(true);
  else if (on("world") || !G && on("game")) openWorld(true); else if (on("land")) openLand(curLand); else if (on("arena")) openArena(); else if (on("duo")) openDuo();
  else if (on("game") && lastMsg) say(lastMsg);
};

