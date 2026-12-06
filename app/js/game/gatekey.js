"use strict";
/* ================= parent corner lock with the device's fingerprint, face or PIN =================
   A local WebAuthn credential on this device only: the browser asks the device to verify the adult, the game
   never sees the fingerprint or face. Works offline. The maths question stays as the other way in. */
const GateKey = (() => {
  const KEY = "coNhi.gateKey";
  const b64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const unb64 = s => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
  const rnd = n => crypto.getRandomValues(new Uint8Array(n));
  let ok = false;
  const stored = () => { try { return localStorage.getItem(KEY); } catch (e) { return null; } };
  async function check() {
    try { ok = !!(window.PublicKeyCredential && window.isSecureContext && await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()); } catch (e) { ok = false; }
    $("bioRow").hidden = !ok; $("opt-bio").checked = !!stored();
  }
  async function enable() {
    const cred = await navigator.credentials.create({ publicKey: {
      rp: { name: "Cờ Nhí" }, challenge: rnd(32),
      user: { id: rnd(16), name: "ba-me", displayName: "Ba mẹ · Cờ Nhí" },
      pubKeyCredParams: [{ type: "public-key", alg: -7 }, { type: "public-key", alg: -257 }],
      authenticatorSelection: { authenticatorAttachment: "platform", userVerification: "required", residentKey: "discouraged" },
      timeout: 60000 } });
    localStorage.setItem(KEY, b64(cred.rawId));
  }
  /* true when the device confirmed the adult */
  async function unlock() {
    const id = stored(); if (!id) return false;
    try {
      await navigator.credentials.get({ publicKey: { challenge: rnd(32), allowCredentials: [{ type: "public-key", id: unb64(id) }], userVerification: "required", timeout: 60000 } });
      return true;
    } catch (e) { return false; }
  }
  $("opt-bio").onchange = async e => {
    if (e.target.checked) { try { await enable(); } catch (err) { e.target.checked = false; } }
    else try { localStorage.removeItem(KEY); } catch (err) {}
  };
  $("gateBio").onclick = async () => { if (await unlock()) { $("gate").classList.remove("on"); openParent(); } };
  /* the gear opens the maths gate; with a key set, the device prompt comes up at once */
  const og = openGate;
  openGate = function () {
    const fresh = !$("gate").classList.contains("on");
    og(); $("gateBio").hidden = !(ok && stored());
    if (fresh && ok && stored() && !openGate.busy) { openGate.busy = true; unlock().then(y => { openGate.busy = false; if (y && $("gate").classList.contains("on")) { $("gate").classList.remove("on"); openParent(); } }); }
  };
  $("gear").onclick = () => openGate();
  check();
  return { check, enable, unlock, get available() { return ok; } };
})();
