# 偶布吉岛

一款叙事向网页游戏（同时可打包成 Windows 桌面版）。
玩家扮演昏迷中的**小吉**，在名为「偶布吉岛」的梦境里旁观自己的记忆，
跟着记忆向导**小岛**走过嫉妒、悲伤、愤怒、喜悦、惊喜、平静六段往事，
最后决定要不要醒过来。

- 正式版本：**1.0.0**
- 技术栈：React 19 + TypeScript + Vite 6 + Three.js；桌面版用 Electron 打包
- 开发记录与踩坑说明见 [`PROJECT_NOTES.md`](PROJECT_NOTES.md)
- 剧情文本见 `aiart剧本-定稿版.docx`（约定：台词逐字照剧本，不能改写）

---

## 快速开始

```bash
npm install
npm run dev        # http://localhost:5273
```

| 命令 | 作用 |
|---|---|
| `npm run dev` | 开发服务器（端口 5273） |
| `npm run build` | 构建到 `dist/` |
| `npm run typecheck` | TypeScript 类型检查 |
| `npm run pack` | 构建 + 打 Windows 免安装包（`release/偶布吉岛-<版本>.exe`） |

> 构建产物必须过 HTTP 打开，双击 `dist/index.html` 会被 ES module 的跨域策略拦住。

---

## 目录结构

```
src/
  types.ts            Step / Cam / 存档结构
  App.tsx             阶段切换（标题 → 各章 → 章节卡）
  audio.ts            合成音效接口（实际只有 public/sfx 里的真实素材发声）
  sfx.ts              环境音（amb）与一次性音效（hit）的统一入口
  voice.ts            台词 → 配音文件查表（归一键名 = 说话人 + 去标点文本）
  portrait.ts         说话人立绘查表（谁 + 心情/形态 → 图片）
  save.ts             localStorage 存档（步数级续玩）
  story/              剧本：每章一个 Step[] 数组
    prologue.ts  ch1.ts  ch1b.ts  ch2.ts  ch3.ts  ch4.ts  ch5.ts  ch6.ts
  scenes/
    StoryPlayer.tsx   播放器：推进、配音、BGM、环境音、小游戏、选项、图鉴
    Title.tsx         标题页
    ChapterCard.tsx   章节卡
    *.tsx             各个小游戏组件
  components/         Stage（背景/镜头/特效）、Dialogue、各种过场组件
public/
  assets/             场景图、立绘、视频
  bgm/                章节 BGM 与专用曲
  sfx/                音效与环境音
  voice-lines/        台词配音（_index.tsv 记录每个文件对应哪句）
  minigames/          单文件 HTML 小游戏（iframe 挂载）
electron/             Electron 主进程与打包资源（含应用图标）
scripts/              素材处理、配音对齐、审计等开发脚本
docs/                 剧本纯文本与素材清单
legacy/               早期原型代码，不参与构建
```

---

## 六章内容

| 章节 | 主题 | 主要内容 |
|---|---|---|
| 序章 | — | 心电图 → 六件旧物 → 童年的房间，小岛登场 |
| 第一章 | 嫉妒 | 小偶、比赛、送行、宿舍、出租屋、电视采访、记忆分屏 |
| 第二章 | 悲伤 | 哥哥小布的车祸与遗物：打包旧物、纸船、雨中奔跑 |
| 第三章 | 愤怒 | 加班、送外卖、被抢功劳、与老板冲突、病房 |
| 第四章 | 喜悦 | 夜市：打气球、UNO、跑腿；深夜路边与小布的消息 |
| 第五章 | 惊喜 | 露营：钓鱼、烤棉花糖、抓萤火虫；湖边夜谈 |
| 第六章 | 平静 | 回程公交、车窗记忆、六颗水晶合体与收尾 |

小游戏共 16 个（`bike` 骑车、`tiles` 四色方块、`chores` 下班后的厨房、`boat` 纸船、
`rain` 雨夜跑酷、`packing` 打包旧物、`office` 办公室、`scooter` 小吉速递、
`shooting` 打气球、`uno` UNO、`foodrun` 夜市跑腿、`slide` 拼图、
`fishing` 钓鱼、`marshmallow` 烤棉花糖、`firefly` 抓萤火虫、`window` 车窗找东西）。

---

## 演出是怎么做的

**分镜就是数据。** 每章是一个 `Step[]`，一步声明背景、镜头推拉、台词、音效、选项等：

```ts
d('3.11-ward.jpg', '小岛', '惊喜和意外还是有区别的吧。', { xiaodao: 'surprise' })
```

常用字段：

| 字段 | 说明 |
|---|---|
| `bg` / `video` | 背景图或过场视频 |
| `who` / `text` / `mood` | 说话人、台词、表情（决定立绘） |
| `cam` | 镜头推拉：`{ from, to, dur }`，每张静帧都有缓慢 Ken Burns |
| `fadeIn` / `fadeMs` | 白光、黑场转场 |
| `amb` / `fadeAmb` | 循环环境音（雨、市集、森林…） |
| `hit` / `hitMs` | 一次性音效；`hitMs` 用来截断长素材（铃声、心跳尾巴） |
| `bgm` / `bgmFade` | 覆盖章节 BGM（比如病房专用的《愤怒过后回到病房》） |
| `minigame` | 挂一个小游戏 |
| `choice` | 选项，选中后插入若干步再回主线 |
| `chapter` | 章节结算卡 |

几条约定：

- 台词要**逐字照剧本**，不改写、不合并；
- 纯旁白（`narration: true`）只显示字幕、不显示说话人；
- 手机消息 / 邮件（`tag: '消息' | '邮件'`）只出字幕 + 提示音，**不出配音**；
- 小游戏结束一律用它自己的结算页，点「继续」推进剧情；
- 镜头状态会在步骤间延续，进入新镜头时记得显式归位。

---

## 音频

- **BGM**：`public/bgm/`，按章节循环；`Step.bgm` 可以整段覆盖。
- **环境音**：`public/sfx/`，`amb` 指定后一直循环，直到下一步改掉。
- **配音**：`public/voice-lines/`，由 `src/voice.ts` 用「说话人 + 去标点文本」查表；
  逐条对照见 `public/voice-lines/_index.tsv`。
- 素材响度统一压平过（小吉 71.5 dB / 小岛 70.5 / 小布 69.6 / 配角 68.5），
  重新替换录音后跑 `scripts/_balance_now.py` 即可恢复一致。

---

## 打包与发行

```bash
npm run pack
# 产物：release/偶布吉岛-1.0.0.exe（portable，免安装，约 274 MB）
```

- 应用图标：`electron/icon.ico`（由 `scripts/_make_icon.py`、`_make_icon_bg2.py` 生成）
- 打包配置在 `package.json` 的 `build` 段（`electronDist` 指向本地 Electron，避免重复下载）
- 目前**没有代码签名**，Windows 可能提示「未知发布者」；正式对外发行建议补证书

---

## 仓库说明

- 仓库只包含**运行游戏所需的资源**（`public/` 下的图、音、视频，约 200 MB）。
- 原始美术/音频素材（`游戏&展览素材/`，约 579 MB）与打包产物（`release/`、`dist/`）
  不入库，`.gitignore` 已排除；需要原始素材请找项目负责人。
- `legacy/` 是最早期原型（3D 展厅版本），仅供追溯，不参与构建。
