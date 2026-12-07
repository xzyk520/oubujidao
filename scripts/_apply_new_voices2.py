"""把「新增配音」里重做的录音覆盖到现有配音上（第二轮，带人工修正）。

规则：
- 先用转写文本做匹配（zhconv 繁转简），阈值 0.62；
- 匹配不上但人工确认过的，走 MANUAL；
- 现有配音里没有对应台词的（手机播报、「……快乐？」），作为新条目补进 voice.ts。
用法：python scripts/_apply_new_voices2.py [--apply]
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
OVERRIDES = ROOT / "scripts/_voice_overrides.json"
INDEX = VOICE / "_index.tsv"

APPLY = "--apply" in sys.argv

# 同一个台词已有两条录音（「你找到了一些东西。」出现两次），只留前一条
EXCLUDE = {"小岛2.26.wav"}
EXCLUDE_REASON = {"小岛2.26.wav": "与 小岛2.20 同台词（你找到了一些东西），共用一条"}
# 人工确认：文件名 → voice.ts 的 key
MANUAL = {
    "小布2.6.wav": "小布|下次折结实一点",
}
# 新条目：新文件 → (key, who, text, 目标文件名)
NEW_ENTRIES = [
    ("小吉-L3末尾", "小吉|快乐", "小吉", "……快乐？", "xj-198.wav"),
    ("3.4-您有新的配送订单", "手机|您有新的配送订单", "手机", "您有新的配送订单。", "qt-093.wav"),
]


def norm(s: str) -> str:
    s = convert(s, "zh-cn")
    return re.sub(r"[^\u4e00-\u9fa5a-zA-Z0-9]", "", s)


ENTRY_RE = re.compile(
    r'\s*"([^"|]+)\|([^"]*)": \{ src: "/voice-lines/([^"]+)", t: ([\d.]+), e: ([\d.]+), who: "([^"]*)", text: "([^"]*)" \},'
)
entries = []
for line in TS.read_text(encoding="utf-8").splitlines():
    m = ENTRY_RE.match(line)
    if m:
        _, _, src, t, e, who, text = m.groups()
        entries.append({"line": line, "who": who, "text": text, "nkey": norm(text), "src": src, "t": float(t), "e": float(e)})
print("现有配音条目", len(entries))

new_files = sorted([p for p in NEW.iterdir() if p.suffix.lower() in (".wav", ".mp3")])

plan = []
skipped = []
for f in new_files:
    meta = ASR / (f.name + ".json")
    if f.name in EXCLUDE:
        skipped.append((f.name, EXCLUDE_REASON.get(f.name, "")))
        continue
    if not meta.exists():
        skipped.append((f.name, "没有转写"))
        continue
    info = json.loads(meta.read_text(encoding="utf-8"))

    manual_key = MANUAL.get(f.name)
    if manual_key:
        target = next((x for x in entries if f'"{manual_key}"' in x["line"]), None)
        if target:
            plan.append((f, info["dur"], 1.0, target))
            continue

    new_target = next((n for n in NEW_ENTRIES if f.name.startswith(n[0])), None)
    if new_target:
        _prefix, key, who, text, dest = new_target
        plan.append((f, info["dur"], 1.0, {"new": True, "key": key, "who": who, "text": text, "dest": dest}))
        continue

    txt = norm(info["text"])
    who_hint = next((w for w in ("小岛", "小布", "小吉") if f.name.startswith(w)), None)
    pool = [x for x in entries if (who_hint is None or x["who"] == who_hint)]
    scored = sorted(((difflib.SequenceMatcher(None, txt, x["nkey"]).ratio(), x) for x in pool), key=lambda z: -z[0])
    best_ratio, best = scored[0]
    second = scored[1][0] if len(scored) > 1 else 0.0
    if best_ratio >= 0.62 and best_ratio - second >= 0.02:
        plan.append((f, info["dur"], best_ratio, best))
    else:
        skipped.append((f.name, f"没匹配上（最佳 {best_ratio:.2f} «{best['text'][:16]}»）"))

# 目标重复检查
used = {}
for f, dur, ratio, tgt in plan:
    if tgt.get("new"):
        continue
    used.setdefault(tgt["src"], []).append(f.name)
dups = {k: v for k, v in used.items() if len(v) > 1}

print(f"\n=== 覆盖 {len(plan)} 条 ===")
for f, dur, ratio, tgt in sorted(plan, key=lambda z: z[0].name):
    if tgt.get("new"):
        print(f"{f.name:24} {dur:6.2f}s 新增 → {tgt['dest']:12} [{tgt['who']}] {tgt['text']}")
    else:
        print(f"{f.name:24} {dur:6.2f}s {ratio:.2f} → {tgt['src']:12} [{tgt['who']}] {tgt['text'][:26]}")
print("\n=== 跳过", len(skipped), "条 ===")
for n, why in skipped:
    print(f"  {n:26} {why}")
if dups:
    print("\n!! 目标重复:", dups)

if not APPLY:
    print("\n（试运行）")
    sys.exit(0)

BACKUP.mkdir(parents=True, exist_ok=True)
index_rows = [line.split("\t") for line in INDEX.read_text(encoding="utf-8").splitlines() if line.strip()]
overrides = json.loads(OVERRIDES.read_text(encoding="utf-8"))
ts_text = TS.read_text(encoding="utf-8")
changed = 0
added = []


def write_wav(dst: Path, data: np.ndarray, rate: int, layout: str):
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


def decode(path: Path, rate: int, layout: str) -> np.ndarray:
    with av.open(str(path)) as c:
        st = c.streams.audio[0]
        res = av.AudioResampler(format="s16", layout=layout, rate=rate)
        chunks = []
        for fr in c.decode(st):
            for rf in res.resample(fr):
                chunks.append(rf.to_ndarray().reshape(-1))
        for rf in res.resample(None):
            chunks.append(rf.to_ndarray().reshape(-1))
    return np.concatenate(chunks)


for f, dur, ratio, tgt in plan:
    if tgt.get("new"):
        dst = VOICE / tgt["dest"]
        with av.open(str(f)) as c:
            st = c.streams.audio[0]
            rate, layout = st.rate, st.layout.name
        data = decode(f, rate, layout)
        secs = round(len(data) / rate / (1 if layout == "mono" else 2), 2)
        write_wav(dst, data, rate, layout)
        ts_text = ts_text.rstrip()
        assert ts_text.endswith("}")
        insert = (
            f'  "{tgt["key"]}": {{ src: "/voice-lines/{tgt["dest"]}", t: 0, e: {secs}, '
            f'who: "{tgt["who"]}", text: "{tgt["text"]}" }},\n'
        )
        ts_text = ts_text[: ts_text.rfind("\n")] + "\n" + insert + "}\n"
        index_rows.append([tgt["dest"], f"新增配音/{f.name}", str(secs)])
        overrides[tgt["key"]] = f"新增配音/{f.name}"
        added.append(tgt["key"])
        changed += 1
        continue

    dst = VOICE / tgt["src"]
    with av.open(str(dst)) as c:
        st = c.streams.audio[0]
        rate, layout = st.rate, st.layout.name
    data = decode(f, rate, layout)
    secs = round(len(data) / rate / (1 if layout == "mono" else 2), 2)
    raw = BACKUP / tgt["src"]
    if not raw.exists():
        shutil.copy2(dst, raw)
    write_wav(dst, data, rate, layout)
    for row in index_rows:
        if row[0] == tgt["src"]:
            row[2] = str(secs)
    old_line = tgt["line"]
    ts_text = ts_text.replace(old_line, old_line.replace(f"e: {tgt['e']}", f"e: {secs}"), 1)
    changed += 1

TS.write_text(ts_text, encoding="utf-8")
INDEX.write_text("\n".join("\t".join(r) for r in index_rows) + "\n", encoding="utf-8")
OVERRIDES.write_text(json.dumps(overrides, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print(f"\n已覆盖 {changed} 条，新增 {len(added)} 条：", added)
