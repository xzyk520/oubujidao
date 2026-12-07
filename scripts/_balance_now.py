"""把指定角色的现有配音逐条拉到目标响度（直接改当前文件，不依赖备份）。

用于「新录音已经覆盖上去」之后再统一混音。
"""
from collections import defaultdict
import re
from pathlib import Path

import av
import numpy as np

VOICE = Path("public/voice-lines")
TS = Path("src/voice.ts")

TARGETS = {"小吉": 71.5, "小岛": 70.5, "小布": 69.6}
PEAK_LIMIT = 31500.0

entries = re.findall(
    r'"([^"|]+)\|([^"]+)": \{ src: "/voice-lines/([^"]+)", t: [\d.]+, e: [\d.]+',
    TS.read_text(encoding="utf-8"),
)
by_who = defaultdict(set)
for who, _k, f in entries:
    by_who[who].add(f)


def decode(p):
    with av.open(str(p)) as c:
        st = c.streams.audio[0]
        data = np.concatenate([f.to_ndarray().reshape(-1) for f in c.decode(st)])
        return data, st.rate, st.layout.name


def encode(p, data, rate, layout):
    with av.open(str(p), mode="w") as c:
        st = c.add_stream("pcm_s16le", rate=rate)
        st.layout = layout
        frame = av.AudioFrame.from_ndarray(data.reshape(1, -1), format="s16", layout=layout)
        frame.rate = rate
        for pkt in st.encode(frame):
            c.mux(pkt)
        for pkt in st.encode(None):
            c.mux(pkt)


print(f"{'角色':<8}{'条数':>4}{'原 RMS':>9}{'新 RMS':>9}")
for who, target in TARGETS.items():
    before, after = [], []
    for fname in sorted(by_who.get(who, set())):
        p = VOICE / fname
        if not p.exists():
            continue
        data, rate, layout = decode(p)
        if data.size == 0:
            continue
        peak = float(np.max(np.abs(data)))
        rms = float(np.sqrt(np.mean(data.astype(np.float64) ** 2)) + 1e-9)
        db = 20 * np.log10(rms)
        gain = 10 ** ((target - db) / 20)
        gain = min(gain, PEAK_LIMIT / max(peak, 1))
        out = np.clip(data.astype(np.float64) * gain, -32768, 32767).astype(np.int16)
        encode(p, out, rate, layout)
        before.append(db)
        after.append(20 * np.log10(float(np.sqrt(np.mean(out.astype(np.float64) ** 2))) + 1e-9))
    if before:
        print(f"{who:<8}{len(before):>4}{np.median(before):>9.1f}{np.median(after):>9.1f}")
