"""把「小岛2.43.wav」覆盖到 小岛|嗯（xd-216.wav）。"""
import shutil
from pathlib import Path

import av
import numpy as np

ROOT = Path(r"D:\APP\game")
SRC = ROOT / r"游戏&展览素材\配音\新增配音\小岛2.43.wav"
DST = ROOT / "public/voice-lines/xd-216.wav"
BACKUP = ROOT / "scripts/_voice_raw_backup/xd-216.wav"

if not BACKUP.exists():
    shutil.copy2(DST, BACKUP)
    print("旧文件已备份")

with av.open(str(DST)) as c:
    st = c.streams.audio[0]
    rate, layout = st.rate, st.layout.name

with av.open(str(SRC)) as c:
    st = c.streams.audio[0]
    res = av.AudioResampler(format="s16", layout=layout, rate=rate)
    chunks = []
    for fr in c.decode(st):
        for rf in res.resample(fr):
            chunks.append(rf.to_ndarray().reshape(-1))
    for rf in res.resample(None):
        chunks.append(rf.to_ndarray().reshape(-1))
data = np.concatenate(chunks)

out = av.open(str(DST), mode="w")
s = out.add_stream("pcm_s16le", rate=rate)
s.layout = layout
frame = av.AudioFrame.from_ndarray(data.reshape(1, -1), format="s16", layout=layout)
frame.rate = rate
for p in s.encode(frame):
    out.mux(p)
for p in s.encode(None):
    out.mux(p)
out.close()

with av.open(str(DST)) as c:
    st = c.streams.audio[0]
    dur = round(float(st.duration * st.time_base), 2)
print("写入完成，时长", dur, "s")
print("请把 voice.ts 里 小岛|嗯 的 e 更新为", dur)
