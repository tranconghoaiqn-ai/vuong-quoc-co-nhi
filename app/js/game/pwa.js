"use strict";
/* ================= installable app: offline cache, install button, updates, screen kept awake ================= */
const Pwa = (() => {
  let deferred = null, waiting = null;
  const standalone = () => matchMedia("(display-mode: standalone), (display-mode: fullscreen)").matches || navigator.standalone === true;
  function installNote() {
    const n = $("installNote"); if (!n) return;
    $("installBtn").hidden = !deferred;
    if (standalone()) n.textContent = "Game đang chạy như ứng dụng đã cài, chơi được cả khi không có mạng. · Running as an installed app, works offline.";
    else if (deferred) n.textContent = "Cài game thành ứng dụng: có biểu tượng riêng, mở toàn màn hình và chơi không cần mạng. · Install for its own icon, full screen and offline play.";
    else if (/android/i.test(navigator.userAgent)) n.textContent = "Trên máy tính bảng: mở menu ⋮ của Chrome hoặc ≡ của Samsung Internet, chọn “Thêm vào màn hình chính”. · Android: browser menu, then Add to Home screen.";
    else if (/iphone|ipad|macintosh/i.test(navigator.userAgent) && "ontouchend" in document) n.textContent = "Trên iPad: chạm nút Chia sẻ rồi chọn “Thêm vào MH chính”. · iPad: Share, then Add to Home Screen.";
    else n.textContent = "Trên máy tính: bấm biểu tượng cài đặt ở cuối thanh địa chỉ của Chrome hoặc Edge. · Desktop: use the install icon in the address bar.";
    $("appVersion").textContent = "Phiên bản · Version " + APP.version + " (" + APP.build + ")";
  }
  window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); deferred = e; installNote(); });
  window.addEventListener("appinstalled", () => { deferred = null; installNote(); });
  $("installBtn").onclick = async () => { if (!deferred) return; deferred.prompt(); try { await deferred.userChoice; } catch (e) {} deferred = null; installNote(); };

  /* a new version goes live by itself when nobody is in the middle of a level: on the home screen,
     or while the app is in the background; otherwise the button waits on the home screen */
  const idle = () => on("home") || document.visibilityState === "hidden";
  function apply() { if (waiting && idle()) waiting.postMessage("skipWaiting"); }
  function offerUpdate(w) { waiting = w; $("updateBtn").hidden = false; apply(); }
  document.addEventListener("visibilitychange", apply);
  new MutationObserver(apply).observe($("home"), { attributes: true, attributeFilter: ["class"] });
  $("updateBtn").onclick = () => { if (waiting) waiting.postMessage("skipWaiting"); else location.reload(); };
  if ("serviceWorker" in navigator && location.protocol !== "file:" && !window.claude) {
    let reloading = false;
    navigator.serviceWorker.addEventListener("controllerchange", () => { if (!reloading && waiting) { reloading = true; location.reload(); } });
    navigator.serviceWorker.register("sw.js").then(reg => {
      if (reg.waiting && navigator.serviceWorker.controller) offerUpdate(reg.waiting);
      reg.addEventListener("updatefound", () => {
        const w = reg.installing; if (!w) return;
        w.addEventListener("statechange", () => { if (w.state === "installed" && navigator.serviceWorker.controller) offerUpdate(w); });
      });
      setInterval(() => reg.update().catch(() => {}), 6 * 3600 * 1000);
      /* coming back to the app (a tablet left open for days) looks for a new version too */
      document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") reg.update().catch(() => {}); });
    }).catch(() => {});
  }
  /* keep saved progress from being cleared when the device runs low on space */
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persisted().then(p => p || navigator.storage.persist()).catch(() => {}); } catch (e) {}

  /* the screen stays on while a game is open */
  let lock = null;
  async function wake() {
    const want = on("game") && document.visibilityState === "visible";
    try {
      if (want && !lock && navigator.wakeLock) { lock = await navigator.wakeLock.request("screen"); lock.addEventListener("release", () => { lock = null; }); }
      else if (!want && lock) { await lock.release(); lock = null; }
    } catch (e) { lock = null; }
  }
  document.addEventListener("visibilitychange", wake);
  new MutationObserver(wake).observe($("game"), { attributes: true, attributeFilter: ["class"] });
  return { installNote, standalone };
})();
