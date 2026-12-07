import json, re, shutil, wave
from pathlib import Path
mapt = json.load(open("scripts/_text_map.json", encoding="utf-8"))
SRC = Path(r"C:\Users\15711\Desktop\配音_统一音量")
DST = Path("public/voice-lines"); DST.mkdir(parents=True, exist_ok=True)

def ascii_name(folder, file):
    tag = re.sub(r"[^A-Za-z0-9]+", "-", file.rsplit(".", 1)[0]).strip("-").lower()
    pre = {"小吉":"xj","小岛":"xd","小布":"xb","小偶":"xo","其他":"qt"}[folder]
    return f"{pre}-{tag}.wav"

out = {}
for key, v in mapt.items():
    src = SRC / v["folder"] / v["file"]
    if not src.exists(): continue
    name = ascii_name(v["folder"], v["file"])
    dst = DST / name
    if not dst.exists(): shutil.copyfile(src, dst)
    with wave.open(str(dst), "rb") as w:
        dur = w.getnframes() / w.getframerate()
    out[key] = {"src": "/voice-lines/" + name, "t": 0.0, "e": round(dur, 2),
                "who": v["who"], "text": v["text"]}

lines = ["/* 自动生成：每句台词对应的配音文件（由切好的短音频一一对齐）", "",
         "export interface VoiceClip { src: string; t: number; e: number; who: string; text: string }", "",
         "export const VOICE: Record<string, VoiceClip> = {"]
for k, v in sorted(out.items()):
    lines.append(f'  {json.dumps(k, ensure_ascii=False)}: {{ src: {json.dumps(v["src"])}, t: 0, e: {v["e"]}, who: {json.dumps(v["who"], ensure_ascii=False)}, text: {json.dumps(v["text"], ensure_ascii=False)} }},')
lines.append("}")
lines.append('''
/** 台词查表用的归一化：去掉标点、空白、括号 */
export function voiceKey(text: string): string {
  return (text || '').replace(/[^\\u4e00-\\u9fa5A-Za-z0-9]/g, '')
}

/** 找到这一句的配音（没有就返回 null） */
export function voiceFor(who: string | undefined, text: string | undefined): VoiceClip | null {
  if (!who || !text) return null
  const k = voiceKey(text)
  if (!k) return null
  return VOICE[`${who}|${k}`] ?? null
}
''')
Path("src/voice.ts").write_text("\n".join(lines), encoding="utf-8")
size = sum(f.stat().st_size for f in DST.glob("*.wav")) / 1024 / 1024
print("写入 public/voice-lines:", len(list(DST.glob('*.wav'))), "个文件", round(size, 1), "MB")
print("voice.ts 条目:", len(out))
