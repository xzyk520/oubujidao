import re
from pathlib import Path

lines = Path("docs/剧本v4.txt").read_text(encoding="utf-8").split("\n")

SKIP_PREFIX = ("场景：", "〔", "【交互】", "【小游戏】", "音效：", "选项：", "——", "第", "展厅 ·", "【转场】")
# 人物名行：下一行是以引号开头的台词
def is_speaker(i):
    if i + 1 >= len(lines):
        return False
    nxt = lines[i + 1].strip()
    return nxt.startswith("“") or nxt.startswith("(") or nxt.startswith("（")

out = []
sec = ""
for i, raw in enumerate(lines):
    t = raw.strip()
    if not t:
        continue
    if re.match(r"^\d+\.\d+", t):
        sec = t
        out.append(f"\n===== {sec} =====")
        continue
    if t.startswith("【转场】"):
        out.append(f"  [转场] {t[4:].strip()}")
        continue
    if t.startswith(SKIP_PREFIX):
        continue
    if t.startswith("“") or t.startswith("(") or t.startswith("（"):
        continue
    if is_speaker(i):
        continue
    if t.startswith("---"):
        continue
    # 其余视为旁白
    out.append(f"  [旁白] {t}")

txt = "\n".join(out)
Path("docs/旁白清单.txt").write_text(txt, encoding="utf-8")
print(txt[:2600])
