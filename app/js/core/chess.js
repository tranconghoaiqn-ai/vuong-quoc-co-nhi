/* Small chess rules engine for any board size, with rocks, optional double step, promotion, en passant and castling. */
(function (root) {
  "use strict";
  var VAL = { P: 1, N: 3, B: 3.2, R: 5, Q: 9, K: 0 };
  var ROOK = [[1, 0], [-1, 0], [0, 1], [0, -1]], BISH = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
  var ALL8 = ROOK.concat(BISH);
  var HOPS = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]];

  function parse(grid, opt) {
    var rows = grid.length, cols = grid[0].length;
    var s = { rows: rows, cols: cols, sq: new Array(rows * cols).fill(null), rocks: new Set(), stars: new Set(), ep: -1, opt: opt || {} };
    for (var r = 0; r < rows; r++) for (var c = 0; c < cols; c++) {
      var ch = grid[r][c], i = r * cols + c;
      if (ch === "*") s.stars.add(i);
      else if (ch === "#") s.rocks.add(i);
      else if (ch !== ".") {
        var side = ch === ch.toUpperCase() ? "w" : "b", t = ch.toUpperCase();
        /* std: a real position (puzzle), so a pawn away from its first row has moved and cannot jump two */
        s.sq[i] = { t: t, s: side, m: !!(opt && opt.std && t === "P" && r !== (side === "w" ? rows - 2 : 1)) };
      }
    }
    return s;
  }
  function clone(s) {
    return { rows: s.rows, cols: s.cols, sq: s.sq.map(function (p) { return p ? { t: p.t, s: p.s, m: p.m } : null; }), rocks: s.rocks, stars: s.stars, ep: s.ep, opt: s.opt };
  }
  /* atk=true lists the squares a piece attacks (pawn diagonals even when empty, no castling). */
  function pseudo(s, i, atk) {
    var p = s.sq[i], out = [], R = s.rows, C = s.cols, r = (i / C) | 0, c = i % C, k, j, q, nr, nc;
    function add(to, x) { var m = x || {}; m.from = i; m.to = to; out.push(m); }
    if (p.t === "P") {
      var d = p.s === "w" ? -1 : 1; nr = r + d;
      if (nr < 0 || nr >= R) return out;
      for (k = -1; k <= 1; k += 2) {
        nc = c + k; if (nc < 0 || nc >= C) continue;
        j = nr * C + nc; q = s.sq[j];
        if (atk) { add(j); continue; }
        if (q && q.s !== p.s) add(j, { cap: j });
        else if (!q && j === s.ep && s.opt.full) add(j, { cap: r * C + nc, ep: true });
      }
      if (atk) return out;
      var f = nr * C + c;
      if (!s.sq[f] && !s.rocks.has(f)) {
        add(f);
        var r2 = nr + d, f2 = r2 * C + c;
        if (s.opt.double && !p.m && r2 >= 0 && r2 < R && !s.sq[f2] && !s.rocks.has(f2)) add(f2, { jump: f });
      }
      return out;
    }
    function step(dr, dc, slide) {
      var rr = r + dr, cc = c + dc;
      while (rr >= 0 && rr < R && cc >= 0 && cc < C) {
        var t = rr * C + cc;
        if (s.rocks.has(t)) return;
        var o = s.sq[t];
        if (!o) add(t); else { if (o.s !== p.s) add(t, { cap: t }); return; }
        if (!slide) return;
        rr += dr; cc += dc;
      }
    }
    var dirs = p.t === "N" ? HOPS : p.t === "R" ? ROOK : p.t === "B" ? BISH : ALL8;
    var slide = p.t === "R" || p.t === "B" || p.t === "Q";
    for (k = 0; k < dirs.length; k++) step(dirs[k][0], dirs[k][1], slide);
    if (p.t === "K" && !atk && s.opt.full && !p.m) {
      [[C - 1, 1], [0, -1]].forEach(function (a) {
        var ri = r * C + a[0], rk = s.sq[ri];
        if (!rk || rk.t !== "R" || rk.s !== p.s || rk.m) return;
        for (var x = c + a[1]; x !== a[0]; x += a[1]) if (s.sq[r * C + x] || s.rocks.has(r * C + x)) return;
        if (c + 2 * a[1] < 0 || c + 2 * a[1] >= C) return;
        add(i + 2 * a[1], { castle: { rf: ri, rt: i + a[1] } });
      });
    }
    return out;
  }
  function attacked(s, idx, by) {
    for (var i = 0; i < s.sq.length; i++) {
      var p = s.sq[i];
      if (p && p.s === by) { var ms = pseudo(s, i, true); for (var k = 0; k < ms.length; k++) if (ms[k].to === idx) return true; }
    }
    return false;
  }
  function kingAt(s, side) { for (var i = 0; i < s.sq.length; i++) { var p = s.sq[i]; if (p && p.t === "K" && p.s === side) return i; } return -1; }
  function apply(s, m) {
    var n = clone(s), p = n.sq[m.from];
    if (m.cap !== undefined) n.sq[m.cap] = null;
    n.sq[m.from] = null; n.sq[m.to] = p; p.m = true;
    n.ep = m.jump !== undefined ? m.jump : -1;
    if (m.castle) { var rk = n.sq[m.castle.rf]; n.sq[m.castle.rf] = null; n.sq[m.castle.rt] = rk; rk.m = true; }
    if (p.t === "P" && n.opt.promo) { var r = (m.to / n.cols) | 0; if (r === (p.s === "w" ? 0 : n.rows - 1)) p.t = "Q"; }
    return n;
  }
  function legal(s, side) {
    var out = [], opp = side === "w" ? "b" : "w", hasK = kingAt(s, side) >= 0;
    for (var i = 0; i < s.sq.length; i++) {
      var p = s.sq[i]; if (!p || p.s !== side) continue;
      var ms = pseudo(s, i, false);
      for (var k = 0; k < ms.length; k++) {
        var m = ms[k];
        if (hasK) {
          if (m.castle && (attacked(s, m.from, opp) || attacked(s, m.castle.rt, opp))) continue;
          var n = apply(s, m);
          if (attacked(n, kingAt(n, side), opp)) continue;
        }
        out.push(m);
      }
    }
    return out;
  }
  function inCheck(s, side) { var k = kingAt(s, side); return k >= 0 && attacked(s, k, side === "w" ? "b" : "w"); }
  function evaluate(s, side) {
    var v = 0, C = s.cols, R = s.rows;
    for (var i = 0; i < s.sq.length; i++) {
      var p = s.sq[i]; if (!p) continue;
      var r = (i / C) | 0, c = i % C, x = VAL[p.t];
      if (p.t === "P") x += 0.08 * (p.s === "w" ? R - 1 - r : r);
      else if (p.t !== "K") x += 0.03 * (Math.min(c, C - 1 - c) + Math.min(r, R - 1 - r));
      v += p.s === side ? x : -x;
    }
    return v;
  }
  function search(s, side, depth, a, b) {
    var opp = side === "w" ? "b" : "w", moves = legal(s, side);
    if (!moves.length) {
      var k = kingAt(s, side);
      if (k >= 0) return attacked(s, k, opp) ? -1000 - depth : 0;
      return evaluate(s, side);
    }
    if (depth === 0) return evaluate(s, side);
    moves.sort(function (x, y) { return (y.cap !== undefined) - (x.cap !== undefined); });
    var best = -Infinity;
    for (var i = 0; i < moves.length; i++) {
      var v = -search(apply(s, moves[i]), opp, depth - 1, -b, -a);
      if (v > best) best = v;
      if (v > a) a = v;
      if (a >= b) break;
    }
    return best;
  }
  function best(s, side, depth) {
    var opp = side === "w" ? "b" : "w", moves = legal(s, side), bm = null, bs = -Infinity;
    for (var i = 0; i < moves.length; i++) {
      var v = -search(apply(s, moves[i]), opp, Math.max(0, depth - 1), -Infinity, Infinity) + Math.random() * 0.05;
      if (v > bs) { bs = v; bm = moves[i]; }
    }
    return { move: bm, score: bs, moves: moves };
  }
  var api = { parse: parse, clone: clone, pseudo: pseudo, legal: legal, apply: apply, attacked: attacked, kingAt: kingAt, inCheck: inCheck, evaluate: evaluate, best: best };
  root.Chess = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);

