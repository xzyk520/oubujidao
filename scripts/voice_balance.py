"""按说话人做混音平衡：把指定角色逐条拉到目标响度。

用法：python scripts/voice_balance.py
- 目标响度写在 TARGETS 里（dB，未写角色不动）
- 原始文件在 scripts/_voice_raw_backup/，重复跑不会叠加增益
"""
import re
import shutil
from collections import defaultdict
from pathlib import Path

import av
import numpy as np

VOICE = Path("public/voice-lines")
BACKUP = Path("scripts/_voice_raw_backup")
TS = Path("src/voice.ts")

# 目标响度（dB）。当前全体中位约 70。
TARGETS = {
    "小吉": 71.5,  # 主角抬一点
    "同事A": 68.5,  # 同事太冲，压下去
    "同事B": 68.5,
    "同事C": 68.5,
}

PEAK_LIMIT = 31500.0


def decode(path):
    with av.open(str(path)) as c:
        st = c.streams.audio[0]
        layout = st.layout.name
        rate = st.rate
        chunks = [f.to_ndarray() for f in c.decode(st)]
    return np.concatenate([c.reshape(-1) for c in chunks]), layout, rate


def encode(path, data, layout, rate):
    with av.open(str(path), mode="w") as c:
        st = c.add_stream("pcm_s16le", rate=rate)
        st.layout = layout
        frame = av.AudioFrame.from_ndarray(data.reshape(1, -1), format="s16", layout=layout)
        frame.rate = rate
        for pkt in st.encode(frame):
            c.mux(pkt)
        for pkt in st.encode(None):
            c.mux(pkt)


def loudness(data):
    peak = float(np.max(np.abs(data)))
    rms = float(np.sqrt(np.mean(data.astype(np.float64) ** 2)) + 1e-9)
    return peak, 20 * np.log10(rms)


entries = re.findall(
    r'"([^"|]+)\|([^"]+)": \{ src: "/voice-lines/([^"]+)", t: [\d.]+, e: [\d.]+',
    TS.read_text(encoding="utf-8"),
)
by_who = defaultdict(set)
for who, _key, fname in entries:
    by_who[who].add(fname)

BACKUP.mkdir(exist_ok=True)
summary = []
for who, target in TARGETS.items():
    files = sorted(by_who.get(who, set()))
    if not files:
        print(f"!! 没有 {who} 的配音")
        continue
    before = []
    after = []
    for fname in files:
        dst = VOICE / fname
        raw = BACKUP / fname
        if not dst.exists():
            continue
        if raw.exists():
            src = raw
        else:
            shutil.copy2(dst, raw)
            src = dst
        data, layout, rate = decode(src)
        peak, rms_db = loudness(data)
        gain = 10 ** ((target - rms_db) / 20)
        gain = min(gain, PEAK_LIMIT / max(peak, 1))
        boosted = np.clip(data.astype(np.float64) * gain, -32768, 32767).astype(np.int16)
        encode(dst, boosted, layout, rate)
        before.append(rms_db)
        after.append(loudness(boosted)[1])
    if before:
        summary.append((who, len(files), float(np.median(before)), float(np.median(after))))

print(f"{'说话人':<8}{'条数':>4}{'原 RMS':>9}{'新 RMS':>9}")
for who, n, b, a in summary:
    print(f"{who:<8}{n:>4}{b:>9.1f}{a:>9.1f}")
