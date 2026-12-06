/* Game review: replays a finished game move by move and has Little Dragon say something kind and useful
   about each move: a great capture, a check, a piece left in danger and the better move it could have been.
   No user interface here, so Node tests can check the comments. */
(function (root) {
  "use strict";
  var Chess = root.Chess || (typeof require !== "undefined" ? require("./chess.js") : null);
  var NAMES = { P: { vi: "Tốt", en: "Pawn" }, R: { vi: "Xe", en: "Rook" }, B: { vi: "Tượng", en: "Bishop" }, N: { vi: "Mã", en: "Knight" }, Q: { vi: "Hậu", en: "Queen" }, K: { vi: "Vua", en: "King" } };
  var SIDE = { w: { vi: "trắng", en: "white" }, b: { vi: "tím", en: "purple" } };
  var VAL = { P: 1, N: 3, B: 3, R: 5, Q: 9, K: 0 };
  var MAX_MOVES = 400;

  /* a game is the level's grid and options plus the moves as [from, to]; promotion is always to a Queen */
  function record(lv, moves, extra) {
    var out = { g: lv.g.slice(), o: lv.o || {}, moves: moves.slice(0, MAX_MOVES).map(function (m) { return [m.from, m.to]; }), at: Date.now() };
    for (var k in extra || {}) out[k] = extra[k];
    return out;
  }
  /* keeps the newest few games of a profile, newest first */
  function remember(list, game, keep) {
    var a = (list || []).filter(function (x) { return x && x.at !== game.at; });
    a.unshift(game);
    return a.slice(0, keep || 3);
  }
  /* every position of the game: states[0] is the start, states[i + 1] after move i */
  function states(game) {
    var s = Chess.parse(game.g, game.o), out = [s], side = "w", ms = [];
    for (var i = 0; i < game.moves.length; i++) {
      var f = game.moves[i][0], t = game.moves[i][1], p = s.sq[f];
      if (!p) break;
      side = p.s;
      var m = Chess.legal(s, side).filter(function (x) { return x.from === f && x.to === t; })[0];
      if (!m) break;
      ms.push(m); s = Chess.apply(s, m); out.push(s);
    }
    return { states: out, moves: ms };
  }
  /* how good a move is for the side that made it, looking two half-moves ahead */
  function valueOf(s, m, side) {
    var a = Chess.apply(s, m), opp = side === "w" ? "b" : "w";
    if (!Chess.legal(a, opp).length) {
      if (Chess.kingAt(a, opp) >= 0 && Chess.inCheck(a, opp)) return 1000;
      return 0;
    }
    return -Chess.best(a, opp, 1).score;
  }
  function bestOf(s, side) {
    var ms = Chess.legal(s, side), bm = null, bv = -Infinity;
    for (var i = 0; i < ms.length; i++) { var v = valueOf(s, ms[i], side); if (v > bv) { bv = v; bm = ms[i]; } }
    return { move: bm, value: bv };
  }
  function cap(t) { return t.charAt(0).toUpperCase() + t.slice(1); }
  function nm(p) { return NAMES[p.t]; }

  /* every sentence Little Dragon can say in a review; w = who moved ({vi, en}), c/o = the two sides, x = a piece name */
  var SAY = {
    foeMate: function (w) { return { vi: w.vi + " chiếu hết. Không sao, mình xem lại để lần sau thắng nhé!", en: w.en + " gives checkmate. That's okay, let's learn for next time!" }; },
    mate: function (w) { return { vi: w.vi + " chiếu hết! Thắng rồi, tuyệt vời!", en: w.en + " gives checkmate! What a win!" }; },
    takes: function (w, o, x) { return { vi: w.vi + " bắt bạn " + x.vi + " " + o.vi + ".", en: w.en + " takes the " + o.en + " " + x.en + "." }; },
    foeCheck: function (w, o) { return { vi: w.vi + " chiếu Vua " + o.vi + ". Phải cứu Vua ngay!", en: w.en + " checks the " + o.en + " King. Save the King!" }; },
    moves: function (w) { return { vi: w.vi + " đi một bước.", en: w.en + " moves." }; },
    lost: function (c, x, b) { return { vi: "Ôi, sau nước này bạn " + x.vi + " " + c.vi + " bị bắt mất. Thử đi bạn " + b.vi + " theo mũi tên hồng nhé!", en: "Oh, after this move the " + c.en + " " + x.en + " can be taken. Try the " + b.en + " along the pink arrow!" }; },
    better: function (b) { return { vi: "Nước này chưa hay lắm. Đi bạn " + b.vi + " theo mũi tên hồng sẽ tốt hơn đó!", en: "Not the best move. Moving the " + b.en + " along the pink arrow is better!" }; },
    bigTake: function (w, o, x) { return { vi: w.vi + " bắt được bạn " + x.vi + " " + o.vi + ". Giỏi quá!", en: w.en + " takes the " + o.en + " " + x.en + ". Great job!" }; },
    promo: function (w) { return { vi: w.vi + " về đích và biến thành Hoàng Hậu!", en: w.en + " reaches the end and becomes a Queen!" }; },
    castle: function (c) { return { vi: "Nhập thành! Vua " + c.vi + " trốn vào góc an toàn.", en: "Castling! The " + c.en + " King hides in a safe corner." }; },
    check: function (w, o) { return { vi: w.vi + " chiếu Vua " + o.vi + "!", en: w.en + " checks the " + o.en + " King!" }; },
    escape: function (w) { return { vi: w.vi + " chạy khỏi nguy hiểm. Khéo lắm!", en: w.en + " runs away from danger. Clever!" }; },
    solid: function (w) { return { vi: w.vi + " đi một nước chắc chắn.", en: w.en + " makes a solid move." }; },
    open: { vi: "Mình cùng xem lại ván vừa chơi nhé! Chạm nút ▶ để xem từng nước.", en: "Let's watch the game again! Tap ▶ to see each move." }
  };
  function whoIs(t, side) { return { vi: "Bạn " + NAMES[t].vi + " " + SIDE[side].vi, en: "The " + SIDE[side].en + " " + NAMES[t].en }; }
  function put(r, m) { r.vi = m.vi; r.en = m.en; return r; }

  /* one comment for a move. coach is the side whose moves get advice ("w" against a bot, "both" for two players) */
  function comment(s, m, coach) {
    var p = s.sq[m.from], side = p.s, opp = side === "w" ? "b" : "w", a = Chess.apply(s, m), c = SIDE[side], o = SIDE[opp];
    var taken = m.cap !== undefined ? s.sq[m.cap] : null, promo = a.sq[m.to].t !== p.t;
    var oppMoves = Chess.legal(a, opp), mate = !oppMoves.length && Chess.kingAt(a, opp) >= 0 && Chess.inCheck(a, opp);
    var check = !mate && Chess.kingAt(a, opp) >= 0 && Chess.inCheck(a, opp);
    var who = whoIs(p.t, side), r = { side: side, kind: "move", from: m.from, to: m.to };
    var coached = coach === "both" || coach === side;

    if (mate && !coached) { r.kind = "foe"; return put(r, SAY.foeMate(who)); }
    if (mate) { r.kind = "great"; return put(r, SAY.mate(who)); }
    if (!coached) {
      r.kind = "foe";
      return put(r, taken ? SAY.takes(who, o, nm(taken)) : check ? SAY.foeCheck(who, o) : SAY.moves(who));
    }
    var best = bestOf(s, side), mine = valueOf(s, m, side), loss = best.value - mine;
    var reply = oppMoves.length ? Chess.best(a, opp, 1).move : null, lost = reply && reply.cap !== undefined ? a.sq[reply.cap] : null;
    if (loss >= 2.5 && best.move && !(best.move.from === m.from && best.move.to === m.to)) {
      r.kind = "oops"; r.better = { from: best.move.from, to: best.move.to };
      var bp = nm(s.sq[best.move.from]);
      return put(r, lost && VAL[lost.t] >= 3 ? SAY.lost(c, nm(lost), bp) : SAY.better(bp));
    }
    if (taken && VAL[taken.t] >= 3 && loss < 1) { r.kind = "great"; return put(r, SAY.bigTake(who, o, nm(taken))); }
    if (promo) { r.kind = "great"; return put(r, SAY.promo(who)); }
    if (m.castle) { r.kind = "good"; return put(r, SAY.castle(c)); }
    if (check) { r.kind = "good"; return put(r, SAY.check(who, o)); }
    if (taken) { r.kind = "good"; return put(r, SAY.takes(who, o, nm(taken))); }
    if (Chess.attacked(s, m.from, opp) && !Chess.attacked(a, m.to, opp) && VAL[p.t] >= 3) { r.kind = "good"; return put(r, SAY.escape(who)); }
    if (loss < .5) { r.kind = "good"; return put(r, SAY.solid(who)); }
    return put(r, SAY.moves(who));
  }
  function summary(great, oops) {
    return {
      great: great, oops: oops,
      vi: "Ván này có " + great + " nước rất hay" + (oops ? " và " + oops + " nước cần cẩn thận hơn" : "") + ". " + (oops ? "Lần sau mình nhìn kỹ các ô đỏ nhé!" : "Bạn chơi giỏi lắm!"),
      en: "This game had " + great + (great === 1 ? " great move" : " great moves") + (oops ? " and " + oops + (oops === 1 ? " move" : " moves") + " to be careful with" : "") + ". " + (oops ? "Next time, watch the red squares!" : "You played very well!")
    };
  }
  /* all the sentences above for every piece and side, for the list of lines to record */
  function phrases() {
    var out = [SAY.open], T = "PRBNQK".split(""), X = "PRBNQ".split("");
    ["w", "b"].forEach(function (side) {
      var opp = side === "w" ? "b" : "w", c = SIDE[side], o = SIDE[opp];
      out.push(SAY.castle(c));
      T.forEach(function (t) {
        var w = whoIs(t, side);
        [SAY.foeMate(w), SAY.mate(w), SAY.foeCheck(w, o), SAY.moves(w), SAY.promo(w), SAY.check(w, o), SAY.escape(w), SAY.solid(w)].forEach(function (m) { out.push(m); });
        X.forEach(function (x) { out.push(SAY.takes(w, o, NAMES[x]), SAY.bigTake(w, o, NAMES[x])); });
      });
      X.forEach(function (x) { T.forEach(function (b) { out.push(SAY.lost(c, NAMES[x], NAMES[b])); }); });
    });
    T.forEach(function (b) { out.push(SAY.better(NAMES[b])); });
    for (var g = 0; g <= 5; g++) for (var k = 0; k <= 3; k++) out.push(summary(g, k));
    return out;
  }
  /* the whole review: a comment for every move plus a short summary for the coached side(s) */
  function analyze(game, coach) {
    var st = states(game), out = [];
    for (var i = 0; i < st.moves.length; i++) out.push(comment(st.states[i], st.moves[i], coach || "w"));
    var mine = out.filter(function (x) { return coach === "both" || x.side === (coach || "w"); });
    var great = mine.filter(function (x) { return x.kind === "great"; }).length, oops = mine.filter(function (x) { return x.kind === "oops"; }).length;
    var sum = summary(great, oops);
    return { states: st.states, moves: st.moves, notes: out, summary: sum };
  }
  var api = { phrases: phrases, SAY: SAY, record: record, remember: remember, states: states, analyze: analyze, comment: comment, MAX_MOVES: MAX_MOVES };
  root.Review = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
