# Step 6 — 交付终检清单（v0.5.2）

输出交付前，逐项核对以下内容：

## 一、制卡红线与统一画风

- [ ] 所有卡片本体均为 HTML/CSS + 无头浏览器截图生成，**无** AI 整卡生图
- [ ] 局部 AIGC 元素（如有）仅位于 `.aigc-slot`（建议整组 1–3 处，或零 AIGC 纯代码 SVG 图解），无文字/无乱码/未铺满整卡，纯白底已用 `mix-blend-mode: multiply` 自然融入暖纸
- [ ] 主图标均来自 `scripts/icons.js`（或合法本地 SVG），**无** Emoji / 裸字符 `✓ / ✕ / 🔄` 冒充卡片主图标
- [ ] 符合「图文平衡」黄金预算：封面 35–60 字（> 70 告警）、内容卡正文 95–135 字（> 165 过密告警；无代码/终端且 < 45 字软提示补足原因/做法），每张内容卡 1 个主视觉锚点 + 最多 1–3 个辅助语义图标
- [ ] 图标与装饰节制：非矩阵卡（未标 `.icon-grid` / `.food-grid` 等）单卡 `<svg>` ≤ 5 个；锯齿印章 / 贴纸胶带整组卡片最多 1–2 处；未给胶囊/标题/底部条机械塞图标（`validate-html.js` 0 告警）
- [ ] 沿用 [`templates/base-tokens.css`](../templates/base-tokens.css) 暖纸点阵骨架，未跳脱成暗黑/霓虹等异构画风
- [ ] 差异仅体现在主题色 token 与局部 AIGC 元素

## 二、用户配置与优雅降级

- [ ] 配置文件存储在 Skill 仓库之外（`node scripts/config.js path`）
- [ ] 已配置头像/ID 时：每张卡片顶部均正确展示 `.identity-bar`，且文本包含真实配置 ID（无「占位 / TODO / 示例账号」等词）
- [ ] 未配置或头像缺失时：无破图、无空圆框占位、无报错
- [ ] `followCta.enabled === true` 时：`.follow-card` 仅在最后一张尾卡出现 1 次；为 `false` 时未误插入

## 三、排版与渲染质量

- [ ] `node scripts/validate-html.js <work-dir>/html/cards.html --config "<config-path>"` 通过（含外链 CSS 存在性、字号、ID 实值、尾卡位置，以及非阻断字数预算/视觉锚点/Emoji 主图标提示）
- [ ] `scripts/render-cards.js` 默认退出码为 `0`（未加 `--allow-issues`），`checklist.json` 中 `domIssues` 为空（无 `overflow-y` / `overflow-x` / `footer-overlap` / `footer-gap-tight` / `broken-image` / `full-card-image`）
- [ ] 每张卡 `footerGapPx ≥ 24`（见 `checklist.json`）
- [ ] 实际 PNG 像素尺寸符合目标平台（小红书 2x 默认 `2160×2880`）
- [ ] 抽检或全检 PNG：中文清晰无方框、标题统一全角标点、无孤字尴尬换行、无 `justify` 空白断层、尾卡未超过 3 个重色块堆叠、底部页码清晰可见

## 四、内容与发布文案包

- [ ] 每卡核心内容可在 `segments.md` 回溯段号（封面/尾卡除外）
- [ ] `outline.md`（含闸门 A 表）已经用户确认
- [ ] 已生成纯文本可直贴的 `<work-dir>/publish.md`：
  - [ ] 3 个标题候选（≤ 20 字）
  - [ ] 已调用 `/humanizer-zh`（若本机已安装）对标题候选与正文做去 AI 味润色；若未安装已按内置清单复查；**保留事实、术语、边界条件、调用关系与确定程度，未过度比喻偏离原意**
  - [ ] 已执行「剔除无增量信息」原则（删去无关发布时间/月份/版本号、演示工具剧透、空洞修饰与重复卡片废话，不只限于年份）
  - [ ] 保持克制的「活人感」（2–3 个情绪/反差节点自然口语或少量表情，无堆砌 emoji、无编造经历、无教材腔或AI口癖）
  - [ ] 正文与 Tag 区**无** Markdown 残留（`**`/`__`/反引号/`- `/`* `/链接），引号用 `“”` 或 `（）`（无 `「」`）
  - [ ] **5–6 个**精准话题 Tag（纯 `#词` 空格分隔，无反引号）：2 个中文大流量泛词 + 2 个主题核心词 + 1–2 个场景/属性词，少用纯长英文无空格词
  - [ ] `node scripts/validate-publish.js <work-dir>/publish.md` 通过（0 error，告警已处理或确认）
  - [ ] 评论区引导语（`commentCta.enabled === true` 时 `publish.md` 必含完整候选，尾卡同步展示 1 条轻量 `.comment-cta`；`false` 时两者均不展示）

## `checklist.json` Schema（v2）

由 `scripts/render-cards.js` 与 `templates/shoot.js.tmpl` 自动输出到 `<work-dir>/png/checklist.json`：

```json
{
  "schemaVersion": 2,
  "engine": "cdp",
  "platform": "xhs",
  "htmlPath": "/abs/path/to/html/cards.html",
  "cardCount": 6,
  "deviceScaleFactor": 2,
  "staticCheck": {
    "ok": true,
    "errors": [],
    "warnings": []
  },
  "domIssues": [],
  "cards": [
    {
      "file": "01-cover.png",
      "card": "c1",
      "width": 1080,
      "height": 1440,
      "deviceScaleFactor": 2,
      "pixelWidth": 2160,
      "pixelHeight": 2880,
      "bytes": 312480,
      "scrollHeight": 1436,
      "scrollWidth": 1076,
      "contentBottom": 1280,
      "footerTop": 1372,
      "footerGapPx": 92,
      "issues": [],
      "timestamp": "2026-12-24T08:00:00.000Z"
    }
  ]
}
```
