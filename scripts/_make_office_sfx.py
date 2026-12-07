"""合成两个办公室小游戏用的小音效：
- office-chat.mp3  同事说话/打招呼：两声很轻的短音
- printer.mp3      打印机/复印：短促的机械嘶啦 + 收尾的咔哒
"""
import numpy as np
import av
from pathlib import Path

OUT = Path(r"D:\APP\game\public\sfx")
SR = 44100


def write(path: Path, data: np.ndarray, sr: int = SR):
    pcm = np.clip(data, -1, 1)
    pcm = (pcm * 32767 * 0.95).astype(np.int16)
    with av.open(str(path), mode="w") as out:
        s = out.add_stream("mp3", rate=sr)
        s.layout = "mono"
        fr = av.AudioFrame.from_ndarray(pcm.reshape(1, -1), format="s16", layout="mono")
        fr.rate = sr
        for p in s.encode(fr):
            out.mux(p)
        for p in s.encode(None):
            out.mux(p)
    print(path.name, f"{path.stat().st_size/1024:.1f}KB")


def env(n, attack, decay):
    a = max(1, int(attack * SR))
    d = max(1, int(decay * SR))
    e = np.concatenate([np.linspace(0, 1, a), np.exp(-np.linspace(0, 5, d))])
    if len(e) < n:
        e = np.pad(e, (0, n - len(e)))
    return e[:n]


# ---------- 同事：两声轻快的短音 ----------
def office_chat():
    dur = 0.34
    n = int(dur * SR)
    t = np.arange(n) / SR
    out = np.zeros(n)
    for i, (freq, start, amp) in enumerate([(620, 0.0, 0.5), (880, 0.13, 0.42)]):
        s = int(start * SR)
        seg_n = n - s
        tt = np.arange(seg_n) / SR
        tone = np.sin(2 * np.pi * freq * tt) + 0.3 * np.sin(2 * np.pi * freq * 2 * tt)
        out[s:] += tone * env(seg_n, 0.004, 0.09) * amp
    fade = int(0.02 * SR)
    out[:fade] *= np.linspace(0, 1, fade)
    out[-fade:] *= np.linspace(1, 0, fade)
    return out


# ---------- 打印机：纸动 + 电机 + 收尾咔哒 ----------
def printer():
    rng = np.random.default_rng(7)
    dur = 0.95
    n = int(dur * SR)
    t = np.arange(n) / SR

    # 走纸的噪声：带通感（一阶差分 + 平滑）
    noise = rng.standard_normal(n)
    noise = np.convolve(noise, np.ones(3) / 3, mode="same")
    noise = np.diff(np.concatenate([[0], noise]))
    noise /= (np.max(np.abs(noise)) + 1e-9)

    # 断续的走纸包络（三次脉冲）
    gate = np.zeros(n)
    for start, length in [(0.02, 0.16), (0.26, 0.18), (0.52, 0.2)]:
        s, l = int(start * SR), int(length * SR)
        gate[s : s + l] = np.hanning(l)
    paper = noise * gate * 0.5

    # 电机低鸣
    motor = 0.16 * np.sin(2 * np.pi * 118 * t) * np.clip(np.sin(np.pi * t / dur), 0, 1)

    # 收尾的咔哒
    click = np.zeros(n)
    cs = int(0.86 * SR)
    click[cs : cs + int(0.03 * SR)] = (
        np.sin(2 * np.pi * 1400 * np.arange(int(0.03 * SR)) / SR) * env(int(0.03 * SR), 0.001, 0.02) * 0.45
    )

    out = paper + motor + click
    fade_in = int(0.01 * SR)
    out[:fade_in] *= np.linspace(0, 1, fade_in)
    out[-int(0.05 * SR) :] *= np.linspace(1, 0, int(0.05 * SR))
    return out


write(OUT / "office-chat.mp3", office_chat())
write(OUT / "printer.mp3", printer())
