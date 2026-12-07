"""把「L3老板护士&L5室友」这批配音整体调响到和其他角色同一水平。

- 逐条算 RMS，按目标响度（其余角色的中位值）求增益，
- 峰值超过 int16 上限就按峰值封顶，避免削波，
- 原文件先备份到 scripts/_voice_raw_backup/。
"""
import shutil

import av
import numpy as np
from pathlib import Path

VOICE = Path("public/voice-lines")
BACKUP = Path("scripts/_voice_raw_backup")
IDX = VOICE / "_index.tsv"
BATCH_TAG = "L3老板护士"


def decode(path):
    with av.open(str(path)) as c:
        st = c.streams.audio[0]
        layout = st.layout.name
        rate = st.rate
        fmt = st.format.name
        chunks = [fr.to_ndarray() for fr in c.decode(st)]
    return np.concatenate([c.reshape(-1) for c in chunks]), layout, rate, fmt


def loudness(data):
    peak = float(np.max(np.abs(data)))
    rms = float(np.sqrt(np.mean(data.astype(np.float64) ** 2)) + 1e-9)
    return peak, 20 * np.log10(rms)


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


rows = [r.split("\t") for r in IDX.read_text(encoding="utf-8").splitlines()[1:] if r.strip()]
batch = [r[0] for r in rows if BATCH_TAG in r[1]]
rest = [r[0] for r in rows if BATCH_TAG not in r[1]]

# 目标响度 = 其余角色的 RMS 中位数
ref = []
for name in rest:
    try:
        data, _, _, _ = decode(VOICE / name)
    except Exception:
        continue
    ref.append(loudness(data)[1])
target_db = float(np.median(ref))
print(f"其余 {len(ref)} 条 RMS 中位 = {target_db:.1f} dB，目标响度按这个来")

BACKUP.mkdir(exist_ok=True)
PEAK_LIMIT = 32000.0
for name in sorted(batch):
    src = VOICE / name
    raw = BACKUP / name
    # 已经跑过就从未处理的原始备份重新算，避免二次增益
    if raw.exists():
        source = raw
    else:
        shutil.copy2(src, raw)
        source = src
    data, layout, rate, _ = decode(source)
    peak, rms_db = loudness(data)
    gain = 10 ** ((target_db - rms_db) / 20)
    gain = min(gain, PEAK_LIMIT / max(peak, 1))
    boosted = np.clip(data.astype(np.float64) * gain, -32768, 32767).astype(np.int16)
    encode(src, boosted, layout, rate)
    new_peak, new_rms = loudness(boosted)
    print(
        f"{name}: {rms_db:5.1f} → {new_rms:5.1f} dB  "
        f"(×{gain:.2f}, {20*np.log10(gain):+.1f} dB)  peak {peak:6.0f} → {new_peak:6.0f}"
    )
