"""修正 PROJECT_NOTES 里刚追加的 1.0.0 段落（反引号被 PowerShell 转义吃掉了）。"""
from pathlib import Path

p = Path(r"D:\APP\game\PROJECT_NOTES.md")
s = p.read_text(encoding="utf-8")
marker = "## 正式发行 1.0.0（2026-12-06）"
idx = s.find(marker)
if idx == -1:
    raise SystemExit("没找到 1.0.0 段落")

section = """## 正式发行 1.0.0（2026-12-06）

- `package.json` 版本号 0.1.2 → **1.0.0**，作为正式第一版
- 打包命令：`npm run pack`（vite build + electron-builder --win portable）
- 产物：`release/oubujidao-1.0.0.exe`（273.6 MB，portable，免安装）
  - 版本信息：FileVersion / ProductVersion = 1.0.0，ProductName = 偶布吉岛
  - 包内资源：dist 501 个文件、音频 337 个（voice-lines / bgm / sfx 全部在内）
- 旧版 `release/oubujidao-0.1.2.exe` 保留作对照
- 注意：electron-builder 提示未配置图标与签名（沿用 Electron 默认图标、未签名），
  正式对外发行如需自定义图标/签名，再补 `electron/` 下的 icon 与证书
"""
s = s[:idx] + section
p.write_text(s, encoding="utf-8")
print("已修正 1.0.0 段落")
print(s[-500:])
