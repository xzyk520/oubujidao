"""第四章夜市段：停掉 BGM、让夜市环境音当主音；打气球说明改成「打中五个以上」。"""
from pathlib import Path

root = Path(r"D:\APP\game")

# ---------- 1. Step 增加 noBgm ----------
p = root / "src/types.ts"
s = p.read_text(encoding="utf-8")
if "noBgm" not in s:
    s = s.replace(
        "  /** 同一步再叠一层一次性音效（比如台词音效 + 环境垫音） */",
        "  /** 这一段不要 BGM（比如夜市只留环境音），直到下一步显式写回 false */\n"
        "  noBgm?: boolean\n"
        "  /** 同一步再叠一层一次性音效（比如台词音效 + 环境垫音） */",
        1,
    )
    p.write_text(s, encoding="utf-8")
    print("types 已加 noBgm")

# ---------- 2. StoryPlayer：BGM 尊重 noBgm ----------
p = root / "src/scenes/StoryPlayer.tsx"
s = p.read_text(encoding="utf-8")

if "noBgmRef" not in s:
    s = s.replace(
        "  // 当前生效的 BGM 名（剧情步可以覆盖章节默认曲，后面的台词步沿用它）",
        "  /** 这一段是否关掉 BGM（夜市那种只留环境音的段落） */\n"
        "  const noBgmRef = useRef(false)\n\n"
        "  // 当前生效的 BGM 名（剧情步可以覆盖章节默认曲，后面的台词步沿用它）",
        1,
    )

old_chapter = """  useEffect(() => {
    const el = bgmRef.current
    if (!el) return
    // 剧情步自带 BGM 的段落（序章）由上面那条 effect 负责，这里不要抢
    if (step?.bgm) return
    if (!chapterKey || !bgmOn) {
      el.pause()
      return
    }"""
new_chapter = """  // 记下「这一段关不关 BGM」，后面的台词步沿用
  useEffect(() => {
    if (step?.noBgm !== undefined) noBgmRef.current = step.noBgm
  }, [index, step?.noBgm])

  useEffect(() => {
    const el = bgmRef.current
    if (!el) return
    // 剧情步自带 BGM 的段落（序章）由上面那条 effect 负责，这里不要抢
    if (step?.bgm) return
    if (!chapterKey || !bgmOn || noBgmRef.current) {
      el.pause()
      return
    }"""
if old_chapter in s:
    s = s.replace(old_chapter, new_chapter, 1)
    print("章节 BGM effect 已支持 noBgm")
else:
    print("章节 BGM effect 没匹配到")

old_deps = "  }, [chapterKey, bgmOn])\n\n  // 有台词配音时把 BGM 压低一点"
new_deps = "  }, [chapterKey, bgmOn, index, step?.noBgm])\n\n  // 有台词配音时把 BGM 压低一点"
if old_deps in s:
    s = s.replace(old_deps, new_deps, 1)
    print("章节 BGM effect 依赖已补 index")

old_duck = """    if (step?.bgm) return
    if (!el || (!chapterKey && !step?.bgm)) return"""
new_duck = """    if (step?.bgm) return
    if (noBgmRef.current) return
    if (!el || (!chapterKey && !step?.bgm)) return"""
if old_duck in s:
    s = s.replace(old_duck, new_duck, 1)
    print("压低 effect 已跳过 noBgm 段")

p.write_text(s, encoding="utf-8")

# ---------- 3. ch4：夜市段关 BGM ----------
p = root / "src/story/ch4.ts"
s = p.read_text(encoding="utf-8")
old = "  d('4.2-shooting.jpg', '同事B', '等一下！这里！', { sec: '4.2', amb: 'market' }),"
new = "  // 夜市这一段只留环境音，不放 BGM\n  d('4.2-shooting.jpg', '同事B', '等一下！这里！', { sec: '4.2', amb: 'market', noBgm: true }),"
if old in s:
    s = s.replace(old, new, 1)
    print("4.2 已关 BGM")

old2 = "  { bg: img('4.5-street.jpg'), sec: '4.5', minigame: 'foodrun', amb: 'traffic' },"
new2 = "  // 离开夜市，BGM 恢复\n  { bg: img('4.5-street.jpg'), sec: '4.5', minigame: 'foodrun', amb: 'traffic', noBgm: false },"
if old2 in s:
    s = s.replace(old2, new2, 1)
    print("4.5 已恢复 BGM")
p.write_text(s, encoding="utf-8")

# ---------- 4. 打气球说明：5 个以上 ----------
p = root / "src/scenes/BalloonAim.tsx"
s = p.read_text(encoding="utf-8")
reps = [
    (
        "同事B非要那只最大的玩偶。摊主递过来十支镖，说打中十个就归你——\n"
        "              小吉掂了掂手里的镖，觉得这事好像没那么容易。",
        "同事B非要那只最大的玩偶。摊主递过来十支镖，说打中五个以上就归你——\n"
        "              小吉掂了掂手里的镖，觉得这事好像没那么容易。",
    ),
    (
        "<b>④ 镖数</b> 两排共十个气球，飞镖只有十支，等于一次都不能偏。",
        "<b>④ 镖数</b> 两排共十个气球，飞镖十支，打中五个以上就算过。",
    ),
    ("打完十个气球或镖用完就收摊", "十支镖打完就收摊"),
]
for a, b in reps:
    if a in s:
        s = s.replace(a, b, 1)
        print("说明改了一处:", b[:16])
    else:
        print("没匹配到:", a[:18])
p.write_text(s, encoding="utf-8")
