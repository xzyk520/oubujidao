"""批量修订 app.css 里的对白与标题样式。用 Python 做精确的多行替换，避免手改出错。"""

from pathlib import Path

CSS = Path(__file__).resolve().parent.parent / "src" / "styles" / "app.css"

DIALOGUE = """/* 底部整幅渐隐字幕条：比描边面板更贴合实拍感的插画 */
.dialogue {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  padding: 88px 6% 42px;
  background: linear-gradient(
    180deg,
    rgba(3, 6, 9, 0) 0%,
    rgba(3, 6, 9, 0.58) 32%,
    rgba(2, 5, 8, 0.94) 100%
  );
  animation: fadeIn 320ms ease both;
}

.dialogue__inner {
  position: relative;
  max-width: 1020px;
  margin: 0 auto;
  animation: riseSoft 420ms ease-out both;
}

.dialogue__name {
  position: absolute;
  top: -36px;
  left: 0;
  display: inline-flex;
  align-items: center;
  gap: 9px;
  padding: 5px 16px 5px 12px;
  border-left: 2px solid var(--mint);
  background: rgba(4, 8, 11, 0.55);
  font-family: var(--sans);
  font-size: 12.5px;
  letter-spacing: 0.2em;
  color: var(--mint);
  backdrop-filter: blur(4px);
  -webkit-backdrop-filter: blur(4px);
}

.dialogue__tag {
  padding-left: 9px;
  border-left: 1px solid rgba(159, 230, 205, 0.28);
  font-size: 10px;
  letter-spacing: 0.14em;
  color: rgba(159, 230, 205, 0.6);
}

.dialogue__text {
  margin: 0;
  min-height: 2.2em;
  font-family: var(--serif);
  font-size: clamp(16px, 1.45vw, 22px);
  line-height: 2.05;
  letter-spacing: 0.022em;
  color: #eef1f2;
  text-shadow: 0 2px 16px rgba(0, 0, 0, 0.9);
}

.dialogue--narration .dialogue__text {
  text-align: center;
  color: #dde3e5;
  max-width: 880px;
  margin: 0 auto;
}

"""

NEXT = """.dialogue__next {
  position: absolute;
  right: 0;
  bottom: -24px;
  font-size: 9px;
  color: var(--mint);
  opacity: 0;
  transition: opacity 0.3s;
}

"""

TITLE_BG = """.title__bg img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  opacity: 0.3;
  filter: blur(2.5px) saturate(0.7) brightness(0.85);
  animation: slowDrift 34s ease-in-out infinite alternate;
}
"""

TITLE_VEIL = """.title__veil {
  position: absolute;
  inset: 0;
  background:
    radial-gradient(58% 55% at 50% 44%, rgba(2, 5, 8, 0.5), rgba(1, 3, 6, 0.97) 76%),
    linear-gradient(180deg, rgba(1, 3, 6, 0.9) 0%, transparent 34%, rgba(1, 3, 6, 0.96) 100%);
}
"""

KEYFRAME = """@keyframes riseSoft {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
  to {
    opacity: 1;
    transform: none;
  }
}

"""


def main() -> None:
    s = CSS.read_text(encoding="utf-8")

    # 1. 对白区：从 .dialogue { 到 .dialogue__next { 之前整段换掉
    start = s.index(".dialogue {")
    end = s.index(".dialogue__next {")
    s = s[:start] + DIALOGUE + s[end:]

    # 2. .dialogue__next 规则
    a = s.index(".dialogue__next {")
    b = s.index(".dialogue__next.is-on {")
    s = s[:a] + NEXT + s[b:]

    # 3. 标题背景
    a = s.index(".title__bg img {")
    b = s.index(".title__veil {")
    s = s[:a] + TITLE_BG + "\n" + s[b:]

    a = s.index(".title__veil {")
    b = s.index(".title__inner {")
    s = s[:a] + TITLE_VEIL + "\n" + s[b:]

    # 4. 新增 riseSoft 关键帧
    anchor = "@keyframes bob {"
    s = s.replace(anchor, KEYFRAME + anchor, 1)

    CSS.write_text(s, encoding="utf-8")
    print("app.css patched")


if __name__ == "__main__":
    main()
