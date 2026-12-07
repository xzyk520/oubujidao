"""按说话人统计配音响度（中位 RMS），用于混音平衡参考。"""
import re
from collections import defaultdict
from pathlib import Path

import av
import numpy as np

VOICE = Path("public/voice-lines")
TS = Path("src/voice.ts")

entries = re.findall(
    r'"([^"|]+)\|([^"]+)": \{ src: "/voice-lines/([^"]+)", t: [\d.]+, e: [\d.]+',
    TS.read_text(encoding="utf-8"),
)

by_who = defaultdict(set)
for who, _k, f in entries:
    by_who[who].add(f)


def rms_db(p):
    with av.open(str(p)) as c:
        st = c.streams.audio[0]
        d = np.concatenate([f.to_ndarray().reshape(-1) for f in c.decode(st)]).astype(np.float64)
    if d.size == 0:
        return None
    if np.max(np.abs(d)) > 2:
        d = d / 32768.0
    return 20 * np.log10(np.sqrt(np.mean(d**2)) + 1e-9)


print(f"{'说话人':<10}{'条数':>4}{'RMS中位':>9}{'范围':>16}")
vals = []
for who, files in sorted(by_who.items(), key=lambda kv: -len(kv[1])):
    r = [rms_db(VOICE / f) for f in files if (VOICE / f).exists()]
    r = [x for x in r if x is not None]
    if not r:
        continue
    print(f"{who:<10}{len(files):>4}{np.median(r):>9.1f}{f'{min(r):.1f}..{max(r):.1f}':>16}")
    vals.append(np.median(r))
print("全体中位", round(float(np.median(vals)), 1))
