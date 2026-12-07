import av, numpy as np
from pathlib import Path
for p in sorted(Path("public/bgm").glob("*.mp3")):
    with av.open(str(p)) as c:
        st = c.streams.audio[0]
        chunks = []
        for fr in c.decode(st):
            arr = fr.to_ndarray().reshape(-1)
            chunks.append(arr)
        data = np.concatenate(chunks).astype(np.float64)
    # 统一到 -1..1（s16 素材）
    if np.max(np.abs(data)) > 2: data = data / 32768.0
    peak = float(np.max(np.abs(data)))
    rms = float(np.sqrt(np.mean(data**2)) + 1e-9)
    print(f"{p.name:12} 时长 {len(data)/st.rate:6.1f}s  peak {peak:.3f}  RMS {20*np.log10(rms):6.1f} dB")
