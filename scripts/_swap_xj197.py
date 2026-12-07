"""把「其实我挺讨厌意外的。」换成新录的 take，并把选项文案改回来。"""
import shutil
from pathlib import Path

import av
import numpy as np

ROOT = Path(r"D:\APP\game")
SRC = list((ROOT / "游戏&展览素材/配音/小吉").glob("*其实*"))[0]
DST = ROOT / "public/voice-lines/xj-197.wav"
BAK = ROOT / "scripts/_voice_raw_backup/xj-197.wav"


def decode(p):
    c = av.open(str(p))
    st = c.streams.audio[0]
    sr, layout = st.rate, st.layout.name
    frames = [f.to_ndarray() for f in c.decode(st)]
    c.close()
    return np.concatenate(frames, axis=1).astype(np.float32), sr, layout


def encode(p, a, sr, layout):
    if float(np.max(np.abs(a))) <= 1.5:
        a = a * 32768.0
    pcm = np.clip(a, -32768, 32767).astype(np.int16)
    data = pcm.T.reshape(1, -1) if pcm.shape[0] > 1 else pcm
    with av.open(str(p), mode="w") as out:
        s = out.add_stream("pcm_s16le", rate=sr)
        s.layout = layout
        fr = av.AudioFrame.from_ndarray(data, format="s16", layout=layout)
        fr.rate = sr
        for x in s.encode(fr):
            out.mux(x)
        for x in s.encode(None):
            out.mux(x)


a, sr, layout = decode(SRC)
encode(DST, a, sr, layout)
BAK.parent.mkdir(parents=True, exist_ok=True)
shutil.copy2(DST, BAK)

with av.open(str(DST)) as c:
    st = c.streams.audio[0]
    dur = round(float(st.duration * st.time_base), 2)
print("写入 xj-197.wav 时长", dur, "s")

# voice.ts 时长同步
p = ROOT / "src/voice.ts"
s = p.read_text(encoding="utf-8")
import re

s = re.sub(
    r'("小吉\|其实我挺讨厌意外的": \{ src: "/voice-lines/xj-197\.wav", t: 0, e: )[\d.]+',
    lambda m: m.group(1) + str(dur),
    s,
    count=1,
)
p.write_text(s, encoding="utf-8")
print("voice.ts 时长已更新")

# 文案改回「其实…」
p = ROOT / "src/story/ch5.ts"
s = p.read_text(encoding="utf-8")
s = s.replace("label: '我挺讨厌意外的。'", "label: '其实我挺讨厌意外的。'", 1)
s = s.replace(
    "d('5.6-night.jpg', '小吉', '我挺讨厌意外的。'",
    "d('5.6-night.jpg', '小吉', '其实我挺讨厌意外的。'",
    1,
)
p.write_text(s, encoding="utf-8")
print("文案已改回")
