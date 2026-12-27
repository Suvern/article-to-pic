# article-to-pic

> 把任意长文或主题转成小红书 / 抖音 / 微信图文 / 朋友圈 可用的竖图卡片。
> **100% HTML/CSS 渲染 + 无头浏览器截图**，严禁 AI 直接生整张卡片；统一暖纸画风骨架，按期切换主题色 token 与局部 AIGC 小插画。

![Version](https://img.shields.io/badge/version-0.5.2-blue)
![Node](https://img.shields.io/badge/node-%E2%89%A518%20(CDP%20%E2%89%A522)-green)
![Platform](https://img.shields.io/badge/platform-Windows%20%7C%20macOS%20%7C%20Linux-orange)
![License](https://img.shields.io/badge/license-MIT-green)

## 为什么是这个 Skill

把文章发到小红书、抖音图文等平台时，直接用 AI 文生图做整张卡片容易产生浓重「AI 味」和中文乱码，想改几个字还要整张重抽。

`article-to-pic` 坚持 **HTML/CSS 排版 + 浏览器截图** 绘制全部卡片本体，文字 100% 锐利可编辑；AI 生图**仅允许**作为卡片内部局部装饰/简笔画/漫画小插画（无文字）嵌入 HTML。同时通过统一视觉骨架锁住账号风格，避免每期画风跳脱。

## 核心特性

- ✅ **制卡硬约束**：卡片本体 100% HTML/CSS 截图；严禁 AI 整卡生图；局部 AIGC 元素必须无文字嵌入 `.aigc-slot`
- ✅ **解耦式 `init` 配置**：账号头像、ID、评论区引导语开关/文案、引导关注开关/文案、AIGC 生图方式（`native` / `external` / `none`）以及可选默认 `workspace`（支持 `git init` + 受管 `.gitignore` 忽略图片/媒体等可再生资源）存储在 Skill 目录外，升级不覆盖
- ✅ **头像 + ID 置入 & 优雅降级**：有配置则每卡顶部置入 `.identity-bar`、尾卡置入 `.follow-card`；未配置或头像缺失时自动省略，无破图、无空占位
- ✅ **固定视觉骨架 + 主题微调**：统一暖纸底色、点阵质感、圆角、边距、字体层级与组件样式，期与期主要差异集中在主题色 token（6 套预设 + 自定义）与局部 AIGC 元素
- ✅ **内置开源双色图标库**：零依赖 `scripts/icons.js` 离线内置全量 **Phosphor Icons `duotone`（1,526 枚，MIT）**，支持中文别名搜索、自动跟随 6 套主题色换肤，并支持通过 Iconify API 按需拉取缓存 200,000+ 开源图标
- ✅ **代码绘制 SVG 真图解 + 黄金图文平衡预算（v0.5.1）**：图负责「一眼看懂结构与重点」，字负责「讲透为什么和怎么做」。提供设备链路、温度计/仪表盘、分子/决策树、锯齿印章/胶带/荧光笔等纯代码 SVG 蓝本（禁 Emoji / 裸字符 `✓/✕` 当主图标）；封面 35–60 字、内容卡正文 95–135 字，非矩阵卡 `<svg>` > 5 告警，印章/胶带整组最多 1–2 处
- ✅ **静态校验 + DOM 溢出/净空/破图检测**：`scripts/validate-html.js` 零浏览器预检（含字数上下限、图标过密、纯文字卡与 Emoji 主图标告警），`scripts/render-cards.js` 支持 Puppeteer / Playwright / 零依赖 Chrome CDP（发现任何问题默认返回非零退出码，`checklist.json` 输出 `footerGapPx`）
- ✅ **发布文案包 `publish.md` 直贴校验与去 AI 味（v0.5.2）**：每期输出纯文本可直贴的标题候选、正文、5–6 个按配方选词的话题 Tag 与评论区引导语；新增零依赖 `scripts/validate-publish.js` 拦截 Markdown 残留并告警 `「」` / AI 口癖 / 长英文 Tag，推荐配合 `/humanizer-zh` 润色（严守专业性红线）
- ✅ **跨平台多尺寸**：小红书 / 微信图文 `1080×1440`、抖音 `1080×1920`、朋友圈 `1080×1080`、自定义 `--size WxH`（默认 2x 输出）

## 作品展示（v0.5.1 平衡版示例）

> 以下两篇示例均基于 `v0.5.1` 统一暖纸点阵骨架（`templates/base-tokens.css`）重新生成，贯彻「图负责一眼看懂结构与重点，字负责讲透为什么和怎么做」：纯代码 SVG 真图解 + 克制使用的 Phosphor Icons `duotone` 开源双色图标 + 每组仅 1 处印章（零 AI 生图、零 Emoji / 裸字符主图标，仅切换主题色 token `ocean` / `amber`）；顶部署名 `中路法师王昭君`，纯卡片收尾（无引导关注 / 无评论引导）。

| 内容简介 | 主题色 | 原文链接 | 抓取后的 MD | 生成效果 |
|---|---|---|---|---|
| React 19 新特性速览（6 张，524 字 / 19 SVG） | `ocean` | [掘金](https://juejin.cn/post/7445112318694146085) | [source.md](example/1/source.md) | [![React 19](assets/example-1-preview.png)](assets/example-1-preview.png) |
| 美拉德反应科普（6 张，705 字 / 21 SVG） | `amber` | [维基百科](https://zh.wikipedia.org/wiki/%E7%BE%8E%E6%8B%89%E5%BE%B7%E5%8F%8D%E5%BA%94) | [source.md](example/2/source.md) | [![美拉德反应](assets/example-2-preview.png)](assets/example-2-preview.png) |

### 可选依赖 / Prerequisites

- **Node.js ≥ 18**（使用零依赖 Chrome CDP 截图兜底时需 Node ≥ 22）
- **浏览器引擎**：自动按顺序探测 `puppeteer` → `playwright` → 本机 Google Chrome / Chromium（CDP）
- **推荐可选 Skill：`/humanizer-zh`** — 在 Step 6 生成 `publish.md` 初稿后用于去 AI 味润色（若本机已安装则自动调用，并严守专业性红线：保留事实、术语、边界条件、调用关系与确定程度；未安装时按内置清单执行且不中断流程）

## 一行命令安装与初始化

### 方式一：`npx` 安装脚本（推荐，零依赖、支持多 Agent 与幂等升级）

默认安装到通用目录 `~/.agents/skills/article-to-pic`，并自动检测本机已存在的 Agent 目录（`~/.claude`、`~/.codex`、`~/.gemini`、`~/.gemini/config`、`~/.cursor`）。

```bash
# 自动检测本机 Agent + 通用 ~/.agents/skills
npx --yes github:Suvern/article-to-pic

# 安装到全部受支持的 Agent 目录
npx --yes github:Suvern/article-to-pic --all

# 指定目标 Agent 安装
npx --yes github:Suvern/article-to-pic --agents claude,codex,gemini,antigravity,cursor,agents

# 安装到指定精确目录 / 仅预览
npx --yes github:Suvern/article-to-pic --dir /path/to/article-to-pic
npx --yes github:Suvern/article-to-pic --dry-run
```

> npm 12+ 说明：npm 12 默认禁用 git 依赖拉取（报 `EALLOWGIT`）。遇到该报错时请在命令前加上 `npm_config_allow_git=all`，例如：
> `npm_config_allow_git=all npx --yes github:Suvern/article-to-pic`（Windows PowerShell 先执行 `$env:npm_config_allow_git='all'`）。
>
> 私有仓库说明：需先配置本机 Git 凭据（如 `gh auth login` 配套 `gh auth git-credential`），或克隆后在仓库目录执行 `node bin/install.js`。
>
> 升级 / 重新安装：重复执行上述命令即可，脚本以临时目录切换方式幂等覆盖 Skill 运行文件，**绝不会修改或覆盖 `~/.config/article-to-pic/`**（或 Windows `%APPDATA%\article-to-pic\`）中的 `config.json` 与托管头像。

### 方式二：`npx skills`（兼容 `skills.sh` 规范）

本仓库根目录提供标准 `SKILL.md`，也可通过 `npx skills` 发现与安装（私有仓库需已配置 Git 凭据，或先克隆后对本地目录 `.` 执行）：

```bash
# 查看仓库中的 Skill
npx skills add Suvern/article-to-pic --list

# 全局安装到多个 Agent（--copy 为复制而非软链）
npx skills add Suvern/article-to-pic -g -a claude-code codex gemini-cli antigravity cursor --copy
```

> 区别提示：在 `npx skills` 中，`codex`、`gemini-cli`、`cursor` 默认映射到通用目录 `~/.agents/skills/`，`claude-code` 映射到 `~/.claude/skills/`，`antigravity` 映射到 `~/.gemini/config/skills/`。如果你希望 `~/.codex/skills/`、`~/.gemini/skills/` 或 `~/.cursor/skills/` 也保留独立完整副本，推荐使用上面的 **方式一**（`npx --yes github:Suvern/article-to-pic`）。

### 支持的 Agent 目录映射

| `--agents` 参数 | 别名 | 目标目录 |
| --- | --- | --- |
| `agents` | `universal` | `~/.agents/skills/article-to-pic` |
| `claude` | `claude-code` | `~/.claude/skills/article-to-pic` |
| `codex` | - | `~/.codex/skills/article-to-pic` |
| `gemini` | `gemini-cli` | `~/.gemini/skills/article-to-pic` |
| `antigravity` | `agy` | `~/.gemini/config/skills/article-to-pic` |
| `cursor` | - | `~/.cursor/skills/article-to-pic` |

安装脚本仅复制运行必需文件：`SKILL.md`、`AGENTS.md`、`LICENSE`、`THIRD_PARTY_NOTICES.md`、`references/`、`scripts/`（含 `icons.js` 与内置 Phosphor 双色图标数据）、`templates/`（自动排除 `.git`、`node_modules`、`.DS_Store`、`Thumbs.db` 以及 `example/`、`tests/`、`assets/` 等非运行目录），并保持相对文档链接完整。其他环境变量：`ARTICLE_TO_PIC_INSTALL_DIR`（自定义精确安装目录）、`ARTICLE_TO_PIC_REPO`、`ARTICLE_TO_PIC_REF`。

### 安装后首次初始化

```bash
# 1. 初始化你的账号配置与可选默认 workspace（保存在用户目录，升级 Skill 不会覆盖）
node <skill-dir>/scripts/config.js init

# 2. 查看配置路径与状态
node <skill-dir>/scripts/config.js path
node <skill-dir>/scripts/config.js show
```

（若就在仓库目录内使用，可直接运行 `node scripts/config.js init`。）配置字段与非交互模式详见 [`references/init-config.md`](references/init-config.md)。

## 工作流

```mermaid
flowchart TD
  I[0. init 配置（首次或按需）] -.-> A
  A[1. 获取内容 source.md] --> B[2. 自然分段 segments.md]
  B --> C[3. 内容分析 analysis.md]
  C --> D[4. 分镜设计 outline.md + 闸门 A]
  D --> G{{用户确认 outline 与图点}}
  G -->|通过| E[5. 生成 HTML + 静态校验]
  G -->|修改| D
  E --> F[6. 截图导出 + 终检 + publish.md]
```

## 快速校验与渲染

```bash
# 运行仓库单元测试
node tests/run-tests.js

# 搜索与提取开源双色 SVG 图标（离线内置 1,526 枚 Phosphor duotone，支持中文别名）
node scripts/icons.js list --category tech
node scripts/icons.js search 服务器
node scripts/icons.js get hard-drives --size 56 --inline
# 可选：从 Iconify 按需拉取任意开源图标到本地缓存
node scripts/icons.js fetch lucide:flame --out <work-dir>/html/assets/icons

# 静态校验 HTML（无需浏览器；多账号/隔离环境请显式传 --config <path>）
node scripts/validate-html.js <work-dir>/html/cards.html --config "<config-path>"

# 渲染 PNG 并生成 checklist.json（自动选用 puppeteer / playwright / Chrome CDP；有问题默认非零退出）
node scripts/render-cards.js <work-dir>/html/cards.html --out <work-dir>/png --platform xhs --config "<config-path>"

# 校验 publish.md 纯文本直贴规范（支持 --json / --strict）
node scripts/validate-publish.js <work-dir>/publish.md
```

## 平台尺寸对照

| 参数 | 平台 | 逻辑尺寸 | 默认 2x 像素 |
|---|---|---|---|
| `xhs`（默认） | 小红书 | 1080×1440 (3:4) | 2160×2880 |
| `douyin` | 抖音 / 视频号 | 1080×1920 (9:16) | 2160×3840 |
| `wechat` | 微信图文 | 1080×1440 (3:4) | 2160×2880 |
| `circle` | 朋友圈 | 1080×1080 (1:1) | 2160×2160 |
| `--size WxH` | 自定义 | 用户指定 | `2W×2H` |

## 仓库结构

```text
article-to-pic/
├── package.json        # npx 一键安装入口配置（零依赖）
├── bin/                # 多 Agent npx 安装脚本（install.js）
├── AGENTS.md           # 仓库护栏规范
├── SKILL.md            # Skill 主入口说明
├── scripts/            # 解耦配置、开源图标库 CLI、静态校验、多引擎渲染脚本
│   └── data/           # 内置 Phosphor Icons duotone 1,526 枚紧凑 SVG 数据（MIT）
├── THIRD_PARTY_NOTICES.md # 第三方开源图标库 MIT 许可证声明
├── templates/          # 统一 CSS 骨架与独立截图脚本模板
├── references/         # 各步骤方法论与设计系统规范
├── tests/              # 单元测试与渲染冒烟测试
├── assets/             # README 预览图
└── example/            # v0.5.1 示例（example/1、example/2）与历史归档
```

## 字体

首选 Google Fonts **Noto Sans SC** / **JetBrains Mono**（SIL OFL），并内置完整的 macOS / Windows / Linux 系统中文字体回退链，离线环境也可正常渲染。

## License

MIT — 详见 [LICENSE](LICENSE)；内置开源图标库（Phosphor Icons v2.1.1 `duotone`，MIT）归属声明见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。
