---
name: article-to-pic
description: Generate vertical image cards for 小红书/抖音/微信图文/朋友圈 from long articles (公众号/掘金/CSDN/blogs/markdown). Uses HTML rendering + Puppeteer screenshots instead of AI image generation to avoid Chinese text distortion. Use when user says "文章转图片", "长文做图文笔记", "公众号文章发小红书", "博客转图文卡", "文章做成抖音卡", or wants to turn any article into social media image cards.
metadata:
  version: 0.3.0
  openclaw:
    homepage: local://article-to-pic
---

# article-to-pic

把任意长文转成小红书/抖音/微信图文笔记的通用Agent skill

**核心思路**：不用 AI 文生图（中文会变形），改用 **HTML 渲染 + Puppeteer 截图**。文字 100% HTML/CSS 渲染保证清晰，插图位用真实素材（SVG logo/截图/表情包）。先做自然分段、再为关键段配置示意图（生成前用户逐行确认），最终输出多个平台尺寸 PNG。

**关键区别**：本 skill 不提供固定 HTML 模板。每篇文章的 HTML 由 AI 根据 `outline.md` 自由生成，确保每次输出都独特、贴合内容。

## Prerequisites

| Requirement | Detail |
|---|---|
| Runtime | Node.js (`node`, `npx`) |
| Browser | Puppeteer 默认自带 Chromium，无需系统装 Chrome；若用系统 Chrome 在 `shoot.js` 里覆盖 `executablePath` 即可 |
| Tools | `templates/shoot.js.tmpl`（Puppeteer 截图脚本） |

## 与其它 skill / 工具的边界

- **触发**：用户拿一篇文章/URL 要做"图文笔记"或"图文卡"系列。
- **不触发**：
  - 用户只想生一张 AI 插图 → 用任意 image-gen 工具（命令行/Web UI 都行）
  - 用户只想把 markdown 转 HTML 发布 → 用任意 md→html 工具
  - 用户要发微博/推特纯文字帖 → 走对应平台工具
- **不替用户发帖**：本 skill 只产出 PNG 文件，是否上传小红书/抖音/微信由用户手动操作。
- **自包含**：本 skill 不依赖任何其它 skill。

## 工作流（4 步）

```mermaid
flowchart TD
  A[1. 抓取 source.md] --> B[2. 分段 + 分析 segments.md]
  B --> C[3. 设计分镜 outline.md]
  C --> G{{用户确认 outline}}
  G -->|确认| D[4. AI 生成 HTML cards.html]
  G -->|修改| C
  D --> E[5. 截图 png/*.png]
```

```
1.  抓取    URL/MD → source.md                (references/source-acquisition.md)
2.  分段    source.md → segments.md           (references/segmentation.md)
3.  分镜    segments.md → outline.md          (references/card-design.md)
    └─ [用户确认] outline.md 内容确认后才进 Step 4
4.  生成    outline.md → html/cards.html      (AI 根据 outline.md 自由生成 HTML/CSS)
    └─ 关键：每篇文章的 HTML 都是独特的，不套模板
5.  截图    cards.html → png/*.png            (templates/shoot.js.tmpl + references/render-puppeteer.md)
```

每一步可独立调用，也可一键跑通。每次跑建议创建一个工作目录：

```
<work-dir>/
├── source.md           # 第 1 步产物
├── segments.md         # 第 2 步产物
├── outline.md          # 第 3 步产物（用户确认后才能进 Step 4）
├── html/cards.html     # 第 4 步产物（AI 自由生成，不套模板）
├── html/assets/        # 第 4 步下载的素材（logo/截图/表情）
└── png/01-NN-*.png     # 第 5 步最终交付
```

## 平台尺寸变体

| 参数 | 平台 | viewport / clip 尺寸 | 备注 |
|---|---|---|---|
| `--platform xhs` (默认) | 小红书 | 1080×1440 (3:4) | 主流竖图卡 |
| `--platform douyin` | 抖音/视频号 | 1080×1920 (9:16) | 卡数可 +1，单卡字数 −10% |
| `--platform wechat` | 微信图文 | 1080×1440 (3:4) | 与小红书同尺寸 |
| `--platform circle` | 朋友圈 | 1080×1080 (1:1) | 正方形 |
| `--size WxH` | 自定义 | 用户指定 | 覆盖 --platform |

## 关键约束（避坑硬约束）

1. **正文文字交给 HTML 渲染，不要让 AI 在图里写中文**。AI 生图模型对中文的渲染几乎都会变成"彝文/英文/乱码"（token-level 缺陷），目测无法发现，发出去就翻车。
2. **封面图可以 AI 生，但 prompt 必须声明 `no text, no letters, no words`**——字留给 HTML 叠，否则同上。
3. **卡片高度由平台决定**（xhs 1440/douyin 1920/circle 1080）。内容溢出 → 收紧字号/margin/padding；不要换卡片尺寸，平台算法对尺寸敏感。
4. **底部 120px 留给页码/署名**（douyin 改 140px），绝对定位 `position:absolute; bottom:36px`，tag 字号 ≤28px，page-num 字号 ≤28px。
5. **字体只用 Google Fonts 上可商用 + 浏览器能解析的中文**：思源黑体（Noto Sans SC）、思源宋体（Noto Serif SC）是首选。本地字体除非确定机器有装（Windows 自带楷体/微软雅黑作 fallback），否则会缺字。
6. **视觉素材优先真实图片 > AI 生成**：
   - 公司 logo → Wikimedia Commons 搜公共领域 SVG（避免版权风险）
   - 表情包 → 已知 CDN URL（用户给的优先）
   - GitHub issue 截图 → Puppeteer 直接截网页
   - 实在不行 → 用任意 image generate 命令生纯插画（prompt 必带 `--no-text`）
7. **根据文章长度选择合适的卡数（3-10 张）**。详见 `references/card-design.md` 的卡数策略表格。
8. **用户必须确认 outline.md 后才能进 Step 4**——跳过确认是返工主因。
9. **单段原文太长装不下时优先拆段到下一卡**，不要缩字号到 32 以下（小红书最低可读线）。拆段失败再考虑用 `text-image-mix` 半屏分图减负。
10. **原文保留率校准**：根据文章长度选择合适的卡数，不靠缩字号塞进去。详见 `references/card-design.md` 的卡数策略表格。
11. **AI 生图禁止带中文 label**：带中文标签的流程图、对比图、清单必须用 CSS/SVG 自绘。emoji 也不要走 AI（AI 一般会把 emoji 渲歪），emoji 优先 HTML/CSS。

## Step 4 详细指导：如何生成 HTML

这是本 skill 的核心步骤。**不要复制模板**，而是根据 `outline.md` 自由生成 HTML/CSS。

### HTML 结构要求

```html
<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<style>
/* 根据 outline.md 的"视觉锚"定义颜色变量 */
:root {
  --card-w: 1080px;    /* 平台决定 */
  --card-h: 1440px;    /* 平台决定：xhs=1440, douyin=1920, circle=1080 */
  --pad-bottom: 120px; /* 平台决定：xhs=120, douyin=140, circle=100 */
  /* 根据 outline.md 的"色调"定义颜色 */
  /* 例如：--cream: #F5F0E8; --coral: #E8655A; 等 */
}

/* 字体 */
@import url('https://fonts.googleapis.com/css2?family=Noto+Sans+SC:wght@400;500;700;900&display=swap');

/* 每张卡片都是一个 .card 元素 */
.card {
  width: var(--card-w);
  height: var(--card-h);
  position: relative;
  overflow: hidden;
  /* 根据 outline.md 的"风格"设计背景 */
}

/* 底部页码/署名 - 固定位置 */
.tag { position: absolute; bottom: 36px; right: 50px; font-size: 28px; color: #AAA; }
.page-num { position: absolute; bottom: 36px; left: 50px; font-size: 28px; color: #AAA; }

/* 根据 outline.md 每张卡片的"内容"和"视觉重心"自由设计布局 */
/* 不要套用固定样式，让每篇文章都有独特风格 */
</style>
</head>
<body>

<!-- 每张卡片 -->
<div class="card" id="c1" data-name="01-cover">
  <!-- 根据 outline.md 的卡片 1 设计内容 -->
  <div class="tag">your-tag</div>
  <div class="page-num">01/06</div>
</div>

<!-- 更多卡片... -->

</body>
</html>
```

### 每张卡片的内容来源

从 `outline.md` 的"卡片清单"读取：
- **卡片类型**（sparse/balanced/dense/comparison/list/content-flow）→ 决定布局风格
- **内容** → 从 `segments.md` 提取原文，重新排版
- **视觉重心** → 决定这张卡的视觉亮点
- **必出素材** → 下载或生成
- **备注** → 特殊要求

### 设计自由度

- **颜色**：根据 outline.md 的"色调"定义，但可以自由调整明暗、对比度
- **布局**：根据卡片类型（sparse/balanced/dense/comparison/list/content-flow）自由设计
- **装饰**：根据 outline.md 的"装饰"建议，但可以自由发挥
- **字体大小**：根据内容密度自由调整，但不要小于 32px（可读线）

### 溢出检查

生成 HTML 后，用浏览器打开，检查每张卡片：
- 内容是否溢出卡片高度（1440px/1920px/1080px）
- 底部署名/页码是否被覆盖
- 如果溢出，收紧字号/margin/padding，或拆段到下一卡

## 快速开始

```bash
# 1. 准备目录
mkdir my-article-pic && cd my-article-pic
mkdir html png && cd html && mkdir assets

# 2. 抓文章（手动或 webfetch）
curl.exe -s "https://example.com/post/123" -o ../source.md

# 3. AI 分段 + 分析 + 分镜（main Claude 调本 skill 自动跑）
# 用户确认 outline.md 后继续

# 4. AI 根据 outline.md 自由生成 HTML（不套模板）
# 生成 html/cards.html

# 5. 浏览器预览，确认无溢出

# 6. 截图
node shoot.js cards.html --out ../png --platform xhs

# 7. 上传 ../png/ 里的图到小红书/抖音
```

## 输出交付标准

每张 PNG 必须满足：

- 尺寸：由 `--platform` 决定（默认 1080×1440，deviceScaleFactor 2 输出双倍像素，更清晰）
- 格式：PNG，sRGB
- 文件大小：单图 200KB-700KB
- 中文清晰无变形
- 元素不溢出卡片高度
- 底部署名/页码可见不被覆盖
- 原文段落可在 `segments.md` 回溯段号

## References

按需加载：

| 文件 | 何时读 |
|---|---|
| [`references/source-acquisition.md`](references/source-acquisition.md) | 第 1 步：URL → Markdown |
| [`references/segmentation.md`](references/segmentation.md) | 第 2 步：自然分段 |
| [`references/analysis-framework.md`](references/analysis-framework.md) | 第 2 步：内容分析框架 |
| [`references/card-design.md`](references/card-design.md) | 第 3 步：分镜设计规则 |
| [`references/visual-visualization.md`](references/visual-visualization.md) | 第 3 步：视觉化指导（如何用代码"画出"现实世界） |
| [`references/html-template.md`](references/html-template.md) | 第 4 步：HTML/CSS 设计指导 |
| [`references/visual-assets.md`](references/visual-assets.md) | 通用素材获取策略 |
| [`references/render-puppeteer.md`](references/render-puppeteer.md) | 第 5 步：Puppeteer 脚本参数 |
| [`references/checklist.md`](references/checklist.md) | 第 5 步：终检清单 |
| [`references/troubleshooting.md`](references/troubleshooting.md) | 出图异常处理 |

## Templates

只保留工具脚本（不包含内容模板）：

| 文件 | 用途 |
|---|---|
| [`templates/shoot.js.tmpl`](templates/shoot.js.tmpl) | Puppeteer 批量截图脚本（支持 `--platform`/`--size`，自动抓卡数）|
| [`templates/shoot-github.js.tmpl`](templates/shoot-github.js.tmpl) | 截取 GitHub issue/PR 头部区域（用作素材，支持中文 fallback）|

## 版本记录

- 0.3.0 — 重大重构。移除固定 HTML 模板（cards.html.tmpl），改用 AI 根据 outline.md 自由生成 HTML/CSS，确保每次输出都独特。简化工作流为 4 步。移除溢出检查脚本（overflow-check.js.tmpl）、闸门模板（schematic-gate.md.tmpl）、终检模板（checklist.md.tmpl）等固定模板，改为 AI 自由生成。
- 0.2.0 — 新增自然分段（Step 1.5）、示意图点闸门 A、text-image-mix 布局、多平台尺寸。
- 0.1.0 — 初版。工作流 5 步、6 张卡片默认方案、HTML 模板、Puppeteer 脚本。
