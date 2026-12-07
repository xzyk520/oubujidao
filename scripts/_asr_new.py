import os, json, time
os.environ['HF_ENDPOINT'] = 'https://hf-mirror.com'
os.environ['HF_HUB_OFFLINE'] = '1'
import numpy as np, av
from pathlib import Path
from faster_whisper import WhisperModel

SRC = Path(r"D:\APP\game\游戏&展览素材\配音\新增配音")
OUT = Path("scripts/_new_asr"); OUT.mkdir(exist_ok=True)

def load(p, sr=16000):
    with av.open(str(p)) as c:
        st = c.streams.audio[0]
        res = av.AudioResampler(format="s16", layout="mono", rate=sr)
        chunks = []
        for fr in c.decode(st):
            for rf in res.resample(fr):
                chunks.append(rf.to_ndarray().reshape(-1))
        for rf in res.resample(None):
            chunks.append(rf.to_ndarray().reshape(-1))
    return np.concatenate(chunks).astype(np.float32) / 32768.0

m = WhisperModel("small", device="cpu", compute_type="int8")
files = sorted([p for p in SRC.iterdir() if p.suffix.lower() in ('.wav', '.mp3')])
print("待识别", len(files), flush=True)
t0 = time.time()
for i, f in enumerate(files, 1):
    dst = OUT / (f.name + ".json")
    if dst.exists():
        continue
    a = load(f)
    segs, info = m.transcribe(a, language="zh", vad_filter=False, beam_size=1, condition_on_previous_text=False)
    text = "".join(s.text for s in segs).strip()
    dst.write_text(json.dumps({"text": text, "dur": round(len(a)/16000, 2)}, ensure_ascii=False), encoding="utf-8")
    print(f"{i}/{len(files)} {f.name} -> {text}", flush=True)
print("DONE", round(time.time()-t0), "s", flush=True)
