"""让「剧情步覆盖的 BGM」在之后的台词步里也沿用它的增益（否则会被章节默认增益压低）。"""
from pathlib import Path

p = Path(r"D:\APP\game\src\scenes\StoryPlayer.tsx")
s = p.read_text(encoding="utf-8")

anchor = "  // 剧情步自己挂的 BGM（序章没有章节号，用 step.bgm 指定开场曲）"
if "bgmKeyRef" not in s:
    s = s.replace(
        anchor,
        "  // 当前生效的 BGM 名（剧情步可以覆盖章节默认曲，后面的台词步沿用它）\n"
        "  const bgmKeyRef = useRef<string | null>(null)\n\n" + anchor,
        1,
    )
    print("已加 bgmKeyRef")

old_src = "    const src = BGM_FILES[step.bgm] ?? `/bgm/${step.bgm}.mp3`"
if old_src in s:
    s = s.replace(old_src, "    bgmKeyRef.current = step.bgm\n" + old_src, 1)
    print("已记录当前 BGM")

old_g = "    const g = bgmGain(step?.bgm ?? chapterKey)"
if old_g in s:
    s = s.replace(old_g, "    const g = bgmGain(step?.bgm ?? bgmKeyRef.current ?? chapterKey)", 1)
    print("压低时改用覆盖后的增益")

p.write_text(s, encoding="utf-8")
