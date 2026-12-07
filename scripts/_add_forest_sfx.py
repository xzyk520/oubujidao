"""把森林的两个素材转成游戏音频：
- 森林脚步声.mp3 → /sfx/forest-steps.mp3（一次性音效，峰值归一到 0.8）
- 森林.mp3       → /sfx/forest.mp3（环境音循环，RMS 归一到 -22 dBFS）
"""
import av
import numpy as np
from pathlib import Path

SRC = Path(r"D:\APP\game\游戏&展览素材\配音\音效")
OUT = Path(r"D:\APP\game\public\sfx")


def load(p: Path):
    c = av.open(str(p))
    st = c.streams.audio[0]
    sr = st.rate
    frames = [f.to_ndarray() for f in c.decode(st)]
    c.close()
    a = np.concatenate(frames, axis=1).astype(np.float32)
    if float(np.max(np.abs(a))) > 1.5:      # int16 数据
        a = a / 32768.0
    return a, sr


def save(p: Path, a: np.ndarray, sr: int):
    if a.shape[0] > 2:
        a = a[:2]
    layout = "stereo" if a.shape[0] >= 2 else "mono"
    pcm = (np.clip(a, -1, 1) * 32767).astype(np.int16)
    data = pcm.T.reshape(1, -1) if pcm.shape[0] > 1 else pcm
    with av.open(str(p), mode="w") as out:
        s = out.add_stream("mp3", rate=sr)
        s.layout = layout
        fr = av.AudioFrame.from_ndarray(data, format="s16", layout=layout)
        fr.rate = sr
        for x in s.encode(fr):
            out.mux(x)
        for x in s.encode(None):
            out.mux(x)


def norm_rms(a, target_db, peak_cap=0.95):
    rms = float(np.sqrt((a ** 2).mean()))
    gain = 10 ** (target_db / 20) / (rms + 1e-9)
    peak = float(np.max(np.abs(a))) * gain
    if peak > peak_cap:
        gain *= peak_cap / peak
    return a * gain, 20 * np.log10(gain)


# ---- 脚步声：一次性 ----
a, sr = load(SRC / "森林脚步声.mp3")
a, g = norm_rms(a, -20)
fi, fo = int(0.05 * sr), int(0.4 * sr)
a[:, :fi] *= np.linspace(0, 1, fi)
a[:, -fo:] *= np.linspace(1, 0, fo)
save(OUT / "forest-steps.mp3", a, sr)
print("forest-steps.mp3  增益", round(g, 1), "dB  时长", round(a.shape[1] / sr, 1), "s")

# ---- 环境音：循环 ----
a, sr = load(SRC / "森林.mp3")
a, g = norm_rms(a, -22)
fi, fo = int(0.4 * sr), int(0.6 * sr)
a[:, :fi] *= np.linspace(0, 1, fi)
a[:, -fo:] *= np.linspace(1, 0, fo)
save(OUT / "forest.mp3", a, sr)
print("forest.mp3        增益", round(g, 1), "dB  时长", round(a.shape[1] / sr, 1), "s")
