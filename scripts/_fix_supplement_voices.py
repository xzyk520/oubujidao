"""接入 2026-12-06 补充的 5 条配音（修正版：正确处理交织的立体声数据）。

- 幼年小吉 两条替换掉原先误用的成年版（xj-193 / xj-194）
- 同事B / 同事C / 室友A 三条是新增（qt-094 ~ qt-096）
统一转单声道 32k，按 68.5 dB 归一（幼年小吉按 71.5/74.5 与主线一致）。
"""
import re
from pathlib import Path

import av
import numpy as np

ROOT = Path(r"D:\APP\game")
SRC = ROOT / "游戏&展览素材/配音/新增配音"
OUT = ROOT / "public/voice-lines"


def load_mono(p: Path):
    c = av.open(str(p))
    st = c.streams.audio[0]
    sr = st.rate
    ch = len(st.layout.channels)
    frames = [f.to_ndarray() for f in c.decode(st)]
    c.close()
    a = np.concatenate(frames, axis=1).astype(np.float32)
    if float(np.max(np.abs(a))) > 1.5:      # int16 数据
        a = a / 32768.0
    if a.shape[0] == 1 and ch == 2:         # 交织的立体声：(1, N*2)
        a = a.reshape(-1, 2).mean(axis=1)
    elif a.shape[0] > 1:                    # 平面式多声道
        a = a.mean(axis=0)
    else:
        a = a[0]
    return a.reshape(1, -1), sr


def norm(a, target_db):
    rms = float(np.sqrt((a ** 2).mean()))
    gain = 10 ** (target_db / 20) / (rms + 1e-9)
    peak = float(np.max(np.abs(a))) * gain
    if peak > 0.95:
        gain *= 0.95 / peak
    return a * gain, 20 * np.log10(gain)


def save(p: Path, a, sr: int):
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
    a, sr = load_mono(SRC / src_name)
    a, g = norm(a, target_db)
    dst = OUT / dst_name
    save(dst, a, sr)
    with av.open(str(dst)) as c:
        st = c.streams.audio[0]
        dur = round(float(st.duration * st.time_base), 2)
    print(f"{dst_name:12} ← {src_name}  {dur}s  {sr}Hz  增益 {g:+.1f}dB")
    return dur


dur_193 = install("补充_幼年小吉_哥，你什么时候回来.wav", "xj-193.wav", 71.5)
dur_194 = install("补充_幼年小吉_真的吗.wav", "xj-194.wav", 71.5)

new_rows = [
    ("补充_同事B_以后就放在公司里，当我们的吉祥物.wav", "qt-094.wav", "同事B", "以后就放在公司里，当我们的吉祥物。", "同事B/补充_以后就放在公司里当我们的吉祥物.wav"),
    ("补充_同事C_是啊.wav", "qt-095.wav", "同事C", "是啊。", "同事C/补充_是啊.wav"),
    ("补充_同事A_搭好了我们就去钓鱼吧.wav", "qt-096.wav", "室友A", "搭好了我们就去钓鱼吧", "室友A/补充_搭好了我们就去钓鱼吧.wav"),
]
durs = {}
for src_name, dst, who, text, index_src in new_rows:
    durs[dst] = install(src_name, dst, 68.5)

# voice.ts：更新幼年小吉时长 + 追加三条
vt = ROOT / "src/voice.ts"
s = vt.read_text(encoding="utf-8")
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
vt.write_text(s, encoding="utf-8")

# _index.tsv 同步幼年小吉的时长与来源说明
tsv = OUT / "_index.tsv"
rows = tsv.read_text(encoding="utf-8").splitlines()
out_rows = []
for r in rows:
    parts = r.split("\t")
    if parts[0] == "xj-193.wav":
        parts = ["xj-193.wav", "小吉/补充_幼年小吉_哥，你什么时候回来.wav", str(dur_193)]
    elif parts[0] == "xj-194.wav":
        parts = ["xj-194.wav", "小吉/补充_幼年小吉_真的吗.wav", str(dur_194)]
    out_rows.append("\t".join(parts))
have = {r.split("\t")[0] for r in out_rows}
for _src, dst, _who, _text, index_src in new_rows:
    if dst not in have:
        out_rows.append(f"{dst}\t{index_src}\t{durs[dst]}")
tsv.write_text("\n".join(out_rows) + "\n", encoding="utf-8")
print("_index.tsv 已更新")
