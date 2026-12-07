import wave, math, statistics
from pathlib import Path
import numpy as np

SRC = Path(r"C:\Users\15711\Desktop\配音")
DST = Path(r"C:\Users\15711\Desktop\配音_统一音量")
TARGET = -18.0
CEIL_DB = -1.0
CEIL = 10 ** (CEIL_DB / 20)
EXTRA = {"小吉-L2.4.wav": 20.0}

def load(p):
    with wave.open(str(p), "rb") as w:
        return (w.getnchannels(), w.getsampwidth(), w.getframerate(),
                np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).copy())

def voice_rms(a, sr, ch):
    x = a.astype(np.float32) / 32768.0
    if ch == 2: x = x.reshape(-1, 2).mean(axis=1)
    fr = max(1, int(sr * 0.02)); m = len(x) // fr
    if m < 3: return -60.0
    frames = x[:m*fr].reshape(m, fr)
    r = np.sqrt(np.mean(frames**2, axis=1) + 1e-12)
    v = frames[r > max(r.max()*0.08, 1e-4)]
    return 20*math.log10(float(np.sqrt(np.mean(v**2)))+1e-9) if v.size else -60.0

def soft_limit(x, ceil=CEIL):
    a = np.abs(x)
    over = a > ceil
    if not over.any(): return x, 0.0
    head = 1.0 - ceil
    y = x.copy()
    y[over] = np.sign(x[over]) * (ceil + head * np.tanh((a[over] - ceil) / head))
    return y, float(20*math.log10(a.max()+1e-9))

chars = ["小吉", "小岛", "小布", "小偶", "其他"]
gains = {}
for c in chars:
    vals = [voice_rms(*load(f)[:1], *load(f)[2:]) for f in []]  # placeholder
    vals = []
    for f in sorted((SRC / c).glob("*.wav")):
        ch, sw, sr, a = load(f)
        vals.append(voice_rms(a, sr, ch))
    med = statistics.median(vals)
    gains[c] = TARGET - med

rows = []
before, after = {}, {}
for c in chars:
    outdir = DST / c; outdir.mkdir(parents=True, exist_ok=True)
    before[c], after[c] = [], []
    for f in sorted((SRC / c).glob("*.wav")):
        ch, sw, sr, a = load(f)
        rms = voice_rms(a, sr, ch)
        g = gains[c] + EXTRA.get(f.name, 0.0)
        x = a.astype(np.float32) / 32768.0 * (10 ** (g / 20))
        peak_in = 20*math.log10(float(np.abs(x).max())+1e-9)
        y, _ = soft_limit(x)
        peak_out = 20*math.log10(float(np.abs(y).max())+1e-9)
        y16 = np.clip(np.round(y * 32768.0), -32768, 32767).astype(np.int16)
        with wave.open(str(outdir / f.name), "wb") as w:
            w.setnchannels(ch); w.setsampwidth(sw); w.setframerate(sr)
            w.writeframes(y16.tobytes())
        rms_out = voice_rms(y16, sr, ch)
        before[c].append(rms); after[c].append(rms_out)
        rows.append((c, f.name, round(rms,1), round(g,1), round(rms_out,1),
                     round(peak_in,1), round(peak_out,1), "已限幅" if peak_in > CEIL_DB else ""))
    print(f"{c:4s} 增益 {gains[c]:+.1f} dB  处理前中位 {statistics.median(before[c]):6.1f} → 处理后 {statistics.median(after[c]):6.1f}")

(DST / "_音量处理清单.tsv").write_text(
    "角色\t文件\t原响度\t增益dB\t处理后响度\t处理前峰值\t处理后峰值\t备注\n" +
    "\n".join("\t".join(map(str, r)) for r in rows), encoding="utf-8")

allb = [v for c in chars for v in before[c]]
alla = [v for c in chars for v in after[c]]
print(f"\n全部 {len(rows)} 条：{min(allb):.1f}~{max(allb):.1f} → {min(alla):.1f}~{max(alla):.1f} dBFS")
print("限幅条数:", sum(1 for r in rows if r[7]))
sp = [r for r in rows if r[1] == "小吉-L2.4.wav"][0]
print("小吉-L2.4:", sp)
