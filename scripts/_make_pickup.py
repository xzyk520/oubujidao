"""生成一个短促的拾取音效：两声「叮」+ 一点点起音噪声。"""
import numpy as np
import av
from pathlib import Path

SR = 44100
DUR = 0.55
t = np.arange(int(SR * DUR)) / SR
out = np.zeros_like(t)


def bell(freq, start, decay, gain):
    i0 = int(start * SR)
    seg_t = t[: len(t) - i0]
    env = np.exp(-seg_t * decay)
    # 基频 + 二次泛音，起音给一点点击感
    wave = np.sin(2 * np.pi * freq * seg_t) * env
    wave += 0.35 * np.sin(2 * np.pi * freq * 2 * seg_t) * env**1.6
    out[i0:] += wave * gain


bell(1046.5, 0.0, 9.0, 0.75)   # C6
bell(1567.98, 0.055, 11.0, 0.45)  # G6
bell(2093.0, 0.055, 16.0, 0.18)   # C7 空气感

# 起音噪声（3ms）
n = int(0.003 * SR)
out[:n] += (np.random.rand(n) * 2 - 1) * 0.06 * np.linspace(1, 0, n)

# 淡出收尾，避免爆音
fade = int(0.04 * SR)
out[-fade:] *= np.linspace(1, 0, fade)

out = out / np.max(np.abs(out)) * 0.7
pcm = (out * 32767).astype(np.int16)

dst = Path(r"D:\APP\game\public\sfx\pickup.mp3")
with av.open(str(dst), mode="w") as c:
    st = c.add_stream("libmp3lame", rate=SR)
    st.layout = "mono"
    st.bit_rate = 128000
    frame = av.AudioFrame.from_ndarray(pcm.astype(np.float32).reshape(1, -1) / 32768.0, format="flt", layout="mono")
    frame.rate = SR
    for p in st.encode(frame):
        c.mux(p)
    for p in st.encode(None):
        c.mux(p)
print("写入", dst, round(dst.stat().st_size / 1024), "KB")
