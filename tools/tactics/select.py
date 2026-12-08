"""Pick kid-friendly puzzles per theme from all.jsonl and write app/js/core/tactics.js"""
import json, random, sys, os, chess
HERE = os.path.dirname(os.path.abspath(__file__))
rng = random.Random(5)
rows = [json.loads(l) for l in open(os.path.join(HERE, "all.jsonl"))]
seen = set(); uniq = []
for r in rows:
    k = r["fen"].split()[0]
    if k in seen: continue
    seen.add(k); uniq.append(r)

def first_is_capture(r):
    b = chess.Board(r["fen"]); return b.is_capture(chess.Move.from_uci(r["line"][0]))
def mover(r):
    b = chess.Board(r["fen"]); return b.piece_at(chess.Move.from_uci(r["line"][0]).from_square).piece_type
def white_hanging(r):
    """white pieces already attacked and undefended: distracting for a child"""
    b = chess.Board(r["fen"]); n = 0
    for s, p in b.piece_map().items():
        if p.color == chess.WHITE and p.piece_type != chess.KING and b.is_attacked_by(chess.BLACK, s) and not b.is_attacked_by(chess.WHITE, s): n += 1
    return n
def black_hanging(r):
    b = chess.Board(r["fen"]); n = 0
    for s, p in b.piece_map().items():
        if p.color == chess.BLACK and p.piece_type not in (chess.KING, chess.PAWN) and b.is_attacked_by(chess.WHITE, s) and not b.is_attacked_by(chess.BLACK, s): n += 1
    return n

def pick(theme_names, count, maxn, cond=lambda r: True, by_mover=True):
    pool = [r for r in uniq if r["theme"] in theme_names and r["n"] <= maxn and cond(r) and white_hanging(r) == 0]
    rng.shuffle(pool)
    pool.sort(key=lambda r: r["n"])
    out, used = [], {}
    for r in pool:
        m = mover(r)
        if by_mover and used.get(m, 0) >= max(3, count // 3): continue
        out.append(r); used[m] = used.get(m, 0) + 1
        if len(out) == count: break
    return sorted(out, key=lambda r: (len(r["line"]), r["n"]))

T = {}
T["free"] = pick({"hanging"}, 8, 6, lambda r: black_hanging(r) == 1)
T["mate1"] = pick({"mate1"}, 10, 7)
T["fork_knight"] = pick({"fork_knight"}, 8, 6, lambda r: not first_is_capture(r) and black_hanging(r) == 0, by_mover=False)
others = pick({"fork_rook", "fork_bishop", "fork_pawn"}, 4, 8, lambda r: not first_is_capture(r) and black_hanging(r) == 0, by_mover=False)
T["fork"] = sorted(others + pick({"fork_queen"}, 8 - len(others), 6, lambda r: not first_is_capture(r) and black_hanging(r) == 0, by_mover=False), key=lambda r: r["n"])
T["pin"] = pick({"pin"}, 8, 6, lambda r: not first_is_capture(r) and black_hanging(r) == 0)
T["skewer"] = pick({"skewer"}, 8, 6, lambda r: not first_is_capture(r) and black_hanging(r) == 0)
T["discovered"] = pick({"discovered"}, 8, 7, lambda r: black_hanging(r) == 0)
T["mate2"] = pick({"mate2"}, 8, 8)
for k, v in T.items(): print(k, len(v), [r["n"] for r in v], file=sys.stderr)

def legal_count(r):
    return len({(m.from_square, m.to_square) for m in chess.Board(r["fen"]).legal_moves})

out = {}
for k, v in T.items():
    out[k] = [[r["fen"].split()[0], " ".join(r["line"]), " ".join(r["ok"]) if len(r["line"]) > 1 or k.startswith("mate") else "", legal_count(r)] for r in v]
json.dump(out, open(os.path.join(HERE, "picked.json"), "w"), indent=1)
