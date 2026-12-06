"use strict";
/* ================= family account and cloud sync (Supabase) =================
   One parent account per family, no accounts for children. The whole saved data (profiles, progress, settings)
   is one row in public.family_state, readable and writable only by its owner (row level security).
   The game keeps working offline from localStorage and syncs when it can. */
const Cloud = (() => {
  const on1 = !!(CLOUD.url && CLOUD.key && window.supabase);
  let sb = null, user = null, rev = 0, status = on1 ? "out" : "off", lastSync = 0, timer = 0, running = null, again = false, recovering = false;
  const listeners = [];
  const emit = () => listeners.forEach(f => { try { f(); } catch (e) {} });
  function setStatus(s) { status = s; emit(); }

  /* the database calls, in the shape CloudSync.syncOnce expects */
  const api = {
    async get() {
      const r = await sb.from("family_state").select("data, rev").eq("user_id", user.id).maybeSingle();
      if (r.error) throw r.error; return r.data;
    },
    async insert(data) {
      const r = await sb.from("family_state").insert({ user_id: user.id, data, rev: 1 }).select("rev").maybeSingle();
      if (r.error) { if (r.error.code === "23505") return 0; throw r.error; } return r.data ? r.data.rev : 0;
    },
    async update(data, old) {
      const r = await sb.from("family_state").update({ data, rev: old + 1 }).eq("user_id", user.id).eq("rev", old).select("rev").maybeSingle();
      if (r.error) throw r.error; return r.data ? r.data.rev : 0;
    }
  };

  function applyMerged(d) {
    const keepCur = curId;
    DATA = Object.assign({}, d, { settings: Object.assign({}, DEF, d.settings || {}) });
    curId = DATA.profiles.some(p => p.id === keepCur) ? keepCur : null;
    saveLocal(); refreshText();
    if (on("profiles")) openProfiles(true); else if (on("world")) openWorld(true);
  }
  async function sync() {
    if (!user) return;
    if (running) { again = true; return running; }
    if (!navigator.onLine) { setStatus("offline"); return; }
    setStatus("syncing");
    running = (async () => {
      try {
        const r = await CloudSync.syncOnce(api, DATA);
        rev = r.rev; lastSync = Date.now();
        if (r.changedLocal) applyMerged(r.data);
        setStatus("ok");
      } catch (e) { setStatus(navigator.onLine ? "error" : "offline"); }
    })();
    await running; running = null;
    if (again) { again = false; return sync(); }
  }
  /* called by save(): sync a few seconds after the last change */
  function dirty() { if (!user) return; clearTimeout(timer); timer = setTimeout(sync, 4000); }

  const redirect = () => location.origin + location.pathname;
  const msg = e => {
    const m = String((e && (e.message || e.error_description)) || e || "");
    if (/invalid login/i.test(m)) return "Sai email hoặc mật khẩu. · Wrong email or password.";
    if (/not confirmed/i.test(m)) return "Email chưa được xác nhận. Hãy mở thư Supabase gửi và bấm vào link xác nhận. · Please confirm your email first.";
    if (/already registered|already exists/i.test(m)) return "Email này đã có tài khoản, hãy đăng nhập. · This email already has an account.";
    if (/password/i.test(m) && /6|characters|weak/i.test(m)) return "Mật khẩu cần ít nhất 8 ký tự. · Password needs at least 8 characters.";
    if (/rate|seconds/i.test(m)) return "Thử lại sau ít phút nhé. · Please try again in a minute.";
    if (/fetch|network/i.test(m)) return "Không có mạng. · No connection.";
    return m || "Có lỗi, thử lại nhé. · Something went wrong.";
  };
  async function signIn(email, password) {
    const r = await sb.auth.signInWithPassword({ email, password });
    if (r.error) throw new Error(msg(r.error));
  }
  async function signUp(email, password) {
    if (password.length < 8) throw new Error(msg("password 6 characters"));
    const r = await sb.auth.signUp({ email, password, options: { emailRedirectTo: redirect() } });
    if (r.error) throw new Error(msg(r.error));
    return !r.data.session;   /* true: a confirmation email was sent */
  }
  async function resetPassword(email) {
    const r = await sb.auth.resetPasswordForEmail(email, { redirectTo: redirect() });
    if (r.error) throw new Error(msg(r.error));
  }
  async function setPassword(password) {
    if (password.length < 8) throw new Error(msg("password 6 characters"));
    const r = await sb.auth.updateUser({ password });
    if (r.error) throw new Error(msg(r.error));
    recovering = false; emit();
  }
  /* passkeys: fingerprint, face or device PIN instead of the password (Supabase passkeys, experimental) */
  const passkeyOk = () => !!(window.PublicKeyCredential && window.isSecureContext);
  const PK_FLAG = "coNhi.passkey";
  const hasPasskeyHere = () => { try { return localStorage.getItem(PK_FLAG) === "1"; } catch (e) { return false; } };
  const pkMsg = e => {
    const m = String((e && (e.code || e.error_code || e.message || e.name)) || e || "");
    if (/disabled/i.test(m)) return "Đăng nhập bằng vân tay/khuôn mặt chưa được bật trên Supabase. · Passkeys are not enabled on the server.";
    if (/NotAllowed|cancel|abort/i.test(m)) return "Đã huỷ. · Cancelled.";
    if (/not_found|not found/i.test(m)) return "Máy này chưa bật vân tay/khuôn mặt cho tài khoản. Hãy đăng nhập bằng email trước. · No passkey for this device yet.";
    if (/credential_exists|exists/i.test(m)) return "Máy này đã bật rồi. · Already set up on this device.";
    return msg(e);
  };
  async function signInPasskey() {
    const r = await sb.auth.signInWithPasskey();
    if (r.error) throw new Error(pkMsg(r.error));
    try { localStorage.setItem(PK_FLAG, "1"); } catch (e) {}
  }
  async function registerPasskey() {
    const r = await sb.auth.registerPasskey();
    if (r.error && !/exists/i.test(String(r.error.code || r.error.message))) throw new Error(pkMsg(r.error));
    try { localStorage.setItem(PK_FLAG, "1"); } catch (e) {}
  }
  /* signing out keeps the profiles on this device; the cloud copy stays for the other devices */
  async function signOut() { await sb.auth.signOut(); }
  async function deleteCloud() {
    if (!user) return;
    const r = await sb.from("family_state").delete().eq("user_id", user.id);
    if (r.error) throw new Error(msg(r.error));
    rev = 0; await signOut();
  }

  if (on1) {
    sb = window.supabase.createClient(CLOUD.url, CLOUD.key, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: "coNhi.auth", experimental: { passkey: true } } });
    sb.auth.onAuthStateChange((ev, session) => {
      const was = user && user.id;
      user = session ? session.user : null;
      if (ev === "PASSWORD_RECOVERY") { recovering = true; setTimeout(() => { if (typeof openGate === "function") openGate(); }, 300); }
      if (!user) { setStatus("out"); return; }
      if (user.id !== was) { setStatus("syncing"); setTimeout(sync, 0); } else emit();
    });
    window.addEventListener("online", () => sync());
    window.addEventListener("offline", () => { if (user) setStatus("offline"); });
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") sync(); });
    setInterval(() => { if (document.visibilityState === "visible") sync(); }, 120000);
  }
  return {
    get enabled() { return on1; }, get user() { return user; }, get status() { return status; }, get lastSync() { return lastSync; }, get recovering() { return recovering; },
    onChange: f => listeners.push(f), sync, dirty, signInPasskey, registerPasskey, passkeyOk, hasPasskeyHere, signIn, signUp, signOut, resetPassword, setPassword, deleteCloud,
    _api: api, _useApi(a, u) { Object.assign(api, a); user = u; }   /* tests */
  };
})();
