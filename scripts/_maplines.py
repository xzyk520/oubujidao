import json, re, difflib
from pathlib import Path
from zhconv import convert

def norm(s):
    return re.sub(r"[^\u4e00-\u9fa5A-Za-z0-9]", "", convert(s or "", "zh-cn"))

steps = json.load(open("scripts/_steps.json", encoding="utf-8"))
order = ["序章", "第一章", "第一关下", "第二章", "第三章", "第四章", "第五章", "第六章"]
rank = {a: i for i, a in enumerate(order)}
steps.sort(key=lambda s: (rank.get(s["act"], 99), s["i"]))
spoken = [s for s in steps if s.get("text") and s.get("who")]
ASR = Path("scripts/_clip_asr")
SRC = Path(r"C:\Users\15711\Desktop\配音_统一音量")

def clip_text(folder, name):
    p = ASR / f"{folder}__{name}.json"
    return norm(json.loads(p.read_text(encoding="utf-8"))["text"]) if p.exists() else ""

def num(name):
    m = re.search(r"\.(\d+)(?:-\d+)?\.wav$", name)
    return int(m.group(1)) if m else 0

# 前缀 → (章节, 说话人)
RULES = [
    ("小吉", "小吉-序章", ["序章"], {"小吉"}),
    ("小吉", "小吉-L1", ["第一章", "第一关下"], {"小吉"}),
    ("小吉", "小吉-少年", ["第一章"], {"小吉"}),
    ("小吉", "小吉-L2", ["第二章"], {"小吉"}),
    ("小吉", "小吉-L3", ["第三章"], {"小吉"}),
    ("小吉", "小吉-L3开头", ["第三章"], {"小吉"}),
    ("小吉", "小吉-L4", ["第四章"], {"小吉"}),
    ("小吉", "小吉-L5", ["第五章"], {"小吉"}),
    ("小吉", "小吉-L6", ["第六章"], {"小吉"}),
    ("小吉", "小吉-2.4结束后", ["第二章"], {"小吉"}),
    ("小岛", "小岛", order, {"小岛"}),
    ("小布", "小布", ["第二章", "第四章"], {"小布"}),
    ("小偶", "小偶-少年部分", ["第一章"], {"小偶"}),
    ("小偶", "小偶-成年部分", ["第一关下", "第一章"], {"小偶"}),
    ("其他", "L1其他", ["第一章"], {"母亲", "父亲", "新闻主持人", "同学"}),
    ("其他", "L2&L4其他", ["第二章", "第三章", "第四章"], {"医院工作人员", "同事", "医生", "手机", "同事A", "同事B", "同事C"}),
    ("其他", "L3老板护士", ["第三章", "第五章"], {"老板", "医院工作人员", "室友A", "室友B", "室友C"}),
    ("其他", "隔壁床叔叔", order, {"？？？", "隔壁床叔叔"}),
]

result, taken = {}, {}
for folder, prefix, acts, whos in RULES:
    files = [f for f in (SRC / folder).glob("*.wav") if f.name.startswith(prefix)]
    if not files: continue
    files.sort(key=lambda f: num(f.name))
    cand = [s for s in spoken if s["act"] in acts and s["who"] in whos]
    if not cand: continue
    S, Sline = [], []
    for li, st in enumerate(cand):
        for ch in norm(st["text"]):
            S.append(ch); Sline.append(li)
    T, Tidx = [], []
    for fi, f in enumerate(files):
        for ch in clip_text(folder, f.name):
            T.append(ch); Tidx.append(fi)
    if not S or not T:
        print(f"{prefix:16s} 跳过（无文本）"); continue
    sm = difflib.SequenceMatcher(None, S, T, autojunk=False)
    score = {}
    for tag, i1, i2, j1, j2 in sm.get_opcodes():
        if tag != "equal": continue
        for i, j in zip(range(i1, i2), range(j1, j2)):
            score[(Sline[i], Tidx[j])] = score.get((Sline[i], Tidx[j]), 0) + 1
    hit = 0
    for (li, fi), cnt in sorted(score.items(), key=lambda kv: -kv[1]):
        st = cand[li]
        total = len(norm(st["text"])) or 1
        if cnt < total * 0.5: continue
        key = f'{st["act"]}|{st["i"]}'
        sim = cnt / total
        if key in result and result[key]["sim"] >= sim: continue
        if taken.get((folder, files[fi].name), 0) > sim: continue
        result[key] = {"who": st["who"], "text": st["text"], "act": st["act"], "i": st["i"],
                       "folder": folder, "file": files[fi].name, "sim": round(sim, 2)}
        taken[(folder, files[fi].name)] = sim
        hit += 1
    print(f"{prefix:16s} 片段{len(files):3d} 台词{len(cand):3d} 命中{hit:3d}")

print("\n总映射", len(result), "/", len(spoken))
json.dump(result, open("scripts/_line_map.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
