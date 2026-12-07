import re
from pathlib import Path

STORY = Path(r"D:\APP\game\src\story")
LINES = re.compile(r"lines:\s*\[(.*?)\]\s*,\s*\}", re.S)
CALL = re.compile(r"d\(\s*'[^']*'\s*,\s*'([^']*)'\s*,\s*'([^']*)'", re.S)
tot_d = tot_m = 0
for f in sorted(STORY.glob("*.ts")):
    t = f.read_text(encoding="utf-8")
    for b in LINES.finditer(t):
        body = b.group(1)
        tot_d += body.count("d(")
        tot_m += len(CALL.findall(body))
print("lines 块里 d( 总数", tot_d, " 正则匹配", tot_m)
