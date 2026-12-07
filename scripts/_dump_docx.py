from docx import Document
from pathlib import Path
p = Path("游戏调整-v1.docx")
doc = Document(p)
lines = []
for para in doc.paragraphs:
    t = para.text.strip()
    if t:
        lines.append(t)
# 表格也读出来
for ti, table in enumerate(doc.tables):
    lines.append(f"--- 表格 {ti+1} ---")
    for row in table.rows:
        cells = [c.text.strip().replace("\n", " ") for c in row.cells]
        lines.append(" | ".join(cells))
out = Path("docs/调整要求.txt")
out.write_text("\n".join(lines), encoding="utf-8")
print("段落", len(lines), "字符", sum(len(x) for x in lines))
