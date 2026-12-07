"""摊主那句改成「恭喜。」并用新录的 恭喜.mp3。"""
import re
from pathlib import Path

import av
import numpy as np

ROOT = Path(r"D:\APP\game")
SRC = ROOT / "游戏&展览素材/配音/新增配音/恭喜.mp3"
DST = ROOT / "public/voice-lines/qt-097.wav"


def load_mono(p):
    c = av.open(str(p))
    st = c.streams.audio[0]
    sr, ch = st.rate, len(st.layout.channels)
    frames = [f.to_ndarray() for f in c.decode(st)]
    c.close()
    a = np.concatenate(frames, axis=1).astype(np.float32)
    if float(np.max(np.abs(a))) > 1.5:
        a = a / 32768.0
    if a.shape[0] == 1 and ch == 2:
        a = a.reshape(-1, 2).mean(axis=1)
    elif a.shape[0] > 1:
        a = a.mean(axis=0)
    else:
        a = a[0]
    return a.reshape(1, -1), sr


a, sr = load_mono(SRC)
rms = float(np.sqrt((a ** 2).mean()))
gain = 10 ** (68.5 / 20) / (rms + 1e-9)
peak = float(np.max(np.abs(a))) * gain
if peak > 0.95:
    gain *= 0.95 / peak
a = a * gain
pcm = (np.clip(a, -1, 1) * 32767).astype(np.int16)
with av.open(str(DST), mode="w") as out:
    s = out.add_stream("pcm_s16le", rate=sr)
    s.layout = "mono"
    fr = av.AudioFrame.from_ndarray(pcm, format="s16", layout="mono")
    fr.rate = sr
    for x in s.encode(fr):
        out.mux(x)
    for x in s.encode(None):
        out.mux(x)

with av.open(str(DST)) as c:
    st = c.streams.audio[0]
    dur = round(float(st.duration * st.time_base), 2)
print("写入 qt-097.wav", dur, "s  增益", round(20 * np.log10(gain), 1), "dB")

# voice.ts
vt = ROOT / "src/voice.ts"
s = vt.read_text(encoding="utf-8")
key = "摊主|恭喜"
line = f'  "{key}": {{ src: "/voice-lines/qt-097.wav", t: 0, e: {dur}, who: "摊主", text: "恭喜。" }},'
if f'"{key}"' in s:
    s = re.sub(r'(\"' + re.escape(key) + r'\": \{ src: \"/voice-lines/[^\"]+\", t: 0, e: )[\d.]+', lambda m: m.group(1) + str(dur), s)
else:
    idx = s.find("\n}\n\n/** 台词查表用的归一化")
    if idx == -1:
        idx = s.rfind("\n}")
    s = s[:idx] + "\n" + line + s[idx:]
vt.write_text(s, encoding="utf-8")
print("voice.ts 已更新")

# 剧本文案
sp = ROOT / "src/story/ch4.ts"
t = sp.read_text(encoding="utf-8")
t = t.replace("d('4.2-shooting.jpg', '摊主', '十个！恭喜！'),", "d('4.2-shooting.jpg', '摊主', '恭喜。'),", 1)
sp.write_text(t, encoding="utf-8")
print("剧本已改为「恭喜。」")

# index
tsv = ROOT / "public/voice-lines/_index.tsv"
rows = tsv.read_text(encoding="utf-8").splitlines()
if not any(r.startswith("qt-097.wav") for r in rows):
    rows.append(f"qt-097.wav\t摊主/新增配音_恭喜.mp3\t{dur}")
tsv.write_text("\n".join(rows) + "\n", encoding="utf-8")
print("_index.tsv 已更新")
