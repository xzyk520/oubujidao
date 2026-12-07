"""找出「配音」里尚未被使用的原始录音，并识别成文字，方便给缺配音的台词找素材。"""
import json
import os
from pathlib import Path

os.environ["HF_ENDPOINT"] = "https://hf-mirror.com"
os.environ["HF_HUB_OFFLINE"] = "1"

import av
import numpy as np
from faster_whisper import WhisperModel

ROOT = Path(r"D:\APP\game")
RAW = ROOT / "游戏&展览素材/配音"
IDX = ROOT / "public/voice-lines/_index.tsv"
OUT = ROOT / "scripts/_unused_asr"
OUT.mkdir(exist_ok=True)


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


used = set()
for line in IDX.read_text(encoding="utf-8").splitlines()[1:]:
    parts = line.split("\t")
    if len(parts) >= 2:
        used.add(parts[1].replace("\\", "/"))

cands = []
for p in RAW.rglob("*"):
    if p.suffix.lower() not in (".wav", ".mp3"):
        continue
    if "新增配音" in str(p):
        continue
    rel = str(p.relative_to(RAW)).replace("\\", "/")
    if rel in used:
        continue
    cands.append(p)

cands.sort()
print("未使用的原始录音", len(cands), flush=True)

model = WhisperModel("small", device="cpu", compute_type="int8")
for i, f in enumerate(cands, 1):
    dst = OUT / (f.stem + ".json")
    if dst.exists():
        continue
    try:
        a = load(f)
        segs, _ = model.transcribe(a, language="zh", vad_filter=False, beam_size=1, condition_on_previous_text=False)
        text = "".join(s.text for s in segs).strip()
        dst.write_text(json.dumps({"file": f.name, "text": text, "dur": round(len(a) / 16000, 2)}, ensure_ascii=False), encoding="utf-8")
        print(f"{i}/{len(cands)} {f.name} -> {text}", flush=True)
    except Exception as exc:  # noqa: BLE001
        print("FAIL", f.name, exc, flush=True)
print("DONE", flush=True)
