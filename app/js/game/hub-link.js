"use strict";
/* ================= the way over to Nhà Học Nhí =================
   On its own, the game shows a home-screen button that explains the hub and opens it, so a family can move
   to the one app that holds every game. Inside the hub (an iframe) there is nothing to move to: no button. */
const HubLink = (() => {
  const url = typeof HUB !== "undefined" && HUB.url ? new URL(HUB.url, location.href).href : "";
  const inside = (typeof Bridge !== "undefined" && Bridge.embedded) || window.parent !== window;
  const btn = $("hubBtn");
  if (!url || inside) { btn.hidden = true; return { url, shown: false }; }
  const close = () => $("hubMove").classList.remove("on");
  btn.onclick = () => {
    if (typeof sfx !== "undefined" && sfx.tap) sfx.tap();
    const ios = /iphone|ipad|macintosh/i.test(navigator.userAgent) && "ontouchend" in document;
    if (ios) $("hubInstallStep").innerHTML = "Ở trang mới, chạm nút <b>Chia sẻ</b> rồi chọn <b>“Thêm vào MH chính”</b>.";
    $("hubMove").classList.add("on");
  };
  $("hubLater").onclick = close;
  /* an installed app opens the hub in the browser, where it can be installed in turn */
  $("hubGo").onclick = () => { close(); const w = window.open(url, "_blank", "noopener"); if (!w) location.href = url; };
  return { url, shown: true };
})();
