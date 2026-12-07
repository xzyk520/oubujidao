import json, re, difflib
from pathlib import Path

def norm_chars(s):
    return [c for c in (s or "") if re.match(r"[\u4e00-\u9fa5A-Za-z0-9]", c)]

steps = json.load(open("scripts/_steps.json", encoding="utf-8"))
acts_order = ["序章", "第一章", "第一关下", "第二章", "第三章", "第四章", "第五章", "第六章"]
rank = {a: i for i, a in enumerate(acts_order)}
steps.sort(key=lambda s: (rank.get(s["act"], 99), s["i"]))

MAP = [
    ("xj__小吉-序章", ["序章"], ["小吉"]),
    ("xj__小吉-L1", ["第一章", "第一关下"], ["小吉"]),
    ("xj__小吉-少年", ["第一章"], ["小吉"]),
    ("xj__小吉-L2", ["第二章"], ["小吉"]),
    ("xj__小吉-L3", ["第三章"], ["小吉"]),
    ("xj__小吉-L3开头-又是普通的一天", ["第三章"], ["小吉"]),
    ("xj__小吉-L4", ["第四章"], ["小吉"]),
    ("xj__小吉-L5", ["第五章"], ["小吉"]),
    ("xj__小吉-L6", ["第六章"], ["小吉"]),
    ("xj__小吉-2_4结束后-到了", ["第二章"], ["小吉"]),
    ("xd__小岛", acts_order, ["小岛"]),
    ("xb__小布", ["第二章", "第四章"], ["小布"]),
    ("xo__小偶-少年部分", ["第一章"], ["小偶"]),
    ("xo__小偶-成年部分", ["第一关下", "第一章"], ["小偶"]),
    ("qt__L1其他_父母吵架_采访_", ["第一章"], ["母亲", "父亲", "新闻主持人", "同学"]),
    ("qt__L2_L4其他_护士电话_同事_", ["第二章", "第三章", "第四章"], ["医院工作人员", "护士", "同事", "同事A", "同事B", "同事C", "医生", "手机"]),
    ("qt__L3老板护士_L5室友", ["第三章", "第五章"], ["老板", "医院工作人员", "室友A", "室友B", "室友C"]),
]

asr_dir = Path("scripts/_asr")
result = {}
report = []

for stem, acts, whos in MAP:
    f = asr_dir / (stem + ".json")
    if not f.exists(): continue
    data = json.loads(f.read_text(encoding="utf-8"))

    # transcript chars with times
    T, Ttime = [], []
    for seg in data["segments"]:
        words = seg.get("words") or []
        if words:
            for w in words:
                chars = norm_chars(w["w"])
                if not chars: continue
                span = max(0.001, (w["e"] - w["t"]) / len(chars))
                for k, ch in enumerate(chars):
                    T.append(ch); Ttime.append((w["t"] + k * span, w["t"] + (k + 1) * span))
        else:
            chars = norm_chars(seg["text"])
            if not chars: continue
            span = max(0.001, (seg["e"] - seg["t"]) / len(chars))
            for k, ch in enumerate(chars):
                T.append(ch); Ttime.append((seg["t"] + k * span, seg["t"] + (k + 1) * span))

    cand = [s for s in steps if s["act"] in acts and s["who"] in whos]
    S, Sline = [], []
    for li, st in enumerate(cand):
        for ch in norm_chars(st["text"]):
            S.append(ch); Sline.append(li)
    if not S or not T:
        report.append((stem, len(T), len(cand), 0)); continue

    sm = difflib.SequenceMatcher(None, S, T, autojunk=False)
    spans = {}
    for tag, i1, i2, j1, j2 in sm.get_opcodes():
        if tag != "equal": continue
        for i, j in zip(range(i1, i2), range(j1, j2)):
            li = Sline[i]
            if li not in spans: spans[li] = [j, j]
            else: spans[li][1] = j

    hit = 0
    for li, (j1, j2) in spans.items():
        st = cand[li]
        total = len(norm_chars(st["text"]))
        if total == 0: continue
        if (j2 - j1 + 1) < total * 0.55: continue
        t0 = Ttime[j1][0] - 0.10
        t1 = Ttime[j2][1] + 0.18
        key = "".join(norm_chars(st["text"]))
        if key in result: continue
        result[key] = {"file": stem, "t": round(max(0, t0), 2), "e": round(t1, 2),
                       "who": st["who"], "text": st["text"], "act": st["act"], "i": st["i"]}
        hit += 1
    report.append((stem, len(T), len(cand), hit))

for stem, nt, nc, hit in report:
    print(f"{stem:34s} 字符{nt:5d} 候选{nc:3d} 命中{hit:3d}")
print("总匹配", len(result), " 有说话人的台词步", len([s for s in steps if s["text"] and s["who"]]))
json.dump(result, open("scripts/_align.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
