import json, re
from pathlib import Path
from zhconv import convert
def norm(s): return re.sub(r"[^\u4e00-\u9fa5A-Za-z0-9]", "", convert(s or "","zh-cn"))

res = json.load(open("scripts/_line_map.json", encoding="utf-8"))
steps = json.load(open("scripts/_steps.json", encoding="utf-8"))
order=["序章","第一章","第一关下","第二章","第三章","第四章","第五章","第六章"]
rank={a:i for i,a in enumerate(order)}
steps.sort(key=lambda s:(rank.get(s["act"],99), s["i"]))
spoken = [s for s in steps if s.get("text") and s.get("who")]

# 手工补一条：小吉-L2.4 是那句很轻的"嗯"（转写为空）
res["第二章|3"] = {"who":"小吉","text":"……嗯。","act":"第二章","i":3,"folder":"小吉","file":"小吉-L2.4.wav","sim":1.0}

bytext = {}
for st in spoken:
    k = f'{st["who"]}|{norm(st["text"])}'
    v = res.get(f'{st["act"]}|{st["i"]}')
    if v and (k not in bytext or v["sim"] > bytext[k]["sim"]):
        bytext[k] = v

uniq = {f'{s["who"]}|{norm(s["text"])}' for s in spoken}
covered = len([k for k in uniq if k in bytext])
print(f"不重复台词 {len(uniq)} 句，其中 {covered} 句有音频（{covered/len(uniq)*100:.0f}%）")
print(f"（按出现次数算：{len(spoken)} 句里覆盖 {sum(1 for s in spoken if f'{s['who']}|{norm(s['text'])}' in bytext)} 句）")

json.dump(bytext, open("scripts/_text_map.json","w",encoding="utf-8"), ensure_ascii=False, indent=1)

# 重建对照表
rows = ["章节\t#\t角色\t台词\t音频\t相似度"]
noaudio = 0
for st in spoken:
    k = f'{st["who"]}|{norm(st["text"])}'
    v = bytext.get(k)
    if v:
        rows.append(f'{st["act"]}\t{st["i"]}\t{st["who"]}\t{st["text"]}\t{v["folder"]}/{v["file"]}\t{v["sim"]}')
    else:
        rows.append(f'{st["act"]}\t{st["i"]}\t{st["who"]}\t{st["text"]}\t\t')
        noaudio += 1
Path(r"C:\Users\15711\Desktop\配音台词对应表.tsv").write_text("\n".join(rows), encoding="utf-8")
print("对照表行数", len(rows)-1, " 无音频", noaudio)
from collections import Counter
miss = [s for s in spoken if f'{s["who"]}|{norm(s["text"])}' not in bytext]
print("缺音频角色:", Counter(m["who"] for m in miss).most_common())
