"use strict";
/* ================= family account panel in the parent corner ================= */
(() => {
  const box = $("acct");
  if (!Cloud.enabled) { box.hidden = true; return; }
  let note = "", bad = false;
  const hhmm = t => { const d = new Date(t); return d.getHours() + ":" + String(d.getMinutes()).padStart(2, "0"); };
  function render() {
    const u = Cloud.user, st = Cloud.status;
    $("acctOut").hidden = !!u;
    $("acctPk").hidden = !Cloud.passkeyOk(); $("acctPkAdd").hidden = !u || !Cloud.passkeyOk() || Cloud.hasPasskeyHere(); $("acctIn2").hidden = !u || Cloud.recovering; $("acctNew").hidden = !(u && Cloud.recovering);
    let line = note;
    if (!line) {
      if (!u) line = "Chưa đăng nhập. Tiến độ đang chỉ lưu trên máy này. · Not signed in.";
      else if (Cloud.recovering) line = "Hãy đặt mật khẩu mới. · Choose a new password.";
      else line = "Đã đăng nhập: " + u.email + " · " + ({ syncing: "đang đồng bộ… · syncing…", ok: "đã đồng bộ lúc " + hhmm(Cloud.lastSync) + " · synced", offline: "không có mạng, sẽ đồng bộ khi có mạng · offline", error: "chưa đồng bộ được, sẽ thử lại · sync failed, will retry" }[st] || "");
    }
    $("acctState").textContent = line; $("acctState").classList.toggle("bad", bad);
    $("syncNote").textContent = u ? "Hồ sơ được đồng bộ qua tài khoản gia đình " + u.email + ". · Profiles sync through the family account." : $("syncNote").textContent;
  }
  function say2(t, isBad) { note = t; bad = !!isBad; render(); clearTimeout(say2.t); say2.t = setTimeout(() => { note = ""; bad = false; render(); }, 8000); }
  async function run(btn, fn) {
    const all = box.querySelectorAll("button"); all.forEach(b => (b.disabled = true));
    try { await fn(); } catch (e) { say2(e.message, true); } finally { all.forEach(b => (b.disabled = false)); }
  }
  const creds = () => {
    const email = $("acctEmail").value.trim(), pass = $("acctPass").value;
    if (!/^\S+@\S+\.\S+$/.test(email)) throw new Error("Hãy nhập email đúng. · Please type a valid email.");
    return [email, pass];
  };
  $("acctIn").onclick = () => run(null, async () => { const [e, p] = creds(); await Cloud.signIn(e, p); $("acctPass").value = ""; say2("Đăng nhập xong, đang đồng bộ… · Signed in."); });
  $("acctPk").onclick = () => run(null, async () => { await Cloud.signInPasskey(); say2("Đăng nhập xong, đang đồng bộ… · Signed in."); });
  $("acctPkAdd").onclick = () => run(null, async () => { await Cloud.registerPasskey(); say2("Đã bật. Lần sau đăng nhập bằng vân tay / khuôn mặt. · Done: next time sign in with fingerprint or face."); });
  $("acctUp").onclick = () => run(null, async () => {
    const [e, p] = creds(); const mail = await Cloud.signUp(e, p); $("acctPass").value = "";
    say2(mail ? "Đã gửi thư xác nhận tới " + e + ". Mở thư, bấm link xác nhận, rồi quay lại đây đăng nhập. · Check your email to confirm." : "Đã tạo tài khoản. · Account created.");
  });
  $("acctForgot").onclick = () => run(null, async () => {
    const email = $("acctEmail").value.trim(); if (!email) throw new Error("Nhập email trước nhé. · Type your email first.");
    await Cloud.resetPassword(email); say2("Đã gửi thư đặt lại mật khẩu. Mở link trong thư trên máy này. · Reset email sent.");
  });
  $("acctSetPass").onclick = () => run(null, async () => { await Cloud.setPassword($("acctNewPass").value); $("acctNewPass").value = ""; say2("Đã đổi mật khẩu. · Password changed."); });
  $("acctSync").onclick = () => run(null, () => Cloud.sync());
  $("acctOutBtn").onclick = () => run(null, async () => { await Cloud.signOut(); say2("Đã đăng xuất. Hồ sơ vẫn còn trên máy này. · Signed out; profiles stay on this device."); });
  $("acctDel").onclick = () => {
    const b = $("acctDel");
    if (!b.dataset.sure) { b.dataset.sure = "1"; b.textContent = "Bấm lần nữa để xoá · Tap again"; setTimeout(() => { delete b.dataset.sure; b.textContent = "Xoá dữ liệu trên mây · Delete cloud data"; }, 4000); return; }
    run(null, async () => { await Cloud.deleteCloud(); say2("Đã xoá bản trên mây và đăng xuất. Hồ sơ trên máy này vẫn còn. · Cloud copy deleted."); });
  };
  Cloud.onChange(render);
  const op = openParent;
  openParent = function () { op(); render(); };
  render();
})();
