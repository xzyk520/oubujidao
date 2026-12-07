import re
from pathlib import Path

import av

TS = Path("src/voice.ts")
VOICE = Path("public/voice-lines")

rows = []
for line in TS.read_text(encoding="utf-8").splitlines():
    m = re.match(
        r'\s*"([^"|]+)\|([^"]*)": \{ src: "/voice-lines/([^"]+)", t: ([\d.]+), e: ([\d.]+), who: "([^"]*)", text: "([^"]*)" \},',
        line,
    )
    if m:
        rows.append(m.groups())

bad = []
for _who_key, _text_key, src, t, e, who, text in rows:
    p = VOICE / src
    if not p.exists():
        bad.append((src, e, None, text))
        continue
    with av.open(str(p)) as c:
        st = c.streams.audio[0]
        dur = float(st.duration * st.time_base) if st.duration else 0.0
    if abs(dur - float(e)) > 0.2:
        bad.append((src, e, round(dur, 2), text[:20]))

print("条目", len(rows), "偏差异常", len(bad))
for b in bad:
    print(b)
