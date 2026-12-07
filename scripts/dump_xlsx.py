"""把素材总览 xlsx 抽成文本。"""

import sys
from openpyxl import load_workbook


def main(path: str, out: str) -> None:
    wb = load_workbook(path, data_only=True)
    lines = []
    for ws in wb.worksheets:
        lines.append(f"\n===== 工作表: {ws.title}  ({ws.max_row} 行 × {ws.max_column} 列) =====")
        for row in ws.iter_rows(values_only=True):
            cells = ["" if v is None else str(v).strip().replace("\n", " / ") for v in row]
            if not any(cells):
                continue
            lines.append(" | ".join(cells))
    content = "\n".join(lines)
    with open(out, "w", encoding="utf-8") as f:
        f.write(content)
    print(f"{len(lines)} lines -> {out}")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
