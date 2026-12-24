/* Service worker: keeps the whole game on the device so it opens and plays without a network.
   tools/stamp.mjs rewrites BUILD and FILES; do not edit them by hand. */
const BUILD = "010aaab10e";
const FILES = ["./","art/cu-vui.svg","art/cu.svg","art/dong-co.svg","art/logo-conhi.svg","art/may.svg","art/rong.svg","audio/clips.json","css/app.css","css/kid-art.css","css/table.css","css/ui-kit.css","fonts/baloo2-latin-ext.woff2","fonts/baloo2-latin.woff2","fonts/baloo2-vietnamese.woff2","fonts/fonts.css","icons/apple-touch-icon.png","icons/favicon-32.png","icons/icon-192.png","icons/icon-512.png","icons/icon-maskable-512.png","index.html","js/config.js","js/core/chess.js","js/core/cloud-sync.js","js/core/engine-worker.js","js/core/engine.js","js/core/levels.js","js/core/profile-io.js","js/core/review.js","js/core/tactics.js","js/core/vocab.js","js/core/voice-lines.js","js/game/account.js","js/game/backup.js","js/game/board3d.js","js/game/bridge.js","js/game/buttons.js","js/game/cloud.js","js/game/coach.js","js/game/cpu.js","js/game/duo.js","js/game/garden.js","js/game/gatekey.js","js/game/helpers.js","js/game/hub-link.js","js/game/parent.js","js/game/play.js","js/game/playtime.js","js/game/pwa.js","js/game/replay.js","js/game/screens.js","js/game/start.js","js/game/stickers.js","js/game/storage.js","js/game/studio.js","js/game/table.js","js/game/tactics.js","js/game/text.js","js/game/voice.js","js/vendor/supabase.min.js","js/vendor/three.min.js","manifest.webmanifest"];
const SHELL = "conhi-shell-" + BUILD, AUDIO = "conhi-audio";

self.addEventListener("install", e => {
  e.waitUntil(caches.open(SHELL).then(c => c.addAll(FILES.map(f => new Request(f, { cache: "reload" })))));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("conhi-shell-") && k !== SHELL).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("message", e => { if (e.data === "skipWaiting") self.skipWaiting(); });
self.addEventListener("fetch", e => {
  const req = e.request; if (req.method !== "GET") return;
  const url = new URL(req.url); if (url.origin !== location.origin) return;
  /* recorded voice clips: installed with the app, or kept after the first play */
  if (url.pathname.includes("/audio/") && !url.pathname.endsWith(".json")) {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => { if (r.ok) { const cp = r.clone(); caches.open(AUDIO).then(c => c.put(req, cp)); } return r; })));
    return;
  }
  /* clips.json: fresh when online, cached copy when not */
  if (url.pathname.endsWith("/audio/clips.json")) {
    e.respondWith(fetch(req).then(r => { const cp = r.clone(); caches.open(AUDIO).then(c => c.put(req, cp)); return r; }).catch(() => caches.match(req)));
    return;
  }
  /* everything else: the copy installed with this version */
  e.respondWith(caches.match(req, { ignoreSearch: req.mode === "navigate" }).then(hit => hit || (req.mode === "navigate" ? caches.match("./index.html") : null)).then(hit => hit || fetch(req)));
});
