import os, json, wave
from pathlib import Path
import numpy as np, av

SRC = Path("public/voice")
OUT = Path(r"C:\Users\15711\Desktop\配音\切分草稿")
OUT.mkdir(parents=True, exist_ok=True)

def load(path, sr=44100):
    with av.open(str(path)) as c:
        st = c.streams.audio[0]
        res = av.AudioResampler(format="s16", layout="mono", rate=sr)
        chunks = []
        for fr in c.decode(st):
            for rf in res.resample(fr):
                chunks.append(rf.to_ndarray().reshape(-1))
        for rf in res.resample(None):
            chunks.append(rf.to_ndarray().reshape(-1))
    return np.concatenate(chunks).astype(np.int16), sr

def save(path, data, sr):
    with wave.open(str(path), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr)
        w.writeframes(data.tobytes())

manifest = {}
rows = []
for f in sorted(SRC.glob("*.mp3")):
    pcm, sr = load(f)
    x = pcm.astype(np.float32) / 32768.0
    frame = int(sr * 0.02)
    n = len(x) // frame
    rms = np.sqrt(np.mean(x[:n*frame].reshape(n, frame) ** 2, axis=1) + 1e-12)
    peak = float(rms.max())
    floor = float(np.percentile(rms, 15))
    thr = max(peak * 0.035, floor * 4.5, 0.0015)
    loud = rms > thr
    # 合并语音段：间隔 < min_gap 视为同一句
    min_gap = int(0.30 / 0.02)
    min_speech = int(0.12 / 0.02)
    segs, start, silence = [], None, 0
    for i, v in enumerate(loud):
        if v:
            if start is None: start = i
            silence = 0
        elif start is not None:
            silence += 1
            if silence >= min_gap:
                segs.append((start, i - silence + 1)); start = None; silence = 0
    if start is not None: segs.append((start, len(loud)))
    segs = [(a, b) for a, b in segs if b - a >= min_speech]
    if not segs: continue

    d = OUT / f.stem
    d.mkdir(parents=True, exist_ok=True)
    items = []
    for k, (a, b) in enumerate(segs, 1):
        t0 = max(0.0, a * 0.02 - 0.06)
        t1 = min(len(x) / sr, b * 0.02 + 0.14)
        clip = pcm[int(t0 * sr): int(t1 * sr)]
        name = f"{k:02d}.wav"
        save(d / name, clip, sr)
        items.append({"idx": k, "file": name, "t": round(t0, 2), "e": round(t1, 2), "dur": round(t1 - t0, 2)})
        rows.append(f"{f.stem}\t{name}\t{t0:.2f}\t{t1:.2f}\t{t1-t0:.2f}")
    manifest[f.stem] = items
    print(f"{f.stem:24s} {len(items):3d} 段  阈值{thr:.4f}  峰{peak:.3f}")

(OUT / "_manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=1), encoding="utf-8")
(OUT / "_清单.tsv").write_text("文件\t片段\t起始\t结束\t时长\n" + "\n".join(rows), encoding="utf-8")
total = sum(len(v) for v in manifest.values())
size = sum(p.stat().st_size for p in OUT.rglob("*.wav")) / 1024 / 1024
print(f"共 {total} 段，{size:.1f} MB → {OUT}")
