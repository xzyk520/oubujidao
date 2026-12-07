from openpyxl import load_workbook
from pathlib import Path
p = Path("游戏&展览素材/游戏素材/游戏素材总览.xlsx")
wb = load_workbook(p, data_only=True)
out = []
for ws in wb.worksheets:
    out.append(f"=== {ws.title} ({ws.max_row}x{ws.max_column}) ===")
    for row in ws.iter_rows(values_only=True):
        cells = [str(c).strip() if c is not None else "" for c in row]
        if any(cells):
            out.append(" | ".join(cells))
Path("docs/素材总览v2.txt").write_text("\n".join(out), encoding="utf-8")
print("行数", len(out))
