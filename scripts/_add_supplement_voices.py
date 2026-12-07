"""接入 2026-12-06 补充的 5 条配音：
- 幼年小吉 两条替换掉原先误用的成年版（xj-193 / xj-194）
- 同事B / 同事C / 室友A 三条是新增（qt-094 ~ qt-096）

统一转成单声道 32k、按 68.5 dB 归一（与其他配角一致），并写入 voice.ts / _index.tsv。
"""
import re
import shutil
from pathlib import Path

import av
import numpy as np

ROOT = Path(r"D:\APP\game")
SRC = ROOT / "游戏&展览素材/配音/新增配音"
OUT = ROOT / "public/voice-lines"
BACKUP = ROOT / "scripts/_voice_raw_backup"
BACKUP.mkdir(parents=True, exist_ok=True)

TARGET_DB = 68.5


def load_mono(p: Path):
    c = av.open(str(p))
    st = c.streams.audio[0]
    sr = st.rate
    frames = [f.to_ndarray() for f in c.decode(st)]
    c.close()
    a = np.concatenate(frames, axis=1).astype(np.float32)
    if float(np.max(np.abs(a))) > 1.5:
        a = a / 32768.0
    if a.shape[0] > 1:
        a = a.mean(axis=0, keepdims=True)     # 下混单声道
    return a, sr


def norm(a: np.ndarray, target_db: float) -> tuple[np.ndarray, float]:
    rms = float(np.sqrt((a ** 2).mean()))
    gain = 10 ** (target_db / 20) / (rms + 1e-9)
    peak = float(np.max(np.abs(a))) * gain
    if peak > 0.95:
        gain *= 0.95 / peak
    return a * gain, 20 * np.log10(gain)


def save(p: Path, a: np.ndarray, sr: int):
    pcm = (np.clip(a, -1, 1) * 32767).astype(np.int16)
    with av.open(str(p), mode="w") as out:
        s = out.add_stream("pcm_s16le", rate=sr)
        s.layout = "mono"
        fr = av.AudioFrame.from_ndarray(pcm, format="s16", layout="mono")
        fr.rate = sr
        for x in s.encode(fr):
            out.mux(x)
        for x in s.encode(None):
            out.mux(x)


def install(src_name: str, dst_name: str, target_db: float):
    src = SRC / src_name
    dst = OUT / dst_name
    if dst.exists():
        shutil.copy2(dst, BACKUP / dst_name)
    a, sr = load_mono(src)
    a, g = norm(a, target_db)
    save(dst, a, sr)
    with av.open(str(dst)) as c:
        st = c.streams.audio[0]
        dur = round(float(st.duration * st.time_base), 2)
    print(f"{dst_name:12} ← {src_name}  {dur}s  增益 {g:+.1f}dB")
    return dur


# ---------- 1. 替换两条幼年小吉 ----------
dur_193 = install("补充_幼年小吉_哥，你什么时候回来.wav", "xj-193.wav", 71.5)
dur_194 = install("补充_幼年小吉_真的吗.wav", "xj-194.wav", TARGET_DB + 3.0)

# ---------- 2. 新增三条 ----------
new_rows = [
    ("补充_同事B_以后就放在公司里，当我们的吉祥物.wav", "qt-094.wav", "同事B", "以后就放在公司里，当我们的吉祥物。", "同事B/补充_以后就放在公司里当我们的吉祥物.wav"),
    ("补充_同事C_是啊.wav", "qt-095.wav", "同事C", "是啊。", "同事C/补充_是啊.wav"),
    ("补充_同事A_搭好了我们就去钓鱼吧.wav", "qt-096.wav", "室友A", "搭好了我们就去钓鱼吧", "室友A/补充_搭好了我们就去钓鱼吧.wav"),
]
durs = {}
for src_name, dst, who, text, index_src in new_rows:
    durs[dst] = install(src_name, dst, TARGET_DB)

# ---------- 3. voice.ts ----------
vt = ROOT / "src/voice.ts"
s = vt.read_text(encoding="utf-8")

# 更新两条幼年小吉的时长
s = re.sub(
    r'("小吉\|哥你什么时候回来": \{ src: "/voice-lines/xj-193\.wav", t: 0, e: )[\d.]+',
    lambda m: m.group(1) + str(dur_193),
    s,
)
s = re.sub(
    r'("小吉\|真的吗": \{ src: "/voice-lines/xj-194\.wav", t: 0, e: )[\d.]+',
    lambda m: m.group(1) + str(dur_194),
    s,
)

def norm_key(t: str) -> str:
    return re.sub(r"[^\u4e00-\u9fa5A-Za-z0-9]", "", t)

lines_to_add = []
for _src, dst, who, text, _idx in new_rows:
    key = f"{who}|{norm_key(text)}"
    if f'"{key}"' in s:
        print("已存在，跳过:", key)
        continue
    lines_to_add.append(
        f'  "{key}": {{ src: "/voice-lines/{dst}", t: 0, e: {durs[dst]}, who: "{who}", text: "{text}" }},'
    )

if lines_to_add:
    marker = "\n}\n\n/** 台词查表用的归一化"
    if marker in s:
        s = s.replace(marker, "\n" + "\n".join(lines_to_add) + marker, 1)
    else:
        # 兜底：插到最后一个条目之后
        idx = s.rfind("\n}")
        s = s[:idx] + "\n" + "\n".join(lines_to_add) + s[idx:]
    vt.write_text(s, encoding="utf-8")
    print("voice.ts 新增", len(lines_to_add), "条")

# ---------- 4. _index.tsv ----------
tsv = OUT / "_index.tsv"
rows = tsv.read_text(encoding="utf-8").splitlines()
have = {r.split("\t")[0] for r in rows}
for _src, dst, _who, _text, index_src in new_rows:
    if dst in have:
        continue
    rows.append(f"{dst}\t{index_src}\t{durs[dst]}")
tsv.write_text("\n".join(rows) + "\n", encoding="utf-8")
print("_index.tsv 已更新")
