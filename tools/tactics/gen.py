"""Generate kid-friendly chess tactic puzzles, verified with Stockfish.
Usage: python3 -I gen.py OUT.jsonl N SEED
Positions are sparse and random but planted around a motif; Stockfish decides if the
first move is the unique winning move, and a classifier names the motif."""
import sys, os, random, json, chess, chess.engine

OUT, N, SEED = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
MODE = sys.argv[4] if len(sys.argv) > 4 else "random"
rng = random.Random(SEED)
VAL = {chess.PAWN: 1, chess.KNIGHT: 3, chess.BISHOP: 3, chess.ROOK: 5, chess.QUEEN: 9, chess.KING: 100}
eng = chess.engine.SimpleEngine.popen_uci(os.environ.get("STOCKFISH", "stockfish"))
eng.configure({"Threads": 1, "Hash": 32})

def rand_pos():
    b = chess.Board(None)
    b.turn = chess.WHITE
    sq = list(range(64)); rng.shuffle(sq)
    def put(piece, color, allow=lambda s: True):
        for s in list(sq):
            if b.piece_at(s) is None and allow(s):
                b.set_piece_at(s, chess.Piece(piece, color)); sq.remove(s); return s
    put(chess.KING, chess.WHITE); put(chess.KING, chess.BLACK)
    pawnok = lambda s: 8 <= s < 56
    wp = rng.choice([[chess.KNIGHT], [chess.BISHOP], [chess.ROOK], [chess.QUEEN], [chess.KNIGHT, chess.ROOK], [chess.BISHOP, chess.ROOK],
                     [chess.QUEEN, chess.KNIGHT], [chess.ROOK, chess.ROOK], [chess.QUEEN, chess.BISHOP], [chess.KNIGHT, chess.BISHOP]])
    bp = rng.choice([[chess.QUEEN], [chess.ROOK], [chess.QUEEN, chess.ROOK], [chess.ROOK, chess.KNIGHT], [chess.QUEEN, chess.BISHOP],
                     [chess.ROOK, chess.BISHOP], [chess.QUEEN, chess.KNIGHT], [chess.ROOK, chess.ROOK], [chess.KNIGHT, chess.BISHOP]])
    for p in wp: put(p, chess.WHITE)
    for p in bp: put(p, chess.BLACK)
    for _ in range(rng.choice([0, 1, 2, 2, 3])): put(chess.PAWN, chess.WHITE, pawnok)
    for _ in range(rng.choice([0, 1, 2, 2, 3])): put(chess.PAWN, chess.BLACK, pawnok)
    b.castling_rights = 0
    return b


def on(f, r): return 0 <= f < 8 and 0 <= r < 8
def plant():
    """place a motif, then a few random extras"""
    b = chess.Board(None); b.turn = chess.WHITE; b.castling_rights = 0
    def free(s): return b.piece_at(s) is None
    def P(t, c, s): b.set_piece_at(s, chess.Piece(t, c))
    rs = lambda: rng.randrange(64)
    if MODE == "fork_knight":
        F = rs(); hops = [s for s in chess.SquareSet(chess.BB_KNIGHT_ATTACKS[F])]
        if len(hops) < 3: return None
        a, c2 = rng.sample(hops, 2)
        P(chess.KING, chess.BLACK, a); P(rng.choice([chess.QUEEN, chess.ROOK]), chess.BLACK, c2)
        src = [s for s in chess.SquareSet(chess.BB_KNIGHT_ATTACKS[F]) if free(s)]
        P(chess.KNIGHT, chess.WHITE, rng.choice(src))
    elif MODE in ("skewer", "pin"):
        t = rng.choice([chess.ROOK, chess.BISHOP, chess.QUEEN])
        dirs = [(1,0),(-1,0),(0,1),(0,-1)] if t == chess.ROOK else [(1,1),(1,-1),(-1,1),(-1,-1)] if t == chess.BISHOP else [(1,0),(-1,0),(0,1),(0,-1),(1,1),(1,-1),(-1,1),(-1,-1)]
        df, dr = rng.choice(dirs); f, r = rng.randrange(8), rng.randrange(8)
        k1, k2, k3 = rng.randint(1, 3), rng.randint(1, 3), rng.randint(1, 3)
        A = (f, r); B = (f + df * k1, r + dr * k1); C = (B[0] + df * k2, B[1] + dr * k2)
        if not (on(*B) and on(*C)): return None
        sq = lambda x: chess.square(*x)
        if MODE == "skewer":
            front, back = chess.KING, rng.choice([chess.QUEEN, chess.ROOK, chess.ROOK, chess.BISHOP, chess.KNIGHT])
        else:
            front, back = rng.choice([chess.KNIGHT, chess.BISHOP, chess.ROOK]), rng.choice([chess.KING, chess.QUEEN])
        P(front, chess.BLACK, sq(B)); P(back, chess.BLACK, sq(C))
        # white slider must be able to reach A in one move from somewhere off the line
        P(t, chess.WHITE, sq(A))
        reach = [s for s in b.attacks(sq(A)) if free(s) and s not in chess.SquareSet(chess.ray(sq(A), sq(B)))]
        if not reach: return None
        b.remove_piece_at(sq(A)); P(t, chess.WHITE, rng.choice(reach))
    elif MODE == "discovered":
        t = rng.choice([chess.ROOK, chess.BISHOP, chess.QUEEN])
        dirs = [(1,0),(-1,0),(0,1),(0,-1)] if t == chess.ROOK else [(1,1),(1,-1),(-1,1),(-1,-1)] if t == chess.BISHOP else [(1,0),(0,1),(1,1),(-1,1)]
        df, dr = rng.choice(dirs); f, r = rng.randrange(8), rng.randrange(8)
        k1, k2 = rng.randint(1, 3), rng.randint(1, 4)
        A = (f, r); B = (f + df * k1, r + dr * k1); C = (B[0] + df * k2, B[1] + dr * k2)
        if not (on(*B) and on(*C)): return None
        P(t, chess.WHITE, chess.square(*A)); P(rng.choice([chess.KNIGHT, chess.BISHOP, chess.ROOK, chess.PAWN]), chess.WHITE, chess.square(*B))
        P(rng.choice([chess.KING, chess.QUEEN]), chess.BLACK, chess.square(*C))
    elif MODE == "fork_pawn":
        f, r = rng.randrange(1, 7), rng.randrange(2, 6)   # pawn goes to (f, r) and forks (f-1, r+1) & (f+1, r+1)
        P(chess.PAWN, chess.WHITE, chess.square(f, r - 1 if r > 2 or rng.random() < .5 else r - 1))
        a, c2 = rng.sample([chess.KNIGHT, chess.BISHOP, chess.ROOK, chess.QUEEN, chess.ROOK], 2)
        P(a, chess.BLACK, chess.square(f - 1, r + 1)); P(c2, chess.BLACK, chess.square(f + 1, r + 1))
    elif MODE == "fork_queen":
        F = rs(); P(chess.QUEEN, chess.WHITE, F)
        tg = [s for s in b.attacks(F)]
        if len(tg) < 6: return None
        a, c2 = rng.sample(tg, 2)
        b.remove_piece_at(F)
        if chess.square_distance(a, c2) < 2: return None
        P(chess.KING, chess.BLACK, a); P(rng.choice([chess.ROOK, chess.BISHOP, chess.KNIGHT]), chess.BLACK, c2)
        src = [s for s in chess.SquareSet(chess.BB_RANK_ATTACKS[F][0] if False else 0)]
        P(chess.QUEEN, chess.WHITE, F)
        reach = [s for s in b.attacks(F) if free(s) and not (set(b.attacks(s)) & {a})]
        b.remove_piece_at(F)
        if not reach: return None
        P(chess.QUEEN, chess.WHITE, rng.choice(reach))
    elif MODE == "mate":
        edge = rng.choice(["r8", "r1f", "fa", "fh"])
        k = chess.square(rng.randrange(8), 7) if edge == "r8" else chess.square(rng.randrange(8), 7) if edge == "r1f" else chess.square(0, rng.randrange(8)) if edge == "fa" else chess.square(7, rng.randrange(8))
        P(chess.KING, chess.BLACK, k)
        # some of the king's own pawns in front
        for d in rng.sample([-9, -8, -7, 1, -1], rng.randint(0, 3)):
            s = k + d
            if 8 <= s < 56 and free(s) and chess.square_distance(s, k) == 1: P(chess.PAWN, chess.BLACK, s)
        for t in rng.choice([[chess.QUEEN], [chess.ROOK, chess.ROOK], [chess.QUEEN, chess.ROOK], [chess.ROOK, chess.BISHOP], [chess.QUEEN, chess.KNIGHT], [chess.ROOK, chess.KNIGHT], [chess.QUEEN, chess.BISHOP]]):
            s = [x for x in range(64) if free(x) and chess.square_distance(x, k) <= 4]; P(t, chess.WHITE, rng.choice(s))
        if rng.random() < .6:
            s = [x for x in range(64) if free(x)]; P(rng.choice([chess.ROOK, chess.KNIGHT, chess.BISHOP, chess.QUEEN]), chess.BLACK, rng.choice(s))
    else:
        return None
    if b.king(chess.BLACK) is None:
        s = [x for x in range(64) if free(x)]; P(chess.KING, chess.BLACK, rng.choice(s))
    s = [x for x in range(64) if free(x)]; P(chess.KING, chess.WHITE, rng.choice(s))
    extras = rng.choice([[], [(chess.PAWN, chess.BLACK)], [(chess.PAWN, chess.WHITE)], [(chess.ROOK, chess.WHITE)], [(chess.KNIGHT, chess.BLACK), (chess.PAWN, chess.WHITE)],
                         [(chess.BISHOP, chess.BLACK)], [(chess.PAWN, chess.BLACK), (chess.PAWN, chess.WHITE), (chess.PAWN, chess.WHITE)]])
    for t, c in extras:
        s = [x for x in range(64) if free(x) and (t != chess.PAWN or 8 <= x < 56)]; P(t, c, rng.choice(s))
    return b

def score(info):
    return info["score"].white().score(mate_score=100000)

def material(b, color):
    return sum(VAL[p.piece_type] for p in b.piece_map().values() if p.color == color and p.piece_type != chess.KING)

def attacked_targets(b, sq):
    """black pieces attacked by the white piece on sq"""
    return [t for t in b.attacks(sq) if b.piece_at(t) and b.piece_at(t).color == chess.BLACK]

def classify(b0, line, mate):
    m = line[0]
    if mate == 1: return "mate1"
    if mate == 2: return "mate2"
    if len(line) < 3 and not b0.is_capture(m): return None
    b1 = b0.copy(); b1.push(m)
    mover = b1.piece_at(m.to_square)
    if len(line) == 1:
        return "hanging"
    r, m2 = line[1], line[2]
    b2 = b1.copy(); b2.push(r)
    if not b2.is_capture(m2): return None
    target = m2.to_square
    # skewer: slider gives check/attacks big piece, piece behind on the ray is taken
    if mover.piece_type in (chess.BISHOP, chess.ROOK, chess.QUEEN) and m2.from_square == m.to_square:
        if b1.is_check() and b0.piece_at(r.from_square).piece_type == chess.KING:
            ray = chess.ray(m.to_square, r.from_square)
            if ray and target in chess.SquareSet(ray) and chess.square_distance(m.to_square, target) > chess.square_distance(m.to_square, r.from_square):
                return "skewer"
    # discovered: another white slider now attacks through the vacated square
    for s in b1.pieces(chess.BISHOP, chess.WHITE) | b1.pieces(chess.ROOK, chess.WHITE) | b1.pieces(chess.QUEEN, chess.WHITE):
        if s == m.to_square: continue
        before = set(b0.attacks(s)); after = set(b1.attacks(s))
        newly = [t for t in after - before if b1.piece_at(t) and b1.piece_at(t).color == chess.BLACK and b1.piece_at(t).piece_type in (chess.KING, chess.QUEEN, chess.ROOK)]
        if newly and m.from_square in chess.SquareSet(chess.between(s, newly[0])):
            return "discovered"
    # fork: moved piece attacks two worthwhile targets, then takes one
    tg = [t for t in attacked_targets(b1, m.to_square) if VAL[b1.piece_at(t).piece_type] >= 3]
    worth = [t for t in tg if VAL[b1.piece_at(t).piece_type] > VAL[mover.piece_type] or not b1.is_attacked_by(chess.BLACK, t) or b1.piece_at(t).piece_type == chess.KING]
    if len(worth) >= 2 and m2.from_square == m.to_square:
        return "fork_" + chess.piece_name(mover.piece_type)
    # pin: moved slider attacks X with K/Q behind; X can't escape; then X is captured
    if mover.piece_type in (chess.BISHOP, chess.ROOK, chess.QUEEN):
        x = target
        if b1.piece_at(x) is not None and b1.piece_at(x).color == chess.BLACK and b1.is_pinned(chess.BLACK, x) and x in b1.attacks(m.to_square):
            return "pin"
        if b1.piece_at(x) is not None and x in b1.attacks(m.to_square):
            rayset = chess.SquareSet(chess.ray(m.to_square, x))
            for t in rayset:
                p = b1.piece_at(t)
                if p and p.color == chess.BLACK and t != x and chess.square_distance(m.to_square, t) > chess.square_distance(m.to_square, x) and \
                        chess.SquareSet(chess.between(m.to_square, t)) & chess.SquareSet(b1.occupied) == chess.SquareSet([x]) and \
                        VAL[p.piece_type] > VAL[b1.piece_at(x).piece_type]:
                    return "pin"
    return None

seen = set(); found = 0; tried = 0
with open(OUT, "a") as f:
    while tried < N:
        b = rand_pos() if MODE == "random" else plant()
        if b is None: continue
        if not b.is_valid() or b.is_check() or b.was_into_check(): continue
        # black should not be already hanging lots: we want one clear idea
        tried += 1
        try:
            infos = eng.analyse(b, chess.engine.Limit(depth=11), multipv=3)
        except Exception:
            continue
        if len(infos) < 2 or "pv" not in infos[0]: continue
        s1, s2 = score(infos[0]), score(infos[1])
        mate = infos[0]["score"].white().mate()
        if mate is not None and mate <= 0: continue
        if mate is None and (s1 < 250 or s1 - s2 < 300): continue
        if mate is not None and score(infos[1]) > 90000 and mate == 1: pass  # several mates in 1 are fine
        elif mate is not None and s1 - s2 < 300: continue
        # the side to move must not be winning already by a lot without the tactic
        base = material(b, chess.WHITE) - material(b, chess.BLACK)
        pv = infos[0]["pv"]
        if mate == 1: line = pv[:1]
        elif mate == 2: line = pv[:3]
        else:
            first = pv[0]
            if b.is_capture(first):
                cap = b.piece_at(first.to_square) or chess.Piece(chess.PAWN, chess.BLACK)
                b1 = b.copy(); b1.push(first)
                if VAL[cap.piece_type] >= 3 and not b1.is_attacked_by(chess.BLACK, first.to_square): line = pv[:1]
                else: line = pv[:3]
            else: line = pv[:3]
        if len(line) not in (1, 3) or any(mv.promotion for mv in line): continue
        if mate is None and len(line) == 3:
            bb = b.copy(); [bb.push(x) for x in line]
            gain = (material(bb, chess.WHITE) - material(bb, chess.BLACK)) - base
            if gain < 2: continue
            # final capture: which moves also work?
            bm = b.copy(); bm.push(line[0]); bm.push(line[1])
            fin = eng.analyse(bm, chess.engine.Limit(depth=10), multipv=4)
            best = score(fin[0])
            ok = [i["pv"][0].uci() for i in fin if score(i) >= best - 60]
            if len(fin) > len(ok) and best - max(score(i) for i in fin if i["pv"][0].uci() not in ok) < 150: continue
        else:
            ok = []
        if mate == 2:
            bm = b.copy(); bm.push(line[0]); bm.push(line[1])
            ok = [mv.uci() for mv in bm.legal_moves if (lambda c: (c.push(mv), c.is_checkmate())[1])(bm.copy())]
        theme = classify(b, line, mate)
        if not theme: continue
        key = b.board_fen()
        if key in seen: continue
        seen.add(key)
        n = len(b.piece_map())
        rec = {"theme": theme, "fen": b.fen(), "line": [x.uci() for x in line], "ok": ok, "n": n, "eval": s1, "gap": s1 - s2}
        f.write(json.dumps(rec) + "\n"); f.flush(); found += 1
eng.quit()
print("tried", tried, "found", found)
