"""X-Wines（CC0）の一覧から js/wines.txt を作る。
使い方: python -I tools/wine.py XWines_Full_100K_wines.csv
元のデータは https://github.com/rogerioxavier/X-Wines にある（36MBあるので、ここには入れない）"""
import csv, ast, sys, re, os, collections
sys.stdout.reconfigure(encoding="utf-8")
here = os.path.dirname(os.path.abspath(__file__))
T = {"country": {}, "region": {}, "grape": {}}; now = None
for l in open(os.path.join(here, "wine-names.txt"), encoding="utf-8"):
    l = l.rstrip("\n")
    if not l or l.startswith("# "): continue
    if l[0] == "[": now = l[1:-1]; continue
    c = p = ""
    if now == "region": c, p, l = l.split("|", 2)
    for kv in l.split(";"):
        k, v = kv.split("=", 1)
        if now == "region": T[now][c, k] = " ".join(x for x in (p, v) if x)
        else: T[now][k] = v
flat = lambda s: re.sub(r"[|\t\n~^]", " ", re.sub(r"\s+", " ", s)).strip()
areas, grapes = {}, {}
ix = lambda d, v: d.setdefault(v, len(d))
b36 = lambda n: "0" if not n else "".join(reversed([(n := n // 36, "0123456789abcdefghijklmnopqrstuvwxyz"[r])[1] for r in iter(lambda: n % 36 if n else None, None)]))
TYPE = {"Red": "r", "White": "w", "Sparkling": "s", "Rosé": "p", "Dessert": "d", "Dessert/Port": "f"}
BODY = {"Very light-bodied": "1", "Light-bodied": "2", "Medium-bodied": "3", "Full-bodied": "4", "Very full-bodied": "5"}
FOOD = {"Beef": "b", "Lamb": "l", "Veal": "v", "Pork": "p", "Poultry": "c", "Game Meat": "g", "Cured Meat": "h", "Pasta": "a", "Shellfish": "s", "Rich Fish": "f", "Lean Fish": "n", "Vegetarian": "y", "Spicy Food": "i", "Soft Cheese": "k", "Hard Cheese": "k", "Maturated Cheese": "k", "Goat Cheese": "k", "Blue Cheese": "k", "Mushrooms": "m", "Appetizer": "t", "Sweet Dessert": "d", "Fruit Dessert": "d", "Dessert": "d"}
W = collections.OrderedDict(); hit = n = 0
for x in csv.DictReader(open(sys.argv[1], encoding="utf-8")):
    n += 1; c, r = x["Country"], x["RegionName"]; j = T["region"].get((c, r)); m = None if j is not None else re.match(r"(.+?) (1er|Grand) Cru '(.+)'$", r)
    if m and (c, m[1]) in T["region"]: j = T["region"][c, m[1]] + (" プルミエ・クリュ " if m[2] == "1er" else " グラン・クリュ ") + flat(m[3])
    hit += j is not None
    a = " ".join(v for v in (T["country"].get(c, c), re.sub(r"\s*\([^)]*\)", "", flat(r)) if j is None else j) if v)
    g = list(dict.fromkeys(T["grape"].get(v, flat(v)) for v in ast.literal_eval(x["Grapes"])))[:5]
    f = "".join(dict.fromkeys(FOOD[h] for h in ast.literal_eval(x["Harmonize"]) if h in FOOD))[:4]
    y = min(35, len(ast.literal_eval(x["Vintages"])))
    row = (y, flat(x["WineName"]), TYPE[x["Type"]] + BODY[x["Body"]] + x["Acidity"][0].lower() + b36(y) + b36(ix(areas, a)) + "," + ".".join(b36(ix(grapes, v)) for v in g) + "," + f)
    W.setdefault(flat(x["WineryName"]), []).append(row)
out = ["^".join(areas), "^".join(grapes)]
for w, l in W.items(): out.append(w + "^" + "^".join(f"{b}~{c}" for _, b, c in sorted(l, key=lambda t: -t[0])))
s = "\n".join(out); open(os.path.join(here, "..", "js", "wines.txt"), "w", encoding="utf-8", newline="\n").write(s)
import gzip
print(n, "本", len(W), "生産者 産地の日本語", f"{hit/n:.1%}", "大きさ", len(s.encode()) >> 10, "KB 圧縮", len(gzip.compress(s.encode())) >> 10, "KB")
rest = collections.Counter()
for x in csv.DictReader(open(sys.argv[1], encoding="utf-8")):
    if (x["Country"], x["RegionName"]) not in T["region"]: rest[x["Country"] + "/" + x["RegionName"]] += 1
print("日本語にしていない産地", rest.most_common(130))
print("日本語にしていない品種", [g for g in grapes if re.match(r"[A-Za-z]", g)][:40])
