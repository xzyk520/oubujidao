from pathlib import Path

p = Path(r"D:\APP\game\src\styles\app.css")
css = p.read_text(encoding="utf-8")

old_block_start = css.find(".ow__result {")
if old_block_start == -1:
    raise SystemExit("没找到 .ow__result")

# 找到这个规则结束的 }
end = css.find("}", old_block_start) + 1
old = css[old_block_start:end]

new = """.ow__result {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 16px;
  background: rgba(4, 6, 9, 0.88);
  text-align: center;
}

.ow__result p { margin: 0; font-size: 14px; letter-spacing: 0.24em; color: rgba(255, 255, 255, 0.5); }
.ow__result b { font-size: 30px; color: #ffe2a0; font-weight: 500; letter-spacing: 0.04em; }

/* 两个按钮并排、等宽 */
.ow__actions {
  display: flex;
  gap: 14px;
  margin-top: 6px;
}

.ow__actions .btn {
  min-width: 152px;
}"""

css = css.replace(old, new, 1)
p.write_text(css, encoding="utf-8")
print("替换完成，原块：", old.splitlines()[0])
