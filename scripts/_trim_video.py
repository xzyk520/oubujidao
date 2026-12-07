"""把视频结尾剪掉 0.3 秒（无损重封装，不重新编码）。"""
import av
from pathlib import Path

SRC = Path(r"D:\APP\game\public\assets\video\0.1-transition.mp4")
TMP = SRC.with_suffix(".trim.mp4")
CUT = 0.3

with av.open(str(SRC)) as inp:
    vs = inp.streams.video[0]
    dur = float(vs.duration * vs.time_base)
    print("原时长", round(dur, 3), "s → 目标", round(dur - CUT, 3), "s")
    limit = dur - CUT
    with av.open(str(TMP), mode="w") as out:
        st = out.add_stream_from_template(vs)
        st.time_base = vs.time_base
        for pkt in inp.demux(vs):
            if pkt.dts is None:
                continue
            if float(pkt.pts * vs.time_base) >= limit:
                break
            pkt.stream = st
            out.mux(pkt)

with av.open(str(TMP)) as c:
    st = c.streams.video[0]
    new_dur = float(st.duration * st.time_base) if st.duration else 0
    print("新时长", round(new_dur, 3), "s")

TMP.replace(SRC)
print("已替换", SRC.name, round(SRC.stat().st_size / 1024), "KB")
