"use strict";
/* ================= 3D world ================= */
const V = (() => {
  let renderer, scene, camera, boardG, markG, hintG, envG, dragon, ray, canvas, cols = 1, rows = 1, ok = false, zoomK = 1;
  const pieces = new Map(), stars = new Map(), balloons = new Map(), tweens = [], clouds = [], sparks = [];
  let selIdx = -1, onTap = null, flipped = false;
  /* table view: two players face to face over a tablet. yaw turns the camera around the board (0 = from white's side),
     roll turns the picture on screen (0 = the player sits at the bottom edge, PI/2 = at the left edge). */
  const view = { table: false, yaw: 0, roll: 0, tilt: .42, faceOwner: false };
  const faceY = side => (view.table && view.faceOwner ? (side === "b" ? Math.PI : 0) : flipped ? Math.PI : 0);
  const COL = { w: { body: 0xfff1d6, acc: 0xffb400, eye: 0x2b2f5b }, b: { body: 0x8a5be0, acc: 0x4a2fa0, eye: 0xffffff } };
  const mat = (color, extra) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: .38, metalness: .02 }, extra || {}));
  const basic = (color, extra) => new THREE.MeshBasicMaterial(Object.assign({ color }, extra || {}));
  const lathe = pts => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), 32);
  const BASE = [[0, 0], [.33, 0], [.36, .04], [.35, .1], [.24, .16]];
  const SHAPE = {
    P: { pts: BASE.concat([[.14, .36], [.19, .42], [0, .45]]), face: [.6, .17, .075] },
    R: { pts: BASE.concat([[.2, .5], [.29, .56], [.29, .76], [0, .76]]), face: [.66, .29, .09] },
    B: { pts: BASE.concat([[.13, .52], [.2, .58], [0, .62]]), face: [.81, .17, .075] },
    N: { pts: BASE.concat([[.19, .3], [0, .32]]), face: [.8, .1, .125] },
    Q: { pts: BASE.concat([[.14, .6], [.25, .7], [.27, .88], [0, .84]]), face: [.79, .265, .09] },
    K: { pts: BASE.concat([[.15, .64], [.26, .74], [.28, .94], [0, .9]]), face: [.84, .275, .09] }
  };
  function add(g, geo, m, x, y, z) { const o = new THREE.Mesh(geo, m); o.position.set(x || 0, y || 0, z || 0); o.castShadow = true; g.add(o); return o; }
  function makePiece(t, side, asleep) {
    const g = new THREE.Group(), c = COL[side], body = mat(c.body), acc = mat(c.acc, { roughness: .25, metalness: .3 }), sh = SHAPE[t];
    add(g, lathe(sh.pts), body);
    add(g, new THREE.TorusGeometry(.3, .035, 8, 28), acc, 0, .11, 0).rotation.x = Math.PI / 2;
    if (t === "P") add(g, new THREE.SphereGeometry(.2, 24, 18), body, 0, .6, 0);
    if (t === "R") for (let k = 0; k < 4; k++) add(g, new THREE.BoxGeometry(.14, .12, .14), acc, Math.cos(k * Math.PI / 2 + Math.PI / 4) * .21, .82, Math.sin(k * Math.PI / 2 + Math.PI / 4) * .21);
    if (t === "B") { add(g, new THREE.SphereGeometry(.19, 24, 18), body, 0, .81, 0).scale.y = 1.3; add(g, new THREE.SphereGeometry(.065, 12, 10), acc, 0, 1.1, 0); }
    if (t === "N") {
      add(g, new THREE.BoxGeometry(.25, .5, .27), body, 0, .52, -.02).rotation.x = .25;
      add(g, new THREE.BoxGeometry(.23, .23, .42), body, 0, .78, .12);
      add(g, new THREE.ConeGeometry(.06, .17, 8), acc, -.08, .97, -.02); add(g, new THREE.ConeGeometry(.06, .17, 8), acc, .08, .97, -.02);
      add(g, new THREE.BoxGeometry(.08, .5, .1), acc, 0, .6, -.18).rotation.x = .25;
    }
    if (t === "Q") { for (let k = 0; k < 6; k++) add(g, new THREE.SphereGeometry(.06, 12, 10), acc, Math.cos(k * Math.PI / 3) * .25, .93, Math.sin(k * Math.PI / 3) * .25); add(g, new THREE.SphereGeometry(.1, 16, 12), acc, 0, .95, 0); }
    if (t === "K") { add(g, new THREE.BoxGeometry(.08, .3, .08), acc, 0, 1.1, 0); add(g, new THREE.BoxGeometry(.24, .08, .08), acc, 0, 1.13, 0); }
    const eye = basic(c.eye), f = sh.face; g.userData.eyes = [];
    for (const sx of [-1, 1]) {
      const e = add(g, new THREE.SphereGeometry(.045, 10, 8), eye, sx * f[2], f[0], f[1]); e.castShadow = false; if (asleep) e.scale.y = .2; else g.userData.eyes.push(e);
      const shine = add(g, new THREE.SphereGeometry(.016, 6, 5), basic(side === "w" ? 0xffffff : 0x2b2f5b), sx * f[2] + .012, f[0] + .015, f[1] + .036); shine.castShadow = false; shine.visible = !asleep;
    }
    for (const sx of [-1, 1]) { const e = add(g, new THREE.SphereGeometry(.04, 8, 6), basic(0xff7d9c), sx * (f[2] + .075), f[0] - .075, f[1] - .02); e.castShadow = false; e.scale.z = .4; }
    const mouth = add(g, new THREE.TorusGeometry(.035, .011, 6, 12, Math.PI), basic(c.eye), 0, f[0] - .06, f[1] + .015); mouth.rotation.z = Math.PI; mouth.castShadow = false;
    g.userData.blink = 2 + Math.random() * 5; g.userData.phase = Math.random() * 6;
    return g;
  }
  function makeDragon() {
    const g = new THREE.Group(), green = mat(0x3fc46b), belly = mat(0xfff0a8), horn = mat(0xffb400, { roughness: .3 }), wing = mat(0xff8a3c);
    add(g, new THREE.SphereGeometry(.42, 24, 18), green, 0, .45, 0).scale.set(1, 1.1, 1);
    add(g, new THREE.SphereGeometry(.3, 20, 14), belly, 0, .4, .2).scale.set(1, 1.15, .7);
    const head = new THREE.Group(); head.position.set(0, 1.05, .08); g.add(head);
    add(head, new THREE.SphereGeometry(.34, 24, 18), green);
    add(head, new THREE.SphereGeometry(.2, 18, 12), green, 0, -.06, .26).scale.set(1.15, .8, 1);
    const jaw = add(head, new THREE.SphereGeometry(.15, 16, 10), belly, 0, -.17, .25); jaw.scale.set(1.1, .5, 1);
    for (const sx of [-1, 1]) {
      add(head, new THREE.SphereGeometry(.095, 14, 10), basic(0xffffff), sx * .14, .1, .26).castShadow = false;
      add(head, new THREE.SphereGeometry(.05, 10, 8), basic(0x2b2f5b), sx * .14, .1, .34).castShadow = false;
      add(head, new THREE.SphereGeometry(.02, 6, 5), basic(0x2b2f5b), sx * .07, -.02, .45).castShadow = false;
      add(head, new THREE.ConeGeometry(.06, .22, 8), horn, sx * .16, .36, -.04).rotation.z = -sx * .3;
      add(head, new THREE.SphereGeometry(.05, 8, 6), basic(0xff7d9c), sx * .25, -.04, .22).castShadow = false;
      const w = add(g, new THREE.ConeGeometry(.26, .5, 3), wing, sx * .46, .78, -.2); w.rotation.set(.3, sx * .6, -sx * 1.0); w.scale.z = .25; g.userData["wing" + sx] = w;
      add(g, new THREE.SphereGeometry(.13, 12, 8), green, sx * .2, .08, .22).scale.y = .6;
      add(g, new THREE.SphereGeometry(.09, 10, 8), green, sx * .36, .5, .2);
    }
    for (let k = 0; k < 3; k++) add(g, new THREE.ConeGeometry(.06, .16, 6), horn, 0, .95 - k * .25, -.36 + k * .02).rotation.x = -.9;
    const tail = add(g, new THREE.ConeGeometry(.14, .6, 10), green, .32, .14, -.34); tail.rotation.set(1.3, 0, -.9);
    g.userData.head = head; g.userData.jaw = jaw;
    return g;
  }
  function px(i) { return (i % cols) - (cols - 1) / 2; }
  function pz(i) { return ((i / cols) | 0) - (rows - 1) / 2; }
  function lights(sc, shadows) {
    sc.add(new THREE.HemisphereLight(0xffffff, 0x8fd07a, .6));
    const sun = new THREE.DirectionalLight(0xfff0cc, .55); sun.position.set(-5, 11, 6);
    if (shadows) { sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); const sc2 = sun.shadow.camera; sc2.left = -8; sc2.right = 8; sc2.top = 8; sc2.bottom = -8; sun.shadow.radius = 4; }
    sc.add(sun);
    const rim = new THREE.DirectionalLight(0x9fd8ff, .22); rim.position.set(5, 4, -7); sc.add(rim);
  }
  function init(cv) {
    canvas = cv;
    try { if (!window.THREE) return false; renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); } catch (e) { return false; }
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    scene = new THREE.Scene(); camera = new THREE.PerspectiveCamera(30, 1, .1, 120);
    lights(scene, true);
    envG = new THREE.Group(); scene.add(envG); boardG = new THREE.Group(); scene.add(boardG); ray = new THREE.Raycaster();
    canvas.addEventListener("click", e => {
      if (!onTap) return;
      const r = canvas.getBoundingClientRect();
      ray.setFromCamera({ x: ((e.clientX - r.left) / r.width) * 2 - 1, y: -((e.clientY - r.top) / r.height) * 2 + 1 }, camera);
      for (const h of ray.intersectObjects(boardG.children, true)) {
        let o = h.object; while (o && o.userData.idx === undefined) o = o.parent;
        if (o) { onTap(o.userData.idx); return; }
      }
    });
    ok = true; requestAnimationFrame(loop); return true;
  }
  function portrait(kind) {
    if (!ok) return null;
    try {
      const sc = new THREE.Scene(); lights(sc, false);
      const o = kind === "dragon" ? makeDragon() : makePiece(kind, "w", false); o.rotation.y = kind === "dragon" ? -.35 : -.3; sc.add(o);
      const cam = new THREE.PerspectiveCamera(30, 1, .1, 50);
      if (kind === "dragon") { cam.position.set(0, 1.25, 4.6); cam.lookAt(0, .72, 0); } else { cam.position.set(0, 1.15, 3.3); cam.lookAt(0, .56, 0); }
      renderer.setPixelRatio(1); renderer.setSize(240, 240, false); renderer.render(sc, cam);
      return canvas.toDataURL("image/png");
    } catch (e) { return null; }
  }
  function fit() {
    if (!ok) return;
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.setSize(w, h, false);
    if (view.table) return fitTable(w, h);
    const side = $("side"), column = side.offsetHeight > h * .6;
    const ox = column ? side.offsetWidth + 12 : 0, oy = column ? 0 : side.offsetHeight + 12, ew = Math.max(120, w - ox), eh = Math.max(120, h - oy);
    camera.aspect = w / h; camera.setViewOffset(w, h, -ox / 2, -oy / 2, w, h);
    const t = Math.tan(camera.fov * Math.PI / 360);
    const d = zoomK * Math.max((rows + 3) * .86 * h / eh, (cols + 3.6) * h / ew) / (2 * t);
    const dir = new THREE.Vector3(0, 1, .7).normalize(), tz = .25 + rows * .05;
    camera.position.copy(dir.multiplyScalar(d)); camera.position.z += tz; camera.lookAt(0, .25, tz); camera.updateProjectionMatrix();
  }
  function fitTable(w, h) {
    camera.aspect = w / h; camera.clearViewOffset();
    const t = Math.tan(camera.fov * Math.PI / 360);
    const need = (a, b) => Math.max((a + 1.8) * .95, (b + 1.8) * h / w);   /* a: board extent along screen height, b: along screen width */
    const d = zoomK * Math.max(need(rows, cols), need(cols, rows)) / (2 * t);
    const k = view.tilt, dir = new THREE.Vector3(Math.sin(view.yaw) * k, 1, Math.cos(view.yaw) * k).normalize();
    camera.up.set(0, 1, 0);
    camera.position.copy(dir.multiplyScalar(d)); camera.lookAt(0, .1, 0); camera.rotateZ(view.roll); camera.updateProjectionMatrix();
  }
  /* o: { table, yaw, roll, faceOwner, ms } -> eases the camera to the new place */
  function setView(o) {
    const was = view.table;
    view.table = !!o.table; view.faceOwner = !!o.faceOwner; view.tilt = o.tilt === undefined ? .42 : o.tilt;
    if (!view.table) { fit(); return Promise.resolve(); }
    const y0 = view.yaw, r0 = view.roll, y1 = o.yaw || 0, r1 = o.roll || 0;
    pieces.forEach(g => { g.rotation.y = faceY(g.userData.side); });
    if (!o.ms || !was || !ok) { view.yaw = y1; view.roll = r1; fit(); return Promise.resolve(); }
    return tween(o.ms, k => { const e = k * k * (3 - 2 * k); view.yaw = y0 + (y1 - y0) * e; view.roll = r0 + (r1 - r0) * e; fit(); });
  }
  function buildEnv(tile) {
    envG.clear(); clouds.length = 0;
    const R = Math.max(cols, rows) * .72 + 2.1;
    const top = new THREE.Mesh(new THREE.CylinderGeometry(R, R * .95, .5, 48), mat(0x6fd06a, { roughness: .9 })); top.position.y = -.82; top.receiveShadow = true; envG.add(top);
    const dirt = new THREE.Mesh(new THREE.CylinderGeometry(R * .95, R * .45, 1.6, 48), mat(0xa9764a, { roughness: 1 })); dirt.position.y = -1.87; envG.add(dirt);
    const leaf = [0x3fae5a, 0x58c06a, tile], n = 7;
    for (let k = 0; k < n; k++) {
      const a = Math.PI * (1.08 + .84 * k / (n - 1)), rr = R - .55 - (k % 2) * .35, tr = new THREE.Group();
      add(tr, new THREE.CylinderGeometry(.08, .11, .5, 8), mat(0x8a5a2b, { roughness: .9 }), 0, .25, 0);
      if (k % 2) { add(tr, new THREE.ConeGeometry(.42, .7, 10), mat(leaf[k % 3], { roughness: .8 }), 0, .8, 0); add(tr, new THREE.ConeGeometry(.3, .55, 10), mat(leaf[k % 3], { roughness: .8 }), 0, 1.2, 0); }
      else add(tr, new THREE.SphereGeometry(.45, 14, 10), mat(leaf[k % 3], { roughness: .8 }), 0, .9, 0);
      tr.position.set(Math.cos(a) * rr, -.57, Math.sin(a) * rr); tr.scale.setScalar(.9 + (k * 37 % 10) / 20); envG.add(tr);
    }
    const petal = [0xff7d9c, 0xffffff, 0xffc93c, 0xc9a2ff];
    for (let k = 0; k < 16; k++) {
      const a = k * 2.4, rr = Math.max(cols, rows) * .5 + .9 + (k * 53 % 10) / 10 * (R - Math.max(cols, rows) * .5 - 1.3);
      const x = Math.cos(a) * rr, z = Math.sin(a) * rr;
      if (Math.abs(x) < cols / 2 + .5 && Math.abs(z) < rows / 2 + .5) continue;
      const f = new THREE.Mesh(new THREE.SphereGeometry(.07, 8, 6), mat(petal[k % 4])); f.position.set(x, -.52, z); f.scale.y = .6; envG.add(f);
    }
    for (let k = 0; k < 4; k++) {
      const c = new THREE.Group(), m = basic(0xffffff, { transparent: true, opacity: .92 });
      for (let j = 0; j < 4; j++) { const s = new THREE.Mesh(new THREE.SphereGeometry(.5 + (j % 2) * .2, 12, 8), m); s.position.set(j * .6 - .9, (j % 2) * .15, 0); s.scale.y = .7; c.add(s); }
      c.position.set(-R - 2 + k * (R + 1.5) * .7, -1.2 - k * .5, -R - 1.5 - k * .8); c.userData.v = .12 + k * .05; c.userData.lim = R + 5; envG.add(c); clouds.push(c);
    }
    dragon = makeDragon(); dragon.position.set(cols / 2 + 1.05, -.57, -rows / 2 + .5); dragon.rotation.y = -.55; dragon.scale.setScalar(.95); envG.add(dragon);
  }
  function build(s, starSet, lv, tile, flip) {
    if (!ok) return;
    boardG.clear(); pieces.clear(); stars.clear(); balloons.clear(); tweens.length = 0; sparks.length = 0; selIdx = -1;
    cols = s.cols; rows = s.rows; flipped = !!flip; boardG.rotation.y = flipped ? Math.PI : 0;
    buildEnv(tile);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(cols + .7, .36, rows + .7), mat(0xc4853f, { roughness: .6 })); frame.position.y = -.4; frame.receiveShadow = true; frame.castShadow = true; boardG.add(frame);
    const inner = new THREE.Mesh(new THREE.BoxGeometry(cols + .1, .1, rows + .1), mat(0x7b4a1e, { roughness: .8 })); inner.position.y = -.24; boardG.add(inner);
    const light = mat(0xfff3cf, { roughness: .7 }), dark = mat(tile, { roughness: .7 }), tg = new THREE.BoxGeometry(.93, .24, .93);
    for (let i = 0; i < rows * cols; i++) {
      const m = new THREE.Mesh(tg, (((i / cols) | 0) + (i % cols)) % 2 ? dark : light);
      m.position.set(px(i), -.12, pz(i)); m.receiveShadow = true; m.userData.idx = i; boardG.add(m);
      if (s.rocks.has(i)) {
        const r = new THREE.Mesh(new THREE.IcosahedronGeometry(.36, 0), mat(0x9aa3ba, { flatShading: true, roughness: .9 }));
        r.position.set(px(i), .24, pz(i)); r.scale.y = .8; r.rotation.y = i * 1.3; r.castShadow = true; r.userData.idx = i; boardG.add(r);
      }
      if (starSet.has(i)) addStar(i);
      const p = s.sq[i];
      if (p) addPiece(i, p.t, p.s, p.s === "b" && !lv.awake && !lv.bot);
    }
    markG = new THREE.Group(); boardG.add(markG); hintG = new THREE.Group(); boardG.add(hintG);
    zoomK = 1.3; fit(); tween(900, k => { zoomK = 1.3 - .3 * (1 - Math.pow(1 - k, 3)); fit(); });
  }
  function addPiece(i, t, side, asleep) {
    const g = makePiece(t, side, asleep); g.position.set(px(i), 0, pz(i)); g.userData.side = side; g.rotation.y = faceY(side); g.userData.idx = i; g.userData.t = t;
    boardG.add(g); pieces.set(i, g); return g;
  }
  let starGeo = null;
  function addStar(i) {
    if (!starGeo) {
      const sh = new THREE.Shape();
      for (let k = 0; k < 10; k++) { const r = k % 2 ? .13 : .29, a = k * Math.PI / 5 + Math.PI / 2; sh[k ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r); }
      starGeo = new THREE.ExtrudeGeometry(sh, { depth: .09, bevelEnabled: true, bevelSize: .035, bevelThickness: .035, bevelSegments: 3 }); starGeo.center();
    }
    const m = new THREE.Mesh(starGeo, mat(0xffc21a, { emissive: 0xd98a00, emissiveIntensity: .55, roughness: .25 }));
    m.position.set(px(i), .5, pz(i)); m.castShadow = true; m.userData.idx = i; boardG.add(m); stars.set(i, m);
  }
  /* Word Garden balloons: a coloured ball on a string, tappable like a square */
  function balloon(i, color) {
    if (!ok) return;
    const g = new THREE.Group(); g.position.set(px(i), 0, pz(i)); g.userData.idx = i;
    const ball = new THREE.Mesh(new THREE.SphereGeometry(.3, 24, 18), mat(color, { roughness: .25 })); ball.scale.y = 1.15; ball.position.y = .78; ball.castShadow = true; ball.userData.idx = i; g.add(ball);
    const knot = new THREE.Mesh(new THREE.ConeGeometry(.06, .08, 8), mat(color)); knot.position.y = .42; knot.rotation.x = Math.PI; g.add(knot);
    const str = new THREE.Mesh(new THREE.CylinderGeometry(.008, .008, .4, 4), basic(0x6b7090)); str.position.y = .2; g.add(str);
    const shine = new THREE.Mesh(new THREE.SphereGeometry(.06, 8, 6), basic(0xffffff, { transparent: true, opacity: .7 })); shine.position.set(-.1, .92, .2); g.add(shine);
    g.userData.phase = i * .7; boardG.add(g); balloons.set(i, g);
  }
  function pop(i, color) {
    const g = balloons.get(i); if (!ok || !g) return; balloons.delete(i); g.userData.idx = undefined; burst(i, color || 0xffffff);
    tween(260, k => { g.scale.setScalar(1 + k * .6); g.position.y = k * .4; }).then(() => boardG.remove(g));
  }
  function clearBalloons() { balloons.forEach(g => boardG.remove(g)); balloons.clear(); }
  function wiggle(i) { const g = balloons.get(i); if (ok && g) tween(500, k => { g.rotation.z = Math.sin(k * Math.PI * 4) * .25 * (1 - k); }); }
  function tween(dur, fn) { return new Promise(res => tweens.push({ s: performance.now(), dur, fn, res })); }
  function burst(i, color) {
    if (!ok) return;
    for (let k = 0; k < 14; k++) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(.05 + Math.random() * .04, 6, 5), basic(color));
      m.position.set(px(i), .5, pz(i)); boardG.add(m);
      const a = Math.random() * 6.28, sp = .8 + Math.random() * 1.4;
      sparks.push({ m, vx: Math.cos(a) * sp, vz: Math.sin(a) * sp, vy: 2 + Math.random() * 2, t: 0 });
    }
  }
  function move(from, to, high) {
    const g = pieces.get(from); if (!ok || !g) return Promise.resolve();
    pieces.delete(from); pieces.set(to, g); g.userData.idx = to;
    const x0 = g.position.x, z0 = g.position.z, x1 = px(to), z1 = pz(to);
    return tween(high ? 520 : 360, k => {
      const e = k * k * (3 - 2 * k), hop = Math.sin(Math.PI * k);
      g.position.set(x0 + (x1 - x0) * e, hop * (high ? 1.05 : .34), z0 + (z1 - z0) * e);
      g.scale.set(1 - hop * .06, 1 + hop * .12, 1 - hop * .06);
    }).then(() => tween(160, k => { const q = Math.sin(Math.PI * k) * .12; g.scale.set(1 + q, 1 - q, 1 + q); }));
  }
  function remove(i) {
    const g = pieces.get(i); if (!ok || !g) return; pieces.delete(i); g.userData.idx = undefined; burst(i, 0xc9a2ff);
    tween(340, k => { g.scale.setScalar(1 - k); g.rotation.y = k * 5; g.position.y = k * .7; }).then(() => boardG.remove(g));
  }
  function promote(i, side) {
    const old = pieces.get(i); if (!ok) return; if (old) boardG.remove(old);
    const g = addPiece(i, "Q", side, false); burst(i, 0xffc21a);
    tween(650, k => { g.scale.setScalar(.2 + .8 * (1 + .3 * Math.sin(Math.PI * k)) * k); g.rotation.y = (1 - k) * 6 + faceY(side); });
  }
  function takeStar(i) {
    const m = stars.get(i); if (!ok || !m) return; stars.delete(i); m.userData.idx = undefined; burst(i, 0xffe27a);
    m.material.transparent = true;
    tween(480, k => { m.position.y = .5 + k * 1.7; m.scale.setScalar(1 + k); m.material.opacity = 1 - k; }).then(() => boardG.remove(m));
  }
  function disc(i, r, color, y, extra) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, .05, 28), basic(color, extra)); m.position.set(px(i), y, pz(i)); m.userData.idx = i; return m; }
  function marks(list) {
    if (!ok) return; markG.clear();
    for (const k of list) {
      let m;
      if (k.kind === "cap") { m = new THREE.Mesh(new THREE.TorusGeometry(.39, .06, 10, 32), basic(0xff4d73)); m.rotation.x = Math.PI / 2; m.position.set(px(k.idx), .07, pz(k.idx)); m.userData.idx = k.idx; }
      else if (k.kind === "risk") { m = new THREE.Mesh(new THREE.TorusGeometry(.3, .035, 8, 24), basic(0xff3b3b)); m.rotation.x = Math.PI / 2; m.position.set(px(k.idx), .05, pz(k.idx)); m.userData.idx = k.idx; m.userData.still = true; }
      else if (k.kind === "danger") { m = disc(k.idx, .3, 0xff3b3b, .03, { transparent: true, opacity: .55 }); m.userData.still = true; }
      else { m = disc(k.idx, .21, k.kind === "best" ? 0xff4dae : 0xffc21a, .04); if (k.kind === "best") m.userData.fast = true; }
      markG.add(m);
    }
  }
  function hint(o) {
    if (!ok) return; hintG.clear(); if (!o) return;
    for (const i of o.glow || []) { const m = new THREE.Mesh(new THREE.TorusGeometry(.4, .05, 8, 30), basic(0x29c5ff)); m.rotation.x = Math.PI / 2; m.position.set(px(i), .05, pz(i)); m.userData.idx = i; hintG.add(m); }
    if (o.ring !== undefined) { const m = new THREE.Mesh(new THREE.TorusGeometry(.44, .07, 8, 30), basic(0xff4dae)); m.rotation.x = Math.PI / 2; m.position.set(px(o.ring), .06, pz(o.ring)); m.userData.idx = o.ring; m.userData.fast = true; hintG.add(m); nudge(o.ring); }
    if (o.arrow) {
      const [a, b] = o.arrow, dx = px(b) - px(a), dz = pz(b) - pz(a), L = Math.hypot(dx, dz), sh = new THREE.Shape();
      sh.moveTo(.3, -.09); sh.lineTo(L - .42, -.09); sh.lineTo(L - .42, -.24); sh.lineTo(L - .08, 0); sh.lineTo(L - .42, .24); sh.lineTo(L - .42, .09); sh.lineTo(.3, .09);
      const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), basic(0xff4dae, { side: THREE.DoubleSide, transparent: true, opacity: .92, depthTest: false })); m.rotation.x = -Math.PI / 2; m.renderOrder = 5;
      const g = new THREE.Group(); g.add(m); g.position.set(px(a), .09, pz(a)); g.rotation.y = -Math.atan2(dz, dx); g.userData.still = true; hintG.add(g);
    }
  }
  function select(i) { const o = pieces.get(selIdx); if (o) o.position.y = 0; selIdx = i; }
  function nudge(i) { const g = pieces.get(i); if (ok && g) tween(1000, k => { g.position.y = Math.abs(Math.sin(k * Math.PI * 3)) * .38; }); }
  function shake(i) { const g = pieces.get(i); if (ok && g) { const x = px(i); tween(350, k => { g.position.x = x + Math.sin(k * Math.PI * 4) * .08 * (1 - k); }); } }
  function cheer() { if (!ok) return; pieces.forEach((g, i) => { if (g.userData.eyes.length) tween(900 + (i % 3) * 120, k => { g.position.y = Math.abs(Math.sin(k * Math.PI * 2)) * .3; g.rotation.y = k * Math.PI * 2 + faceY(g.userData.side); }); }); }
  let last = 0;
  function loop(now) {
    requestAnimationFrame(loop);
    if (!$("game").classList.contains("on")) { last = now; return; }
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    for (let i = tweens.length - 1; i >= 0; i--) {
      const t = tweens[i], k = Math.min(1, (now - t.s) / t.dur); t.fn(k);
      if (k >= 1) { tweens.splice(i, 1); t.res(); }
    }
    const sec = now / 1000, sel = pieces.get(selIdx);
    if (sel) sel.position.y = Math.abs(Math.sin(sec * 5)) * .15;
    pieces.forEach(g => {
      const u = g.userData;
      if (g !== sel && g.scale.x === 1) g.rotation.z = Math.sin(sec * 1.6 + u.phase) * .025;
      u.blink -= dt;
      if (u.blink < 0) { const c = u.blink > -.14; for (const e of u.eyes) e.scale.y = c ? .12 : 1; if (!c) u.blink = 2.5 + Math.random() * 5; }
    });
    balloons.forEach(g => { g.position.y = Math.sin(sec * 1.8 + g.userData.phase) * .06; });
    stars.forEach(m => { m.rotation.y = sec * 1.6; m.position.y = .5 + Math.sin(sec * 2.4 + m.position.x) * .07; });
    for (const g of [markG, hintG]) if (g) for (const m of g.children) if (!m.userData.still) m.scale.setScalar(1 + Math.sin(sec * (m.userData.fast ? 11 : 5)) * (m.userData.fast ? .26 : .13));
    for (let i = sparks.length - 1; i >= 0; i--) {
      const p = sparks[i]; p.t += dt; p.vy -= 9 * dt;
      p.m.position.x += p.vx * dt; p.m.position.z += p.vz * dt; p.m.position.y += p.vy * dt; p.m.scale.setScalar(Math.max(.01, 1 - p.t / .8));
      if (p.t > .8) { boardG.remove(p.m); sparks.splice(i, 1); }
    }
    for (const c of clouds) { c.position.x += c.userData.v * dt; if (c.position.x > c.userData.lim) c.position.x = -c.userData.lim; }
    if (dragon) {
      const talk = talking || now < talkEnd, u = dragon.userData;
      dragon.position.y = -.57 + Math.abs(Math.sin(sec * (talk ? 6 : 1.5))) * (talk ? .07 : .03);
      u.head.rotation.z = Math.sin(sec * 1.3) * .07; u.head.rotation.x = talk ? Math.sin(sec * 9) * .06 : 0;
      u.jaw.position.y = -.17 - (talk ? Math.abs(Math.sin(sec * 11)) * .07 : 0);
      u["wing-1"].rotation.x = u.wing1.rotation.x = .3 + Math.sin(sec * (talk ? 10 : 3)) * .22;
    }
    renderer.render(scene, camera);
  }
  return { init, build, fit, setView, balloon, pop, clearBalloons, wiggle, star: addStar, move, remove, promote, takeStar, marks, hint, select, nudge, shake, cheer, burst, portrait, set onTap(f) { onTap = f; }, get ok() { return ok; } };
})();

