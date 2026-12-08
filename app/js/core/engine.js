/* Faster search for the computer opponent: mailbox board with make/unmake, alpha-beta with
   iterative deepening, quiescence, MVV-LVA and killer moves, piece-square tables on 8×8.
   Works on any board size the game uses (rocks count as walls). Takes and returns the
   game's own state and move objects (see chess.js), so the rules stay in one place. */
(function (root) {
  "use strict";
  var P = 1, N = 2, B = 3, R = 4, Q = 5, K = 6, OFF = 7;
  var TYPE = { P: P, N: N, B: B, R: R, Q: Q, K: K };
  var VAL = [0, 100, 310, 325, 500, 900, 0];
  var MATE = 100000;
  /* simplified piece-square tables (white's view, a8 first) for the 8×8 board */
  var PST8 = {
    1: [0, 0, 0, 0, 0, 0, 0, 0, 50, 50, 50, 50, 50, 50, 50, 50, 10, 10, 20, 30, 30, 20, 10, 10, 5, 5, 10, 25, 25, 10, 5, 5, 0, 0, 0, 20, 20, 0, 0, 0, 5, -5, -10, 0, 0, -10, -5, 5, 5, 10, 10, -20, -20, 10, 10, 5, 0, 0, 0, 0, 0, 0, 0, 0],
    2: [-50, -40, -30, -30, -30, -30, -40, -50, -40, -20, 0, 0, 0, 0, -20, -40, -30, 0, 10, 15, 15, 10, 0, -30, -30, 5, 15, 20, 20, 15, 5, -30, -30, 0, 15, 20, 20, 15, 0, -30, -30, 5, 10, 15, 15, 10, 5, -30, -40, -20, 0, 5, 5, 0, -20, -40, -50, -40, -30, -30, -30, -30, -40, -50],
    3: [-20, -10, -10, -10, -10, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 10, 10, 5, 0, -10, -10, 5, 5, 10, 10, 5, 5, -10, -10, 0, 10, 10, 10, 10, 0, -10, -10, 10, 10, 10, 10, 10, 10, -10, -10, 5, 0, 0, 0, 0, 5, -10, -20, -10, -10, -10, -10, -10, -10, -20],
    4: [0, 0, 0, 0, 0, 0, 0, 0, 5, 10, 10, 10, 10, 10, 10, 5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, 0, 0, 0, 5, 5, 0, 0, 0],
    5: [-20, -10, -10, -5, -5, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 5, 5, 5, 0, -10, -5, 0, 5, 5, 5, 5, 0, -5, 0, 0, 5, 5, 5, 5, 0, -5, -10, 5, 5, 5, 5, 5, 0, -10, -10, 0, 5, 0, 0, 0, 0, -10, -20, -10, -10, -5, -5, -10, -10, -20],
    6: [-30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -20, -30, -30, -40, -40, -30, -30, -20, -10, -20, -20, -20, -20, -20, -20, -10, 20, 20, 0, 0, 0, 0, 20, 20, 20, 30, 10, 0, 0, 10, 30, 20],
    7: [-50, -40, -30, -20, -20, -30, -40, -50, -30, -20, -10, 0, 0, -10, -20, -30, -30, -10, 20, 30, 30, 20, -10, -30, -30, -10, 30, 40, 40, 30, -10, -30, -30, -10, 30, 40, 40, 30, -10, -30, -30, -10, 20, 30, 30, 20, -10, -30, -30, -30, 0, 0, 0, 0, -30, -30, -50, -30, -30, -30, -30, -30, -30, -50]
  };

  function Board(s) {
    var R0 = s.rows, C0 = s.cols, W = C0 + 4, H = R0 + 4, n = W * H;
    this.R = R0; this.C = C0; this.W = W;
    this.b = new Int8Array(n).fill(OFF);   /* >0 white, <0 black, OFF wall */
    this.mv = new Uint8Array(n);          /* has this piece moved */
    this.opt = s.opt || {};
    this.ep = -1; this.kings = [-1, -1];  /* [white, black] */
    this.std = R0 === 8 && C0 === 8;
    for (var r = 0; r < R0; r++) for (var c = 0; c < C0; c++) {
      var i = r * C0 + c, m = this.m(i);
      if (s.rocks.has(i)) continue;
      var p = s.sq[i];
      if (!p) { this.b[m] = 0; continue; }
      var t = TYPE[p.t]; this.b[m] = p.s === "w" ? t : -t; this.mv[m] = p.m ? 1 : 0;
      if (t === K) this.kings[p.s === "w" ? 0 : 1] = m;
    }
    if (s.ep >= 0) this.ep = this.m(s.ep);
    this.N_ = [2 * W + 1, 2 * W - 1, -2 * W + 1, -2 * W - 1, W + 2, W - 2, -W + 2, -W - 2];
    this.RD = [1, -1, W, -W]; this.BD = [W + 1, W - 1, -W + 1, -W - 1];
    this.KD = this.RD.concat(this.BD);
    this.nodes = 0;
  }
  Board.prototype.m = function (i) { return (((i / this.C) | 0) + 2) * this.W + (i % this.C) + 2; };
  Board.prototype.g = function (m) { return (((m / this.W) | 0) - 2) * this.C + (m % this.W) - 2; };
  Board.prototype.rowOf = function (m) { return ((m / this.W) | 0) - 2; };

  /* is square sq attacked by side (1 white, -1 black) */
  Board.prototype.attacked = function (sq, side) {
    var b = this.b, W = this.W, k, d, t, x;
    var pd = side > 0 ? W : -W;  /* a white pawn attacks from the row below */
    if (b[sq + pd + 1] === side * P || b[sq + pd - 1] === side * P) return true;
    for (k = 0; k < 8; k++) if (b[sq + this.N_[k]] === side * N) return true;
    for (k = 0; k < 8; k++) if (b[sq + this.KD[k]] === side * K) return true;
    for (k = 0; k < 4; k++) {
      d = this.RD[k]; t = sq + d;
      while ((x = b[t]) === 0) t += d;
      if (x === side * R || x === side * Q) return true;
      d = this.BD[k]; t = sq + d;
      while ((x = b[t]) === 0) t += d;
      if (x === side * B || x === side * Q) return true;
    }
    return false;
  };
  /* moves packed as objects: {f, t, cap (square of captured piece or -1), kind: 0 normal, 1 double, 2 ep, 3 castle, 4 promo, rf, rt} */
  Board.prototype.gen = function (side, capsOnly) {
    var b = this.b, W = this.W, out = [], opt = this.opt, lastRow = side > 0 ? 0 : this.R - 1;
    for (var sq = 0; sq < b.length; sq++) {
      var p = b[sq]; if (p === OFF || p === 0 || (p > 0) !== (side > 0)) continue;
      var t = p > 0 ? p : -p, k, d, to, x;
      if (t === P) {
        var fw = side > 0 ? -W : W;
        for (k = -1; k <= 1; k += 2) {
          to = sq + fw + k; x = b[to];
          if (x !== OFF && x !== 0 && (x > 0) !== (side > 0)) out.push(this.mk(sq, to, to, opt.promo && this.rowOf(to) === lastRow ? 4 : 0, -x));
          else if (x === 0 && to === this.ep && opt.full) out.push(this.mk(sq, to, to - fw, 2, P));
        }
        to = sq + fw;
        if (b[to] === 0) {
          var promo = opt.promo && this.rowOf(to) === lastRow;
          if (!capsOnly || promo) out.push(this.mk(sq, to, -1, promo ? 4 : 0, 0));
          if (!capsOnly && opt.double && !this.mv[sq] && b[to + fw] === 0) out.push(this.mk(sq, to + fw, -1, 1, 0));
        }
        continue;
      }
      if (t === N || t === K) {
        var ds = t === N ? this.N_ : this.KD;
        for (k = 0; k < 8; k++) {
          to = sq + ds[k]; x = b[to];
          if (x === OFF) continue;
          if (x === 0) { if (!capsOnly) out.push(this.mk(sq, to, -1, 0, 0)); }
          else if ((x > 0) !== (side > 0)) out.push(this.mk(sq, to, to, 0, x > 0 ? x : -x));
        }
        if (t === K && !capsOnly && opt.full && !this.mv[sq]) this.castles(sq, side, out);
        continue;
      }
      var dirs = t === R ? this.RD : t === B ? this.BD : this.KD;
      for (k = 0; k < dirs.length; k++) {
        d = dirs[k]; to = sq + d;
        while ((x = b[to]) === 0) { if (!capsOnly) out.push(this.mk(sq, to, -1, 0, 0)); to += d; }
        if (x !== OFF && (x > 0) !== (side > 0)) out.push(this.mk(sq, to, to, 0, x > 0 ? x : -x));
      }
    }
    return out;
  };
  Board.prototype.mk = function (f, t, cap, kind, victim) {
    var a = this.b[f]; a = a > 0 ? a : -a;
    return { f: f, t: t, cap: cap, kind: kind, s: cap >= 0 ? VAL[victim] * 10 - VAL[a] / 10 + (kind === 4 ? 8000 : 0) : (kind === 4 ? 8000 : 0) };
  };
  /* castling the way chess.js does it: rook in the corner of the king's row, king moves two */
  Board.prototype.castles = function (sq, side, out) {
    var b = this.b, row = this.rowOf(sq), C = this.C, opp = -side;
    var ends = [[C - 1, 1], [0, -1]];
    for (var e = 0; e < 2; e++) {
      var rc = ends[e][0], dir = ends[e][1], rf = this.m(row * C + rc);
      if (b[rf] !== side * R || this.mv[rf]) continue;
      var ok = true, x;
      for (x = sq + dir; x !== rf; x += dir) if (b[x] !== 0) { ok = false; break; }
      if (!ok || b[sq + 2 * dir] === OFF) continue;
      if (this.attacked(sq, opp) || this.attacked(sq + dir, opp)) continue;
      var mv = this.mk(sq, sq + 2 * dir, -1, 3, 0); mv.rf = rf; mv.rt = sq + dir; out.push(mv);
    }
  };
  Board.prototype.make = function (m) {
    var b = this.b, p = b[m.f], u = { m: m, p: p, capP: 0, ep: this.ep, mvF: this.mv[m.f], mvT: this.mv[m.t], mvC: 0, rmv: 0 };
    if (m.cap >= 0) { u.capP = b[m.cap]; u.mvC = this.mv[m.cap]; b[m.cap] = 0; }
    b[m.f] = 0; b[m.t] = m.kind === 4 ? (p > 0 ? Q : -Q) : p; this.mv[m.t] = 1; this.mv[m.f] = 0;
    if (m.kind === 3) { u.rmv = this.mv[m.rf]; b[m.rt] = b[m.rf]; b[m.rf] = 0; this.mv[m.rt] = 1; this.mv[m.rf] = 0; }
    this.ep = m.kind === 1 ? (m.f + m.t) / 2 : -1;
    if (p === K) this.kings[0] = m.t; else if (p === -K) this.kings[1] = m.t;
    if (u.capP === K) this.kings[0] = -1; else if (u.capP === -K) this.kings[1] = -1;
    return u;
  };
  Board.prototype.undo = function (u) {
    var b = this.b, m = u.m;
    b[m.f] = u.p; b[m.t] = 0; this.mv[m.f] = u.mvF; this.mv[m.t] = u.mvT;
    if (m.cap >= 0) { b[m.cap] = u.capP; this.mv[m.cap] = u.mvC; }
    if (m.kind === 3) { b[m.rf] = b[m.rt]; b[m.rt] = 0; this.mv[m.rf] = u.rmv; this.mv[m.rt] = 0; }
    this.ep = u.ep;
    if (u.p === K) this.kings[0] = m.f; else if (u.p === -K) this.kings[1] = m.f;
    if (u.capP === K) this.kings[0] = m.cap; else if (u.capP === -K) this.kings[1] = m.cap;
  };
  Board.prototype.king = function (side) { return this.kings[side > 0 ? 0 : 1]; };
  Board.prototype.inCheck = function (side) { var k = this.king(side); return k >= 0 && this.attacked(k, -side); };
  /* legal moves: pseudo moves that do not leave our own king attacked (no king: all moves) */
  Board.prototype.legal = function (side, capsOnly) {
    var ms = this.gen(side, capsOnly), out = [];
    for (var i = 0; i < ms.length; i++) {
      var u = this.make(ms[i]), k = this.king(side), bad = k >= 0 && this.attacked(k, -side);
      this.undo(u);
      if (!bad) out.push(ms[i]);
    }
    return out;
  };
  Board.prototype.evaluate = function (side) {
    var b = this.b, v = 0, R0 = this.R, C0 = this.C, pieces = 0, sq, p, t;
    for (sq = 0; sq < b.length; sq++) { p = b[sq]; if (p !== OFF && p !== 0 && p !== K && p !== -K && p !== P && p !== -P) pieces += VAL[p > 0 ? p : -p]; }
    var endgame = pieces <= 2600;
    for (sq = 0; sq < b.length; sq++) {
      p = b[sq]; if (p === OFF || p === 0) continue;
      t = p > 0 ? p : -p;
      var i = this.g(sq), r = (i / C0) | 0, c = i % C0, x = VAL[t];
      if (this.std) {
        var idx = p > 0 ? i : (7 - r) * 8 + c;
        x += PST8[t === K && endgame ? 7 : t][idx];
      } else {
        var center = Math.min(c, C0 - 1 - c) + Math.min(r, R0 - 1 - r);
        if (t === P) x += 12 * (p > 0 ? R0 - 1 - r : r);
        else if (t === K) x += endgame ? 6 * center : -4 * center;
        else x += 6 * center;
      }
      v += p > 0 ? x : -x;
    }
    return side > 0 ? v : -v;
  };

  function Search(bd, opts) {
    this.bd = bd; this.deadline = opts.ms ? Date.now() + opts.ms : Infinity; this.stop = false;
    this.killers = []; this.q = opts.quiesce !== false;
  }
  Search.prototype.order = function (ms, ply, pv) {
    var k = this.killers[ply];
    for (var i = 0; i < ms.length; i++) {
      var m = ms[i];
      if (pv && m.f === pv.f && m.t === pv.t) m.o = 1e6;
      else if (k && ((k[0] && m.f === k[0].f && m.t === k[0].t) || (k[1] && m.f === k[1].f && m.t === k[1].t))) m.o = 5000 + m.s;
      else m.o = m.s + (m.cap >= 0 ? 10000 : 0);
    }
    ms.sort(function (a, b) { return b.o - a.o; });
  };
  Search.prototype.tick = function () {
    if ((++this.bd.nodes & 1023) === 0 && Date.now() > this.deadline) this.stop = true;
  };
  Search.prototype.quiesce = function (side, a, b, depth) {
    this.tick();
    var stand = this.bd.evaluate(side);
    if (!this.q || depth > 8) return stand;
    if (stand >= b) return stand;
    if (stand > a) a = stand;
    var ms = this.bd.gen(side, true); this.order(ms, 99, null);
    for (var i = 0; i < ms.length; i++) {
      var m = ms[i];
      var u = this.bd.make(m), k = this.bd.king(side);
      if (k >= 0 && this.bd.attacked(k, -side)) { this.bd.undo(u); continue; }
      if (u.capP === K || u.capP === -K) { this.bd.undo(u); return MATE; }
      var v = -this.quiesce(-side, -b, -a, depth + 1);
      this.bd.undo(u);
      if (this.stop) return 0;
      if (v >= b) return v;
      if (v > a) a = v;
    }
    return a;
  };
  Search.prototype.negamax = function (side, depth, a, b, ply) {
    this.tick(); if (this.stop) return 0;
    var bd = this.bd, check = bd.inCheck(side);
    if (check) depth++;
    if (depth <= 0) return this.quiesce(side, a, b, 0);
    var ms = bd.gen(side, false); this.order(ms, ply, null);
    var any = false, best = -Infinity;
    for (var i = 0; i < ms.length; i++) {
      var m = ms[i], u = bd.make(m), k = bd.king(side);
      if (k >= 0 && bd.attacked(k, -side)) { bd.undo(u); continue; }
      any = true;
      var v = -this.negamax(-side, depth - 1, -b, -a, ply + 1);
      bd.undo(u);
      if (this.stop) return 0;
      if (v > best) best = v;
      if (v > a) a = v;
      if (a >= b) {
        if (m.cap < 0) { var kl = this.killers[ply] || (this.killers[ply] = [null, null]); if (!kl[0] || kl[0].f !== m.f || kl[0].t !== m.t) { kl[1] = kl[0]; kl[0] = m; } }
        break;
      }
    }
    if (!any) {
      if (bd.king(side) >= 0) return check ? -MATE + ply : 0;
      return bd.evaluate(side);
    }
    return best;
  };
  /* scores every root move at one depth (full window when noise is wanted, so each score is exact) */
  Search.prototype.root = function (side, depth, ms, exact) {
    var a = -Infinity, b = Infinity, bd = this.bd;
    for (var i = 0; i < ms.length; i++) {
      var u = bd.make(ms[i]);
      var v = -this.negamax(-side, depth - 1, exact ? -Infinity : -b, exact ? Infinity : -a, 1);
      bd.undo(u);
      if (this.stop) return false;
      ms[i].v = v;
      if (v > a) a = v;
    }
    return true;
  };

  /* opts: depth (max), ms (time budget), noise (centipawns of randomness), quiesce (default true) */
  function pick(state, sideStr, opts) {
    opts = opts || {};
    var bd = new Board(state), side = sideStr === "w" ? 1 : -1;
    var ms = bd.legal(side, false);
    if (!ms.length) return { move: null, score: 0, depth: 0, nodes: 0 };
    var srch = new Search(bd, opts), noise = opts.noise || 0, maxD = opts.depth || 3, done = 0, bestM = ms[0], bestV = 0;
    var t0 = Date.now();
    for (var d = 1; d <= maxD; d++) {
      srch.order(ms, 0, d > 1 ? bestM : null);
      if (!srch.root(side, d, ms, noise > 0)) break;
      done = d;
      var bi = 0; for (var i = 1; i < ms.length; i++) if (ms[i].v > ms[bi].v) bi = i;
      bestM = ms[bi]; bestV = ms[bi].v;
      if (bestV > MATE - 100) break;
      if (opts.ms && Date.now() - t0 > opts.ms * 0.45) break;   /* the next depth would not finish */
    }
    if (noise > 0) {
      var r = opts.rand || Math.random, top = -Infinity;
      for (var j = 0; j < ms.length; j++) { var s = (ms[j].v === undefined ? -MATE : ms[j].v) + (r() * 2 - 1) * noise; if (ms[j].v > MATE - 100) s += 1e6; if (s > top) { top = s; bestM = ms[j]; bestV = ms[j].v; } }
    }
    return { move: toGame(bd, state, sideStr, bestM), score: bestV, depth: done, nodes: bd.nodes };
  }
  /* the matching move object from chess.js, so the game applies it with its own rules */
  function toGame(bd, state, side, m) {
    var f = bd.g(m.f), t = bd.g(m.t), list = root.Chess.legal(state, side);
    for (var i = 0; i < list.length; i++) if (list[i].from === f && list[i].to === t) return list[i];
    return null;
  }
  /* static exchange check used by hints: legal moves for both engines must match */
  function countLegal(state, side) { return new Board(state).legal(side === "w" ? 1 : -1, false).length; }

  /* computer levels for "Đấu Với Máy": 1 is very gentle, 8 thinks for up to 3 seconds */
  var LEVELS = [
    { depth: 1, noise: 450, quiesce: false },
    { depth: 1, noise: 260 },
    { depth: 2, noise: 170 },
    { depth: 2, noise: 90 },
    { depth: 3, noise: 45 },
    { depth: 4, noise: 15, ms: 1500 },
    { depth: 6, ms: 1500 },
    { depth: 20, ms: 3000 }
  ];
  var api = { pick: pick, countLegal: countLegal, LEVELS: LEVELS, MATE: MATE };
  root.Engine = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
