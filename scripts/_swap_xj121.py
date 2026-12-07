"""把小吉「那又怎么样？他还是拿走了我们的设计。」换成 小吉-L1.31.wav。"""
import shutil
from pathlib import Path

import av
import numpy as np

ROOT = Path(r"D:\APP\game")
SRC = ROOT / r"游戏&展览素材\配音\小吉\小吉-L1.31.wav"
DST = ROOT / "public/voice-lines/xj-121.wav"
BACKUP = ROOT / "scripts/_voice_raw_backup/xj-121.wav"

with av.open(str(SRC)) as c:
    st = c.streams.audio[0]
    rate, layout = st.rate, st.layout.name
    data = np.concatenate([f.to_ndarray().reshape(-1) for f in c.decode(st)])

with av.open(str(DST), mode="w") as c:
    s = c.add_stream("pcm_s16le", rate=rate)
    s.layout = layout
    frame = av.AudioFrame.from_ndarray(data.reshape(1, -1), format="s16", layout=layout)
    frame.rate = rate
    for p in s.encode(frame):
        c.mux(p)
    for p in s.encode(None):
        c.mux(p)

# 备份也换成新素材，方便之后重新平衡/重跑
BACKUP.parent.mkdir(parents=True, exist_ok=True)
shutil.copy2(DST, BACKUP)

with av.open(str(DST)) as c:
    st = c.streams.audio[0]
    dur = round(float(st.duration * st.time_base), 2)
print("写入完成，时长", dur, "s，格式", rate, layout)
