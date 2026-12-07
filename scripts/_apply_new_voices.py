"""把「新增配音」里重做的录音覆盖到现有配音上。

- 小岛 / 小布：整批重做，但为了避免序号错位，这里仍然用转写文本做一次匹配（zhconv 繁转简）
- 小吉：只重做了部分，按文本匹配
匹配不到的先列出来，不硬塞。
用法：python scripts/_apply_new_voices.py [--apply]
"""
import difflib
import json
import re
import shutil
import sys
from pathlib import Path

import av
import numpy as np
from zhconv import convert

ROOT = Path(r"D:\APP\game")
NEW = ROOT / r"游戏&展览素材\配音\新增配音"
ASR = ROOT / "scripts/_new_asr"
VOICE = ROOT / "public/voice-lines"
BACKUP = ROOT / "scripts/_voice_raw_backup"
TS = ROOT / "src/voice.ts"
INDEX = VOICE / "_index.tsv"

APPLY = "--apply" in sys.argv


def norm(s: str) -> str:
    s = convert(s, "zh-cn")
    return re.sub(r"[^\u4e00-\u9fa5a-zA-Z0-9]", "", s)


entries = []  # (key, who, text, src, t, e, raw_line)
for line in TS.read_text(encoding="utf-8").splitlines():
    m = re.match(
        r'\s*"([^"|]+)\|([^"]*)": \{ src: "/voice-lines/([^"]+)", t: ([\d.]+), e: ([\d.]+), who: "([^"]*)", text: "([^"]*)" \},',
        line,
    )
    if not m:
        continue
    key_who, key_text, src, t, e, who, text = m.groups()
    entries.append(
        {
            "line": line,
            "who": who,
            "text": text,
            "nkey": norm(text),
            "src": src,
            "t": float(t),
            "e": float(e),
        }
    )
print("现有配音条目", len(entries))

new_files = sorted([p for p in NEW.iterdir() if p.suffix.lower() in (".wav", ".mp3")])

plan = []
unmatched = []
for f in new_files:
    meta = ASR / (f.name + ".json")
    if not meta.exists():
        unmatched.append((f.name, "没有转写"))
        continue
    info = json.loads(meta.read_text(encoding="utf-8"))
    txt = norm(info["text"])

    # 说话人提示：文件名能看出是谁就收敛范围
    who_hint = None
    for w in ("小岛", "小布", "小吉"):
        if f.name.startswith(w):
            who_hint = w
            break
    pool = [x for x in entries if (who_hint is None or x["who"] == who_hint)]
    if not pool:
        unmatched.append((f.name, "没有同角色条目"))
        continue

    scored = []
    for x in pool:
        if not x["nkey"] and not txt:
            ratio = 1.0
        else:
            ratio = difflib.SequenceMatcher(None, txt, x["nkey"]).ratio()
        scored.append((ratio, x))
    scored.sort(key=lambda z: -z[0])
    best_ratio, best = scored[0]
    second = scored[1][0] if len(scored) > 1 else 0.0
    if best_ratio >= 0.62 and best_ratio - second >= 0.02:
        plan.append((f, info["dur"], best_ratio, best))
    else:
        unmatched.append((f.name, f"最佳 {best_ratio:.2f} / 次优 {second:.2f} «{best['text'][:18]}»"))

print("\n=== 匹配结果", len(plan), "条 ===")
for f, dur, ratio, e in sorted(plan, key=lambda z: z[0].name):
    print(f"{f.name:20} {dur:6.2f}s  {ratio:.2f}  → {e['src']:14} [{e['who']}] {e['text'][:30]}")

print("\n=== 没匹配上", len(unmatched), "条 ===")
for name, why in unmatched:
    print(f"  {name:60} {why}")

if not APPLY:
    print("\n（试运行，没改任何文件；加 --apply 生效）")
    sys.exit(0)

# 正式覆盖
BACKUP.mkdir(parents=True, exist_ok=True)
index_rows = []
for line in INDEX.read_text(encoding="utf-8").splitlines():
    if not line.strip():
        continue
    parts = line.split("\t")
    index_rows.append(parts)

changed = 0
for f, dur, ratio, e in plan:
    dst = VOICE / e["src"]
    if not dst.exists():
        print("!! 目标文件不存在", dst)
        continue
    # 目标格式
    with av.open(str(dst)) as c:
        st = c.streams.audio[0]
        rate, layout = st.rate, st.layout.name
    # 读新录音并重采样到目标格式
    with av.open(str(f)) as c:
        st = c.streams.audio[0]
        res = av.AudioResampler(format="s16", layout=layout, rate=rate)
        chunks = []
        for fr in c.decode(st):
            for rf in res.resample(fr):
                chunks.append(rf.to_ndarray().reshape(-1))
        for rf in res.resample(None):
            chunks.append(rf.to_ndarray().reshape(-1))
    data = np.concatenate(chunks)
    secs = round(len(data) / rate / (1 if layout == "mono" else 2), 2)

    raw = BACKUP / e["src"]
    if not raw.exists():
        shutil.copy2(dst, raw)

    out = av.open(str(dst), mode="w")
    s = out.add_stream("pcm_s16le", rate=rate)
    s.layout = layout
    frame = av.AudioFrame.from_ndarray(data.reshape(1, -1), format="s16", layout=layout)
    frame.rate = rate
    for p in s.encode(frame):
        out.mux(p)
    for p in s.encode(None):
        out.mux(p)
    out.close()

    # 更新 duration
    for row in index_rows:
        if row[0] == e["src"]:
            row[2] = str(secs)

    old_line = e["line"]
    new_line = old_line.replace(f"e: {e['e']}", f"e: {secs}")
    if new_line != old_line:
        text = TS.read_text(encoding="utf-8")
        TS.write_text(text.replace(old_line, new_line, 1), encoding="utf-8")
    changed += 1

INDEX.write_text("\n".join("\t".join(r) for r in index_rows) + "\n", encoding="utf-8")
print(f"\n已覆盖 {changed} 条配音")
