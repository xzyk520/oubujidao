"""把剧本 docx 抽成纯文本，便于逐段阅读与引用。"""

from docx import Document
from docx.table import Table
from docx.text.paragraph import Paragraph
import sys


def iter_block_items(parent):
    from docx.oxml.ns import qn

    body = parent.element.body
    for child in body.iterchildren():
        if child.tag == qn("w:p"):
            yield Paragraph(child, parent)
        elif child.tag == qn("w:tbl"):
            yield Table(child, parent)


def main(path: str, out: str) -> None:
    doc = Document(path)
    lines = []
    for block in iter_block_items(doc):
        if isinstance(block, Paragraph):
            text = block.text.strip()
            if not text:
                continue
            style = block.style.name if block.style is not None else ""
            if style.startswith("Heading") or style == "Title":
                lines.append(f"\n### [{style}] {text}")
            else:
                lines.append(text)
        else:
            lines.append("\n[表格]")
            for row in block.rows:
                cells = [c.text.strip().replace("\n", " / ") for c in row.cells]
                lines.append(" | ".join(cells))
            lines.append("[/表格]\n")

    content = "\n".join(lines)
    with open(out, "w", encoding="utf-8") as f:
        f.write(content)
    print(f"paragraphs -> {len(lines)} lines, {len(content)} chars -> {out}")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
