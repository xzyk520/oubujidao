from pathlib import Path

p = Path(r"D:\APP\game\src\styles\app.css")
css = p.read_text(encoding="utf-8")
if ".endmo.is-black" in css:
    print("已有规则，跳过")
else:
    css += """

/* 第六章结尾：屏闪结束直接切全黑，字同时变亮 */
.endmo.is-black {
  background: #000;
}

.endmo.is-black .endmo__img {
  opacity: 0 !important;
  animation: none !important;
}

.endmo.is-black .endmo__text {
  color: #fff;
}

.endmo__text {
  color: rgba(214, 220, 224, 0.82);
  text-shadow: 0 2px 26px rgba(0, 0, 0, 0.75);
  transition: color 240ms ease;
}
"""
    p.write_text(css, encoding="utf-8")
    print("已追加样式")
