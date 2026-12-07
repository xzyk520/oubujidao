"""把 voice.ts 里的 e（结束时间）校正为文件真实时长（t=0 的条目）。"""
import re
from pathlib import Path

import av

TS = Path("src/voice.ts")
VOICE = Path("public/voice-lines")

ENTRY_RE = re.compile(
    r'"([^"|]+)\|([^"]*)": \{ src: "/voice-lines/([^"]+)", t: ([\d.]+), e: ([\d.]+), who: "([^"]*)", text: "([^"]*)" \},'
)

lines = TS.read_text(encoding="utf-8").splitlines()
fixed = 0
for i, line in enumerate(lines):
    m = ENTRY_RE.search(line)
    if not m:
        continue
    src, t, e = m.group(3), float(m.group(4)), float(m.group(5))
    p = VOICE / src
    if not p.exists():
        continue
    with av.open(str(p)) as c:
        st = c.streams.audio[0]
        dur = float(st.duration * st.time_base) if st.duration else 0.0
    dur = round(dur, 2)
    if t == 0 and abs(dur - e) > 0.05:
        lines[i] = line.replace(f"e: {m.group(5)}", f"e: {dur}", 1)
        fixed += 1

TS.write_text("\n".join(lines) + "\n", encoding="utf-8")
print("校正", fixed, "条")
