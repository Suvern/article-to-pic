<div align="center">

# article-to-pic

**把任意文章链接、笔记或主题，交给 AI Agent 一句话转成高清竖图卡片。**

![Version](https://img.shields.io/badge/version-0.5.2-blue)
![Node](https://img.shields.io/badge/node-%E2%89%A518-green)
![Platform](https://img.shields.io/badge/platform-Windows%20%7C%20macOS%20%7C%20Linux-orange)
![License](https://img.shields.io/badge/license-MIT-green)

</div>

## 为什么是这个 Skill

把文章发到小红书、抖音图文等平台时，直接用 AI 文生图做整张卡片容易产生浓重“AI 味”和中文乱码，想改几个字还要整张重抽，也更容易被平台识别为 AI 生成内容。

`article-to-pic` 坚持 **HTML/CSS 排版 + 代码渲染 + 无头浏览器截图** 生成全部卡片本体——本质上是**排版出图，不是 AI 文生图，不会被平台判定为 AI 生成内容**。文字 100% 锐利、随时可改；AI 生图仅可选作卡片内部局部的无文字简笔画/小插画点缀（`.aigc-slot`）。同时通过统一暖纸骨架锁住账号风格，避免每期画风跳脱。

## 作品展示

> 两篇示例均基于统一暖纸点阵骨架渲染，纯代码 SVG 图解 + Phosphor Icons `duotone` 开源双色图标（零 AI 生图、仅切换主题色 `ocean` / `amber`）。

| 内容 | 主题色 | 原文 | 效果预览 |
|---|---|---|---|
| React 19 新特性速览（6 张） | `ocean` | [source.md](example/1/source.md) | [![React 19 新特性速览](assets/example-1-preview.png)](assets/example-1-preview.png) |
| 美拉德反应科普（6 张） | `amber` | [source.md](example/2/source.md) | [![美拉德反应科普](assets/example-2-preview.png)](assets/example-2-preview.png) |

## 核心特性

- **HTML 渲染防 AI 判定**：卡片本体由 HTML/CSS 排版与无头浏览器截图输出，不是 AI 文生图，无 AI 味、不被平台判定为 AI 生成内容，文字锐利且随时可改；局部 AIGC 插画仅作可选无字点缀。
- **代码 SVG 图解 + 开源双色图标库**：纯代码绘制流程图、对比卡、仪表盘等结构图解，离线内置 Phosphor Icons `duotone`（1,526 枚，MIT），支持中文别名搜索并自动跟随主题色换肤。
- **解耦式账号配置**：头像、昵称 ID、工作目录、评论与关注引导开关等配置保存在 Skill 目录外，升级 Skill 不覆盖；未配置或头像缺失时自动优雅降级，无破图、无空占位。
- **固定暖纸骨架 + 6 套主题色**：统一暖纸底色、点阵质感、圆角边距与字体层级，内置 `coral` / `ocean` / `forest` / `amber` / `plum` / `slate` 6 套预设主题色，按期一键切换不跑偏。
- **复制即发的纯文本 `publish.md`**：每期同步产出标题候选、纯文本正文、话题 Tag 与可选评论区引导，内置格式校验避免 Markdown 残留，可配合 `/humanizer-zh` 去 AI 味润色。
- **多平台多尺寸适配**：覆盖小红书 / 微信图文（`1080×1440`）、抖音（`1080×1920`）、朋友圈（`1080×1080`），也支持自定义尺寸（默认 2x 高清导出）。

## 安装

```bash
npx skills add Suvern/article-to-pic
```

自动安装到本机已识别的 Agent Skill 目录，npm 12+ 也可直接无前缀运行；升级时重新运行即可，不覆盖个人配置。

> 不使用 `skills` CLI 或想在各 Agent 目录保留独立副本时，也可运行内置零依赖安装器：`npm_config_allow_git=all npx --yes github:Suvern/article-to-pic`（Windows PowerShell 先运行 `$env:npm_config_allow_git='all'`）。

## 直接对 Agent 这样说

### 1. 首次配置账号信息

> 帮我初始化 article-to-pic：昵称用“XXX”，头像用 `/path/to/avatar.png`，工作目录放到 `~/notes/xhs-cards`，尾卡开启引导关注和评论引导，插画模式先设为 none。

### 2. 文章链接或本地文件转图文

> 用 article-to-pic 把这篇文章转成小红书图文：`https://example.com/post`（或直接拖入本地 `.md` 文件）。

Agent 会自动整理内容、拆好分镜、画完示意图并先给你确认，确认后再导出高清图和发布文案。

### 3. 只给一个主题直接做一套卡片

> 帮我用 article-to-pic 做一套小红书科普图文，主题是“美拉德反应为什么越煎越香”，琥珀橙主题，6 张左右。

### 4. 改配色、调字数或重出单张卡片

> 把这组卡片换成晴海蓝（ocean）主题，第 3 张文字再精简一点，只重新导出第 3 张。

### 5. 润色可直接粘贴发布的文案

> 把这期的 publish.md 再去一下 AI 味，保留专业术语别乱打比方，直接给我可复制发小红书的版本。

若本机已安装 `/humanizer-zh`，Agent 会自动配合它完成润色；未安装也会按内置规范处理。

## 环境要求

- **Node.js ≥ 18**（无 Playwright / Puppeteer 时走 Chrome CDP 兜底需 Node ≥ 22）
- 本机装有 Google Chrome / Chromium（或 Node 环境可用 Playwright / Puppeteer）

> 开发者、自定义尺寸参数与底层脚本用法见 [SKILL.md](SKILL.md) 及 [references/](references/)。

## License

MIT — 详见 [LICENSE](LICENSE)；内置开源图标库（Phosphor Icons `duotone`，MIT）声明见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。
