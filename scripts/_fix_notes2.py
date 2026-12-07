from pathlib import Path

p = Path(r"D:\APP\game\PROJECT_NOTES.md")
lines = p.read_text(encoding="utf-8").splitlines()
out = []
for ln in lines:
    if "\b" in ln or "\x08" in ln:
        ln = ln.replace("\b", "").replace("\x08", "b")
        ln = ln.replace("build.win.icon", "build.win.icon")
        ln = "- package.json 里 `build.win.icon = \"electron/icon.ico\"`，重打包后 exe 已带新图标"
    out.append(ln)
p.write_text("\n".join(out) + "\n", encoding="utf-8")
print(out[-1])
