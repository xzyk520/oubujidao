import json, re, difflib
from pathlib import Path
from zhconv import convert

def norm(s): return re.sub(r"[^\u4e00-\u9fa5A-Za-z0-9]", "", convert(s or "", "zh-cn"))
def num(n):
    m = re.search(r"\.(\d+)(?:-\d+)?\.wav$", n); return int(m.group(1)) if m else 0

res = json.load(open("scripts/_line_map.json", encoding="utf-8"))
steps = json.load(open("scripts/_steps.json", encoding="utf-8"))
order = ["序章","第一章","第一关下","第二章","第三章","第四章","第五章","第六章"]
rank = {a:i for i,a in enumerate(order)}
steps.sort(key=lambda s:(rank.get(s["act"],99), s["i"]))
spoken = [s for s in steps if s.get("text") and s.get("who")]
ASR = Path("scripts/_clip_asr"); SRC = Path(r"C:\Users\15711\Desktop\配音_统一音量")

def clip_text(folder,name):
    p = ASR / f"{folder}__{name}.json"
    return norm(json.loads(p.read_text(encoding="utf-8"))["text"]) if p.exists() else ""

RULES = json.load(open("scripts/_rules.json", encoding="utf-8")) if Path("scripts/_rules.json").exists() else None
RULES = [
 ("小吉","小吉-序章",["序章"],{"小吉"}),("小吉","小吉-L1",["第一章","第一关下"],{"小吉"}),
 ("小吉","小吉-少年",["第一章"],{"小吉"}),("小吉","小吉-L2",["第二章"],{"小吉"}),
 ("小吉","小吉-L3",["第三章"],{"小吉"}),("小吉","小吉-L3开头",["第三章"],{"小吉"}),
 ("小吉","小吉-L4",["第四章"],{"小吉"}),("小吉","小吉-L5",["第五章"],{"小吉"}),
 ("小吉","小吉-L6",["第六章"],{"小吉"}),("小吉","小吉-2.4结束后",["第二章"],{"小吉"}),
 ("小岛","小岛",order,{"小岛"}),("小布","小布",["第二章","第四章"],{"小布"}),
 ("小偶","小偶-少年部分",["第一章"],{"小偶"}),("小偶","小偶-成年部分",["第一关下","第一章"],{"小偶"}),
 ("其他","L1其他",["第一章"],{"母亲","父亲","新闻主持人","同学"}),
 ("其他","L2&L4其他",["第二章","第三章","第四章"],{"医院工作人员","同事","医生","手机","同事A","同事B","同事C"}),
 ("其他","L3老板护士",["第三章","第五章"],{"老板","医院工作人员","室友A","室友B","室友C"}),
 ("其他","隔壁床叔叔",order,{"？？？","隔壁床叔叔"}),
]

used = {(v["folder"], v["file"]) for v in res.values()}
added = 0
for folder, prefix, acts, whos in RULES:
    files = sorted([f for f in (SRC/folder).glob("*.wav") if f.name.startswith(prefix)], key=lambda f: num(f.name))
    cand = [s for s in spoken if s["act"] in acts and s["who"] in whos]
    free = [f for f in files if (folder, f.name) not in used]
    if not free: continue
    for st in cand:
        key = f'{st["act"]}|{st["i"]}'
        if key in res: continue
        target = norm(st["text"])
        best = None
        for f in free:
            t = clip_text(folder, f.name)
            if not t: continue
            r = difflib.SequenceMatcher(None, target, t).ratio()
            if best is None or r > best[0]: best = (r, f)
        if best and best[0] >= 0.45:
            r, f = best
            res[key] = {"who": st["who"], "text": st["text"], "act": st["act"], "i": st["i"],
                        "folder": folder, "file": f.name, "sim": round(r, 2)}
            used.add((folder, f.name)); free.remove(f); added += 1

print("第二轮补上", added, " 总映射", len(res), "/", len(spoken))
json.dump(res, open("scripts/_line_map.json","w",encoding="utf-8"), ensure_ascii=False, indent=1)

rows = ["章节\t#\t角色\t台词\t音频\t相似度\t状态"]
missing = []
for st in spoken:
    key = f'{st["act"]}|{st["i"]}'
    v = res.get(key)
    if v:
        rows.append(f'{st["act"]}\t{st["i"]}\t{st["who"]}\t{st["text"]}\t{v["folder"]}/{v["file"]}\t{v["sim"]}\t已对应')
    else:
        missing.append(st)
        rows.append(f'{st["act"]}\t{st["i"]}\t{st["who"]}\t{st["text"]}\t\t\t无音频')
Path(r"C:\Users\15711\Desktop\配音台词对应表.tsv").write_text("\n".join(rows), encoding="utf-8")
print("缺音频的台词", len(missing))
from collections import Counter
print(Counter(m["who"] for m in missing).most_common())
