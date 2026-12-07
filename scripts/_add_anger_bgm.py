"""把「愤怒过后回到病房.mp3」转成游戏用的 BGM：统一到 -14 dBFS 左右，立体声保持原声道。"""
import av
import numpy as np
from pathlib import Path

src = Path(r"D:\APP\game\游戏&展览素材\配音\音效\bgm\愤怒过后回到病房.mp3")
dst = Path(r"D:\APP\game\public\bgm\anger-ward.mp3")

c = av.open(str(src))
st = c.streams.audio[0]
sr = st.rate
frames = [f.to_ndarray() for f in c.decode(st)]
c.close()

a = np.concatenate(frames, axis=1).astype(np.float32)
peak_in = float(np.max(np.abs(a)))
if peak_in > 1.5:          # int16 数据
    a = a / 32768.0
    dtype = np.int16
else:                       # float 数据
    dtype = np.int16

# 目标响度
rms = float(np.sqrt((a ** 2).mean()))
gain = 10 ** (-14 / 20) / (rms + 1e-9)
peak = float(np.max(np.abs(a))) * gain
if peak > 0.95:
    gain *= 0.95 / peak
a = np.clip(a * gain, -1, 1)
pcm = (a * 32767).astype(np.int16)

ch = pcm.shape[0]
layout = "stereo" if ch >= 2 else "mono"
if ch > 2:
    pcm = pcm[:2]
    layout = "stereo"

# s16 打包格式要求 (1, samples*channels) 的交织数组
data = pcm.T.reshape(1, -1) if pcm.shape[0] > 1 else pcm

with av.open(str(dst), mode="w") as out:
    s = out.add_stream("mp3", rate=sr)
    s.layout = layout
    fr = av.AudioFrame.from_ndarray(data, format="s16", layout=layout)
    fr.rate = sr
    for p in s.encode(fr):
        out.mux(p)
    for p in s.encode(None):
        out.mux(p)

print("增益", round(20 * np.log10(gain), 1), "dB  声道", ch, "写入", dst.name, round(dst.stat().st_size / 1024 / 1024, 1), "MB")
with av.open(str(dst)) as c:
    st = c.streams.audio[0]
    print("时长", round(float(st.duration * st.time_base), 1), "s")
