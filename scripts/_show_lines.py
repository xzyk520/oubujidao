import json

rows = json.load(open("scripts/_story_lines.json", encoding="utf-8"))
for who in ["小岛", "小布"]:
    seq = [r for r in rows if r["who"] == who]
    print("====", who, len(seq))
    for i, r in enumerate(seq):
        print(i, r["act"], r["tag"], r["text"][:40])
