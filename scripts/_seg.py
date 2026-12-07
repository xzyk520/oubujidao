import av, numpy as np
from pathlib import Path
p = Path(r"D:/APP/game/public/voice-lines/xj-195.wav")
with av.open(str(p)) as c:
    st = c.streams.audio[0]
    sr = st.rate
    data = np.concatenate([f.to_ndarray().reshape(-1) for f in c.decode(st)]).astype(np.float64)
print("dur", round(len(data)/sr, 2), "sr", sr)
win = int(sr*0.05)
env = np.array([np.sqrt(np.mean(data[i:i+win]**2)) for i in range(0, len(data)-win, win)])
thr = env.max()*0.06
voiced = env > thr
# 找连续有声片段
segs = []
start = None
for i, v in enumerate(voiced):
    if v and start is None: start = i
    if not v and start is not None:
        if (i-start)*0.05 > 0.18: segs.append((start*0.05, i*0.05))
        start = None
if start is not None: segs.append((start*0.05, len(voiced)*0.05))
print("segments", len(segs))
for a,b in segs: print(f"  {a:5.2f} - {b:5.2f}  ({b-a:.2f}s)")
