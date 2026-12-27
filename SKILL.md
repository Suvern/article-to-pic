---
name: article-to-pic
description: Generate vertical image cards for 小红书/抖音/微信图文/朋友圈 from articles or topics (公众号/掘金/CSDN/blogs/markdown/主题). ALWAYS renders cards via HTML/CSS + headless browser screenshots (never full-card AI generation) with a unified warm-paper visual skeleton, customizable theme color tokens, optional local AIGC spot illustrations, decoupled user init config (avatar, ID, comment CTA, follow CTA, AIGC mode), and publish copy pack. Use when user says "文章转图片", "长文做图文笔记", "公众号文章发小红书", "博客转图文卡", "做小红书图文", or wants to initialize account config ("init", "配置头像", "配置 ID").
metadata:
  version: 0.5.2
  openclaw:
    homepage: local://article-to-pic
---

# article-to-pic

把任意长文或主题转成小红书 / 抖音 / 微信图文 / 朋友圈笔记的通用 Agent Skill。

## 制卡硬约束（红线，不可妥协）

1. **卡片本体 100% 必须使用 HTML/CSS + 无头浏览器截图绘制**（[`scripts/render-cards.js`](scripts/render-cards.js) 或 [`templates/shoot.js.tmpl`](templates/shoot.js.tmpl)）。
2. **严禁直接调用模型生图能力生成整张卡片**（防止 AI 味过浓与中文变形；包括整卡封面底图+文字、整卡信息图、全图兜底派）。
3. **允许仅在卡片内部局部元素使用 AIGC**（简笔画、漫画小格、手绘小插画、装饰贴纸），prompt 必须含 `no text, no letters, no words, no Chinese characters`，以图片资源嵌入 HTML 的 `.aigc-slot` 容器。
4. **固定整体画风 + 主题微调**：所有期次必须复用 [`references/design-system.md`](references/design-system.md) 与 [`templates/base-tokens.css`](templates/base-tokens.css) 的统一视觉骨架；期与期之间的画风差异**主要体现在主题色 token 和 AIGC 局部内部元素**，严禁把整套卡片改成暗黑/霓虹等脱离骨架的画风。
5. **用户配置与 Skill 解耦**：头像、ID、评论区引导语、引导关注、AIGC 生图方式通过 `init` 保存在 Skill 目录之外，升级 Skill 不覆盖用户配置。
6. **优雅降级**：未配置头像或 ID（或头像文件缺失）时，顶部 `.identity-bar` 与尾卡 `.follow-card` 必须优雅降级——无破图、无空白占位框、不报错。

## Prerequisites

| Requirement | Detail |
|---|---|
| Runtime | Node.js ≥ 18（使用零依赖 Chrome CDP 兜底时需 Node ≥ 22） |
| Browser | 自动按顺序尝试：`puppeteer` → `playwright` → 本机 Google Chrome / Chromium（CDP） |
| Scripts | [`scripts/config.js`](scripts/config.js)、[`scripts/icons.js`](scripts/icons.js)、[`scripts/validate-html.js`](scripts/validate-html.js)、[`scripts/validate-publish.js`](scripts/validate-publish.js)、[`scripts/render-cards.js`](scripts/render-cards.js) |
| Optional Skill | 推荐配合 `/humanizer-zh` 使用，用于 `publish.md` 去 AI 味润色（未安装时自动按内置清单执行，不中断流程） |

## 与其它 skill / 工具的边界

- **触发**：用户拿一篇文章/URL/主题要做图文笔记，或调用 `init` 初始化账号配置。
- **不触发**：只想生一张纯插画、只想把 markdown 转普通网页、只发纯文字帖。
- **不替用户发帖**：只产出 PNG 图片、校验清单与发布文案包 `publish.md`，发布由用户手动操作。
- **AIGC 路由可配置**：通过 `init` 选择 `native`（模型/Agent 自带生图）、`external`（外部 API/CLI）或 `none`（仅 CSS/SVG/真实素材）。

## 工作流

```mermaid
flowchart TD
  I[0. init 配置（首次或按需）] -.-> A
  A[1. 获取内容 source.md] --> B[2. 自然分段 segments.md]
  B --> C[3. 内容分析 analysis.md]
  C --> D[4. 分镜设计 outline.md + 闸门 A]
  D --> G{{用户确认 outline 与图点}}
  G -->|修改| D
  G -->|确认| E[5. 生成 HTML + 静态校验]
  E --> F[6. 截图导出 + 终检 + publish.md]
```

| 步骤 | 产物 | 说明与参考 |
|---|---|---|
| **0. init**（首次/按需） | 用户目录 `config.json`（及可选 `workspace` 目录） | 配置头像、ID、评论引导开关/文案、引导关注开关/文案、AIGC 模式、可选默认 `workspace` 与 Git 仓库/`.gitignore` 托管 → [`references/init-config.md`](references/init-config.md) |
| **1. 获取内容** | `source.md` | URL / 本地 MD / 主题提纲整理 → [`references/source-acquisition.md`](references/source-acquisition.md) |
| **2. 自然分段** | `segments.md` | 二段式语义切分（S1..SN） → [`references/segmentation.md`](references/segmentation.md) |
| **3. 内容分析** | `analysis.md` | 提炼要点、匹配主题色 token、评估互动点 → [`references/analysis-framework.md`](references/analysis-framework.md) |
| **4. 分镜设计 + 闸门 A** | `outline.md` | 规划卡片结构、局部 AIGC 槽位、尾卡与互动问句，**用户确认后才进 Step 5** → [`references/card-design.md`](references/card-design.md)、[`references/visual-visualization.md`](references/visual-visualization.md) |
| **5. 生成 HTML + 校验** | `html/cards.html` + `html/assets/` | 基于固定骨架 `templates/base-tokens.css` 与 `config.js snippet` 嵌入头像/ID/尾卡，运行 `scripts/validate-html.js` → [`references/design-system.md`](references/design-system.md)、[`references/html-template.md`](references/html-template.md)、[`references/visual-assets.md`](references/visual-assets.md) |
| **6. 截图 + 终检 + 文案包** | `png/*.png` + `png/checklist.json` + `publish.md` | 运行 `scripts/render-cards.js` 截图与 DOM 溢出/破图检测；输出纯文本可直贴 `publish.md`（若已安装 `/humanizer-zh` 先做一轮去 AI 味润色），并运行 `scripts/validate-publish.js` 校验 → [`references/render-puppeteer.md`](references/render-puppeteer.md)、[`references/checklist.md`](references/checklist.md) |

### 产出目录结构

```text
<work-dir>/
├── source.md            # Step 1：原文或主题整理
├── segments.md          # Step 2：自然分段（S1..SN）
├── analysis.md          # Step 3：内容分析与主题色 token 选择
├── outline.md           # Step 4：分镜与闸门 A 确认表
├── html/
│   ├── cards.html       # Step 5：基于固定视觉骨架生成的卡片 HTML
│   └── assets/          # 局部 AIGC 小插画 / 真实截图 / SVG logo / 头像副本（或 base64 内联）
├── png/
│   ├── 01-cover.png     # Step 6：最终交付 PNG（默认 2x 清晰度）
│   ├── ...
│   └── checklist.json   # 自动生成的尺寸、溢出与资源检测报告
└── publish.md           # Step 6：发布文案包（标题候选 / 正文 / Tag / 评论区引导语）
```

## 平台尺寸变体

| 参数 | 平台 | 逻辑尺寸 | 默认 2x 输出像素 | 底部安全区 `--pad-bottom` |
|---|---|---|---|---|
| `--platform xhs`（默认） | 小红书 | 1080×1440 (3:4) | 2160×2880 | `104px` |
| `--platform douyin` | 抖音 / 视频号 | 1080×1920 (9:16) | 2160×3840 | `132px` |
| `--platform wechat` | 微信图文 | 1080×1440 (3:4) | 2160×2880 | `104px` |
| `--platform circle` | 朋友圈 | 1080×1080 (1:1) | 2160×2160 | `96px` |
| `--size WxH` | 自定义 | 用户指定 | `2W×2H` | `round(0.075×H)px` |

## 头像、ID 与尾卡规则

开始 Step 5 前先执行：

```bash
node scripts/config.js snippet --inline-avatar --series "<本期短标签>"
```

- **每张卡片顶部**：若 `headerHtml` 非空，在每张 `.card` 顶部插入 `.identity-bar`；为空则**完全省略**，正文自然上移，不留空占位。
- **尾卡引导关注**：若 `followCta.enabled === true` 且 `followCardHtml` 非空，在结尾卡插入 `.follow-card`（头像 + ID + 文案 + `+ 关注` 按钮，缺头像时自动降级为无头像版）；为 `false` 则不插入。
- **评论区引导语**：受 `commentCta.enabled` 控制。为 `true` 时，**`publish.md` 必含完整候选**（若 `commentCta.text` 为空由 Agent 按本期主题拟 2–3 条开放式问题，否则优先采用配置文案），**尾卡默认同步展示 1 条精简引导**（使用轻量 `.comment-cta` 样式，避免多层实底色块堆叠）；为 `false` 时，尾卡与 `publish.md` 均不展示。

## 关键约束（执行清单）

1. **严禁 AI 整卡生图**：AI 生图只用于 `.aigc-slot` 局部无文字元素（简笔画/漫画/小插画/装饰贴纸）。
2. **统一视觉骨架**：沿用 `templates/base-tokens.css` 的暖纸底色、点阵背景、圆角、边距、字体层级与组件样式，主要调整主题色 token 与局部 AIGC 元素。
3. **正文可读线**：小红书正文字号 **≥ 32px**（抖音 ≥ 36–40px），底部页码/署名 **≤ 28px**；**禁止 `text-align: justify`**（改 `text-align: left`），标题加 `text-wrap: balance`。
4. **用户确认闸门**：`outline.md`（含闸门 A 示意图点表）须经用户确认后再进入 Step 5。
5. **溢出与净空硬门禁**：禁止 `overflow: scroll`；内容与底部页码栏净空须 **≥ 24px**。`scripts/render-cards.js` 检测到任何静态 error 或 DOM 问题（溢出、破图、`footerGapPx < 24`、整卡图片警告）时**默认返回非零退出码**（`--allow-issues` 仅限调试）。
6. **图文平衡黄金预算（v0.5.1）**：图负责「一眼看懂结构与重点」，字负责「讲透为什么和怎么做」。
   - **封面**可见文字 **35–60 字**（`validate-html.js` > 70 告警）。
   - **内容卡**正文 **95–135 字**（不含代码/终端、`.identity-bar`、`.card-footer`、`.follow-card`/`.comment-cta`、SVG 内极短节点标签；> 165 过密告警；不含 `.code-frame` / `.terminal-frame` 且 < 45 字给「信息偏少、建议补足原因/做法」软提示）；单段 ≤ **2–3 行**；冗长背景移入 `publish.md`。
   - **SVG 图标节制**：每张内容卡 **1 个主视觉锚点**（`<svg>` 图解 / 代码对比 / 温度计 / 反应链 / 九宫格 / VS 对比）+ **最多 1–3 个辅助语义图标**；禁止给每个胶囊标签、小标题、底部结论栏机械塞图标；非矩阵卡（未含 `.icon-grid` / `.food-grid` 等矩阵容器）单卡 `<svg>` **> 5** 告警；锯齿印章 / 贴纸胶带整组卡片 **最多 1–2 处**。
   - 禁止连续 2 张同版式纯列表卡；**禁止把 Emoji 或裸字符 `✓ / ✕ / 🔄` 当卡片主图标**，统一用 `node scripts/icons.js` 取开源双色 SVG 图标。
7. **卡数范围与局部 AIGC 节奏**：按内容长度选 **3–10 张**（推荐 5–8 张；超长文建议拆篇），详见 [`references/card-design.md`](references/card-design.md)。开启 AIGC 时建议整组卡片放 **1–3 处**无字局部 `.aigc-slot`（如封面 + 1 张关键内页/尾卡），也可零 AIGC 纯靠 HTML + SVG 图解 + 开源双色图标出图。
8. **本地图片与配置隔离**：头像托管在 `<config-dir>/assets/avatar.*`，优先 `--inline-avatar` base64 内联；当期素材放 `<work-dir>/html/assets/` 用相对路径引用。多账号/隔离试产时所有命令**显式传 `--config <path>`**。
9. **标点与发布文案包 `publish.md`（v0.5.2）**：
   - 中文标题/小标题统一用**全角标点**（`？` / `！` / `：`）。
   - 每期产出**纯文本可直贴**的 `publish.md`：3 个标题候选、正文摘要、**5–6 个**话题 Tag（纯 `#词` 空格分隔，禁反引号），以及（若 `commentCta.enabled`）评论区引导候选。正文与 Tag 区严禁 `**` / `__` / 反引号 / `- ` / `* ` / `[x](y)` 等 Markdown 残留，中文引号用 `“”` 或 `（）`（不用 `「」`）。
   - **去 AI 味与专业性红线**：`publish.md` 初稿完成后，**调用 `/humanizer-zh`（若本机已安装）**对标题候选与正文做一轮去 AI 味润色（未安装时按内置清单执行且不中断流程）。润色**必须保留事实、术语、边界条件、调用关系与确定程度**；**严禁为了口语化、玩梗或“去 AI 味”而过度比喻导致概念偏离原意**。
   - **剔除无增量信息**：凡是对读者理解核心问题、做出判断或采取行动没有增量的信息一律删掉（不只限于年份——包括无关的发布时间/开源月份/版本号、正文中强行绑定的具体演示工具/样例剧透、空洞修饰语和重复卡片内容的废话）；年份/数字/具体工具仅在直接决定结论或选型时保留。
   - **Tag 选词配方（5–6 个，校验范围 4–7 个）**：**2 个中文大流量泛词**（如 `#面经`、`#大模型`）+ **2 个主题核心词**（如 `#AIAgent`、`#MCP`）+ **1–2 个场景/属性词**（如 `#大模型面试`、`#技术干货`）；默认少用纯长英文无空格词（如 `#FunctionCalling`、`#AgentSkills`），除非确实是小红书高频搜索词。
   - 输出后必须运行 `node scripts/validate-publish.js <work-dir>/publish.md` 校验（0 error，告警交由 `/humanizer-zh` 或手工修订）。

## 快速开始

```bash
# 0. 首次初始化用户配置（配置存在 Skill 目录外，升级不覆盖；可选设置默认 workspace 并自动 git init + .gitignore）
node scripts/config.js init
# 或非交互式：
# node scripts/config.js init --non-interactive --id "前端小墨" --avatar "/path/to/avatar.png" --comment-cta on --follow-cta on --aigc-mode native --theme ocean --workspace "~/notes/xhs-cards" --git-init on

# 1. 创建当期工作目录（macOS / Linux）
mkdir -p my-article-pic/html/assets my-article-pic/png
# （Windows PowerShell：New-Item -ItemType Directory -Force my-article-pic/html/assets, my-article-pic/png）

# 2. 抓取 / 粘贴内容到 my-article-pic/source.md，完成 Step 2-4 并确认 outline.md

# 3. 获取头像栏与尾卡 HTML 片段（未配置会自动返回空串，优雅降级）
node scripts/config.js snippet --inline-avatar --series "前端实战 · SSE"

# 3.5 按需搜索并提取开源双色 SVG 图标（内置 1,526 枚 Phosphor duotone，支持中文别名）
node scripts/icons.js search 服务器
node scripts/icons.js get hard-drives --size 56 --inline

# 4. 基于 templates/base-tokens.css 生成 my-article-pic/html/cards.html

# 5. 静态校验（零浏览器；隔离试产请显式传 --config <path>）
node scripts/validate-html.js my-article-pic/html/cards.html --config "<config-path>"

# 6. 渲染 PNG + DOM 溢出/净空/破图检测（默认发现问题即非零退出；--allow-issues 仅调试用）
node scripts/render-cards.js my-article-pic/html/cards.html --out my-article-pic/png --platform xhs --config "<config-path>"

# 7. 校验 publish.md 纯文本直贴规范（若已安装 /humanizer-zh，先做一轮去 AI 味润色）
node scripts/validate-publish.js my-article-pic/publish.md
```

## References

| 文件 | 何时读 |
|---|---|
| [`references/init-config.md`](references/init-config.md) | Step 0：`init` 交互流程、配置 schema、AIGC 模式与安全规则 |
| [`references/design-system.md`](references/design-system.md) | 必读：统一视觉骨架、主题色 token、字体层级、头像栏与尾卡规范 |
| [`references/source-acquisition.md`](references/source-acquisition.md) | Step 1：URL / MD / 主题 → `source.md` |
| [`references/segmentation.md`](references/segmentation.md) | Step 2：二段式自然分段 |
| [`references/analysis-framework.md`](references/analysis-framework.md) | Step 3：内容分析与主题色匹配 |
| [`references/card-design.md`](references/card-design.md) | Step 4：分镜设计、闸门 A 与 `publish.md` 规划 |
| [`references/visual-visualization.md`](references/visual-visualization.md) | Step 4：局部组件视觉化（代码、终端、对话、流程等） |
| [`references/html-template.md`](references/html-template.md) | Step 5：HTML/CSS 编写细节与防溢出策略 |
| [`references/visual-assets.md`](references/visual-assets.md) | Step 5：真实素材与局部 AIGC 小插画策略 |
| [`references/render-puppeteer.md`](references/render-puppeteer.md) | Step 6：渲染脚本参数与多引擎说明 |
| [`references/checklist.md`](references/checklist.md) | Step 6：交付终检清单与 `checklist.json` schema |
| [`references/troubleshooting.md`](references/troubleshooting.md) | 出图、字体、头像、溢出异常处理 |

## Scripts & Templates

| 文件 | 用途 |
|---|---|
| [`scripts/config.js`](scripts/config.js) | 解耦用户配置管理（`init` / `show` / `path` / `validate` / `snippet` / `reset`） |
| [`scripts/icons.js`](scripts/icons.js) | 零依赖开源双色图标 CLI（内置 Phosphor Icons `duotone` 1,526 枚 + 可选 Iconify 按需拉取） |
| [`scripts/validate-html.js`](scripts/validate-html.js) | 零浏览器静态 HTML 校验器（红线/占位符/资源/身份栏/黄金字数上下限/图标过密告警/视觉锚点/Emoji 图标告警） |
| [`scripts/validate-publish.js`](scripts/validate-publish.js) | 零依赖 `publish.md` 纯文本直贴校验器（Markdown 残留 error、`「」`/AI 模板口癖/Tag 数量与中文占比 warning） |
| [`scripts/render-cards.js`](scripts/render-cards.js) | 批量截图与 DOM 测量脚本（Puppeteer / Playwright / 零依赖 CDP） |
| [`templates/base-tokens.css`](templates/base-tokens.css) | 固定视觉骨架与 6 套预设主题色 token CSS |
| [`templates/shoot.js.tmpl`](templates/shoot.js.tmpl) | 可单独拷走的 Puppeteer 截图脚本（已修复路径、CLI 与溢出检测） |
| [`templates/shoot-github.js.tmpl`](templates/shoot-github.js.tmpl) | 截取 GitHub Issue / PR 头部区域作为真实素材 |

## 版本记录

- **0.5.2** — `publish.md` 纯文本直贴规范与去 AI 味润色闭环：新增零依赖校验脚本 `scripts/validate-publish.js`（支持 `--help` / `--json` / `--strict`），拦截正文与 Tag 区 Markdown 残留（`**`/`__`/反引号/`- `/`* `/链接），告警直角引号 `「」`、典型 AI 模板口癖（`根本不是…而是`/`不仅是…更是`/`彻底通透`/`让我们深入`/`面试加分`/`记住边界`/连续 `管…管…`/重复破折号 `——`）以及 Tag 数量、空格分隔、纯长英文无空格词（≥ 10 字母）与中文占比；接入可选 `/humanizer-zh` 润色并写死专业性红线（保留事实/术语/边界/调用关系，禁过度比喻偏离原意）；新增「剔除无增量信息」原则（不只限于年份）、克制的「活人感」规范与小红书 Tag 选词配方（5–6 个）。
- **0.5.1** — 黄金图文平衡：把“图太多、字太少”回调到“图负责一眼看懂结构与重点、字负责讲透为什么和怎么做”。调整字数预算（封面 **35–60 字**，> 70 告警；内容卡正文 **95–135 字**，> 165 过密告警；不含 `.code-frame`/`.terminal-frame` 且 < 45 字给“信息偏少、建议补足原因/做法”软提示）；新增 SVG 图标节制规范（每卡 1 个主视觉锚点 + 最多 1–3 个辅助语义图标，禁给胶囊/标题/底部条机械塞图标，锯齿印章/贴纸胶带整组最多 1–2 处）；`scripts/validate-html.js` 新增非矩阵卡 `<svg>` > 5 图标过密 warning（豁免 `.icon-grid`/`.food-grid` 等矩阵容器）。
- **0.5.0** — 降文字、增代码绘制 SVG 真图解与开源图标库：新增零依赖 `scripts/icons.js`（内置全量 Phosphor Icons v2.1.1 `duotone` **1,526 枚** MIT 双色图标，支持中英文别名搜索、主题色自动换肤及可选 Iconify API `fetch` 按需缓存 200,000+ 图标，附 `THIRD_PARTY_NOTICES.md`）；`templates/base-tokens.css` 新增 `.diagram-frame`、`.svg-icon`、`.svg-icon-badge`、`.vs-grid`/`.vs-bad`/`.vs-good`、`.stamp-badge`、`.tape-strip`、`.marker-highlight`、`.decision-tree`、`.gauge-bar`/`.stat-meter`、`.takeaway-line`、`.symptom-matrix`；全面升级 `visual-visualization.md` 提供 4 类纯代码 SVG 真图解蓝本并禁用 Emoji / 裸字符 `✓/✕` 当主图标；落地「少字多图」硬预算（封面 ≤ 35–45 字、内容卡 ≤ 80–100 字、每卡至少 1 个视觉锚点），并在 `validate-html.js` 新增非阻断字数/纯文字卡/Emoji 主图标告警。
- **0.4.2** — `init` 新增可选 `workspace` 默认工作区目录与可选 `git init` + 受管 `.gitignore`（默认忽略 `png/`、`audit/`、`tmp/`、位图/媒体等可重新生成或二进制资源，保留 HTML/CSS/JS/MD/JSON/SVG，拒绝覆写 Skill 仓库自身 `.gitignore`）；`validate-html.js` 补齐 `commentCta.enabled` 尾卡 `.comment-cta` 必检、`.identity-bar` 与 `.follow-card` 精确 ID 匹配；`render-cards.js` 净空指标改为同源取整消除 1px 舍入误差；示例统一使用 `.aigc-slot.is-blend` 并优化 AIGC prompt 模板短语。
- **0.4.1** — 基于首轮《前端如何使用 SSE》试产验收定向修复：`render-cards.js` 检测到静态 error 或任何 `domIssues` 默认返回非零退出码（新增 `--allow-issues` 调试开关）；净空阈值对齐 `footerGapPx < 24` 并在 `checklist.json` 输出 `footerGapPx`/`contentBottom`/`footerTop`；`validate-html.js` 补齐外链 CSS 存在性、`.identity-bar` 实值/占位词、`.follow-card` 数量与尾卡位置、`<style>` 块正文字号 `< 32px` 与标题半角标点提醒；`base-tokens.css` 新增 `.aigc-slot img { mix-blend-mode: multiply; }` 与轻量 `.comment-cta`；统一 `commentCta` 尾卡+`publish.md` 规则；对齐 `.identity-bar` 高度（`104px`）、隔离 `--config` 示例、`native` 生图落盘与无原生能力降级规范。
- **0.4.0** — 新增解耦式 `init` 配置（头像/ID/评论区引导/引导关注/AIGC 模式）、每卡顶部头像+ID 栏与尾卡关注卡片及优雅降级；强化「100% HTML+截图、严禁 AI 整卡生图」红线；建立统一视觉骨架（`design-system.md` + `base-tokens.css`）+ 主题色 token 机制；新增零依赖校验/渲染脚本与单元测试；修复所有死链、冲突规则、跨平台路径与脚本 bug；补齐 `publish.md` 发布文案包规范；新增 `AGENTS.md` 护栏。
- **0.3.0** — 移除固定整卡内容模板，支持按分镜灵活布局与领域化视觉组件。
- **0.2.0** — 新增自然分段、闸门 A、`text-image-mix` 布局、多平台尺寸。
- **0.1.0** — 初版工作流与基础截图脚本。
