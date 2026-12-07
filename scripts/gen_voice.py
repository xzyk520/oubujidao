import json, re, shutil
import av
from pathlib import Path

MAP = Path("scripts/_map_v2.json")
OVR = Path("scripts/_voice_overrides.json")
SRC = Path(r"C:\Users\15711\Desktop\配音_统一音量")
DST = Path("public/voice-lines")
IDX = DST / "_index.tsv"

mapt = json.loads(MAP.read_text(encoding="utf-8"))
ovr = json.loads(OVR.read_text(encoding="utf-8-sig")) if OVR.exists() else {}

def dur(p):
    with av.open(str(p)) as c:
        st = c.streams.audio[0]
        if st.duration and st.time_base: return float(st.duration*st.time_base)
        n=0; sr=st.rate or 32000
        for fr in c.decode(st): n += fr.samples
        return n/sr

# 源文件集合 = 映射 + 覆盖
wanted = {}
for k, v in mapt.items():
    wanted[k] = f'{v["folder"]}/{v["file"]}'
for k, s in ovr.items():
    wanted[k] = s

prefix = {"小吉":"xj","小岛":"xd","小布":"xb","小偶":"xo","其他":"qt"}
# 重新编号（按源文件排序，稳定）
sources = sorted(set(wanted.values()))
name_of = {}
rows = []
for i, s in enumerate(sources, 1):
    folder, fname = s.split("/", 1)
    name = f'{prefix.get(folder,"qt")}-{i:03d}.wav'
    src = SRC / folder / fname
    if not src.exists():
        print("缺:", s); continue
    shutil.copyfile(src, DST / name)
    name_of[s] = (name, round(dur(src), 2))
    rows.append(f"{name}\t{s}\t{name_of[s][1]}")
IDX.write_text("文件名\t源文件\t时长\n" + "\n".join(rows), encoding="utf-8")

old = Path("src/voice.ts").read_text(encoding="utf-8")
texts = dict(re.findall(r'"([^"]+)": \{[^}]*text: "([^"]*)" \}', old))

out = ["/* 自动生成：每句台词 → 一个配音文件（原名对照见 voice-lines/_index.tsv） */", "",
       "export interface VoiceClip { src: string; t: number; e: number; who: string; text: string }", "",
       "export const VOICE: Record<string, VoiceClip> = {"]
n = 0
for key, s in sorted(wanted.items()):
    if s not in name_of: continue
    name, d = name_of[s]
    who = key.split("|", 1)[0]
    text = texts.get(key) or key.split("|", 1)[1]
    out.append(f'  {json.dumps(key, ensure_ascii=False)}: {{ src: "/voice-lines/{name}", t: 0, e: {d}, who: {json.dumps(who, ensure_ascii=False)}, text: {json.dumps(text, ensure_ascii=False)} }},')
    n += 1
out.append("}")
out.append('''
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
Path("src/voice.ts").write_text("\n".join(out), encoding="utf-8")
print("生成条目", n, " 覆盖", len(ovr))
