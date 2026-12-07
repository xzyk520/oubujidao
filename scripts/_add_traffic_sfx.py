"""车流环境音：截 5 秒做一次性音效（带淡入淡出），给 3.4 那条手机订单配音。"""
import av
import numpy as np
from pathlib import Path

src = Path(r"D:\APP\game\游戏&展览素材\配音\音效\车流.mp3")
dst = Path(r"D:\APP\game\public\sfx\traffic-flow.mp3")

c = av.open(str(src))
st = c.streams.audio[0]
sr = st.rate
frames = [f.to_ndarray() for f in c.decode(st)]
c.close()

a = np.concatenate(frames, axis=1).astype(np.float32)
if float(np.max(np.abs(a))) > 1.5:
    a = a / 32768.0

# 从第 2 秒开始取 5 秒，避开开头
start = int(2.0 * sr)
clip = a[:, start : start + int(5.0 * sr)].copy()

rms = float(np.sqrt((clip ** 2).mean()))
gain = 10 ** (-22 / 20) / (rms + 1e-9)          # 比台词轻一截
peak = float(np.max(np.abs(clip))) * gain
if peak > 0.9:
    gain *= 0.9 / peak
clip = np.clip(clip * gain, -1, 1)

fi, fo = int(0.25 * sr), int(0.7 * sr)
clip[:, :fi] *= np.linspace(0, 1, fi)
clip[:, -fo:] *= np.linspace(1, 0, fo)

pcm = (clip * 32767).astype(np.int16)
ch = pcm.shape[0]
layout = "stereo" if ch >= 2 else "mono"
if ch > 2:
    pcm = pcm[:2]
    layout = "stereo"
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

print("增益", round(20 * np.log10(gain), 1), "dB  写入", dst.name, round(dst.stat().st_size / 1024, 1), "KB")
with av.open(str(dst)) as c:
    st = c.streams.audio[0]
    print("时长", round(float(st.duration * st.time_base), 2), "s")
