"""修 BGM 被章节默认曲覆盖的问题：
剧情步用 step.bgm 换过曲子之后（比如病房用 angerWard），
后面的台词步不该再被章节默认 BGM 抢回去。
"""
from pathlib import Path

p = Path(r"D:\APP\game\src\scenes\StoryPlayer.tsx")
s = p.read_text(encoding="utf-8")

old = """  useEffect(() => {
    const el = bgmRef.current
    if (!el) return
    // 剧情步自带 BGM 的段落（序章）由上面那条 effect 负责，这里不要抢
    if (step?.bgm) return
    if (!chapterKey || !bgmOn || noBgmRef.current) {
      el.pause()
      return
    }
    const src = `/bgm/${chapterKey}.mp3`"""

new = """  useEffect(() => {
    const el = bgmRef.current
    if (!el) return
    // 剧情步自带 BGM 的段落（序章）由上面那条 effect 负责，这里不要抢
    if (step?.bgm) return
    if (!bgmOn) {
      el.pause()
      return
    }
    if (noBgmRef.current) {
      el.pause()
      return
    }
    // 这一章里已经用 step.bgm 换过专门的曲子（比如病房的 angerWard）：别再抢回章节默认曲
    if (bgmKeyRef.current) return
    if (!chapterKey) {
      el.pause()
      return
    }
    const src = `/bgm/${chapterKey}.mp3`"""

if old in s:
    s = s.replace(old, new, 1)
    print("章节 BGM effect 已加保护")
else:
    print("没匹配到章节 BGM effect")

# 换章时清掉「专门 BGM」的标记，让新章节的默认曲生效
old_mount = """    for (let i = Math.min(startAt, steps.length - 1); i >= 0; i -= 1) {
      const amb = steps[i].amb"""
new_mount = """    bgmKeyRef.current = null // 换章重来：清掉上一章专用的 BGM 标记
    for (let i = Math.min(startAt, steps.length - 1); i >= 0; i -= 1) {
      const amb = steps[i].amb"""
if old_mount in s:
    s = s.replace(old_mount, new_mount, 1)
    print("换章时清理 bgmKeyRef")

p.write_text(s, encoding="utf-8")
