# Step 4 — 分镜设计（写到 `outline.md`）

## 目标

根据 `segments.md` + `analysis.md` 设计 N 张卡片的分镜结构，并在末尾附上 **闸门 A 示意图点表**。**必须经用户确认 `outline.md` 后才可进入 Step 5 生成 HTML。**

## 卡数策略（3–10 张，推荐 5–8 张）

| 原文总字数 | 推荐卡数 | 策略 |
|---|---|---|
| < 300 | 3–4 | 精简方案，每卡 1 个核心点 |
| 300–800 | 5 | 短篇方案，保留率接近 100% |
| 800–2000 | 6–7 | 标准方案 |
| 2000–3500 | 8–10 | 长文方案 |
| > 3500 | 拆成两篇 | 单篇 ≤ 2000 字，避免阅读疲劳 |

- 抖音 `douyin`（9:16）：可在上表基础上 **+1 张**
- 朋友圈 `circle`（1:1）：可在上表基础上 **−1 张**
- 永远第 1 张是封面，最后 1 张是结尾总结 + 互动（及按配置启用的 `.follow-card`）

## 制卡与视觉骨架约束

1. **所有卡片本体 100% HTML/CSS + 无头浏览器截图**，严禁规划「AI 直接生成整张卡片」的方案。
2. **固定整体画风**：沿用 [`references/design-system.md`](design-system.md) 与 [`templates/base-tokens.css`](../templates/base-tokens.css) 的暖纸骨架。
3. **期与期差异只放在两处**：`data-theme`（或 7 个主题色 token）+ `.aigc-slot` 局部无文字元素（简笔画/漫画/小插画/装饰贴纸）。
4. **预留顶部 `.identity-bar` 空间**：若用户配置了头像或 ID，每张卡顶部都要留出 `.identity-bar`（按 `base-tokens.css` 实际高度 `52 + 18 + 2 + 32 = 104px`，含下外边距）；未配置则不渲染、不占位。
5. **局部 AIGC 点缀节奏**：开启 AIGC 时，建议整组卡片配置 **1–3 处**无字局部 `.aigc-slot`（如封面 + 1 张关键内页/尾卡），避免过空或过度堆砌；也支持 **0 AIGC** 纯代码 SVG 真图解 + 开源双色图标方案。
6. **标点全角一致性**：中文标题与小标题统一使用全角标点（`？` / `！` / `：`）。
7. **黄金「图文平衡」预算与图标节制（v0.5.1）**：图负责「一眼看懂结构与重点」，字负责「讲透为什么和怎么做」。
   - **封面**可见文字 **35–60 字**（`validate-html.js` 超过 `70` 给出 warning）。
   - **内容卡**正文 **95–135 字**（剔除 `.identity-bar`、`.card-footer`、`.code-frame`/`.terminal-frame`/`pre`/`code`、`svg` 内极短标签、`.follow-card`/`.comment-cta`；超过 `165` 给出过密 warning；不含 `.code-frame` / `.terminal-frame` 且 `< 45` 字给出「信息偏少、建议补足原因/做法」软提示）；单段 ≤ **2–3 行**；冗长背景再移入 `publish.md` 正文。
   - **SVG 图标节制**：每张内容卡 **1 个主视觉锚点**（`<svg>` 图解 / 代码对比 / 温度计 / 反应链 / 九宫格 / VS 对比）+ **最多 1–3 个辅助语义图标**；禁止给每个胶囊标签、每个小标题、每个底部结论栏机械塞图标；非矩阵卡（未标 `.icon-grid` / `.food-grid` 等矩阵容器）单卡 `<svg>` **> 5** 给出「图标偏密」warning。
   - **印章/胶带节制**：锯齿印章（`.stamp-badge`）与贴纸胶带（`.tape-strip`）整组卡片 **最多 1–2 处**（例如仅封面 + 1 张核心干货卡）。
   - **禁止连续 2 张同版式纯列表卡**；禁止用 Emoji 或裸字符 `✓ / ✕ / 🔄` 当卡片主图标，统一用 `node scripts/icons.js` 取 Phosphor 双色 SVG 图标。

## 卡片类型与布局

| 类型 | 数量 | 任务 |
|---|---|---|
| 封面（`cover`） | 1 | 主题钩子 + 标题 + 副标 + 局部视觉焦点（AIGC 小插画或真实 logo/小示意图） |
| 引子（`opener`） | 0–1 | 场景/痛点切入，金句高亮 |
| 内容（`content`） | N−2 | 每卡 1 个核心要点 + 1 个视觉辅助（流程/对比/代码片段/终端/对话/局部插画） |
| 结尾（`ending`） | 1 | 结论卡片 + 评论区互动（受 `commentCta.enabled` 控制）+ 头像/ID 关注卡片（受 `followCta.enabled` 控制） |

| 布局 | 描述 | 适用场景 |
|---|---|---|
| `sparse` | 大留白 + 单焦点 | 封面 / 金句 / 结尾 |
| `balanced` | 文字 + 局部图/组件上下分布 | 常规科普/原理卡 |
| `list` | 编号清单（3–5 项） | 步骤 / 注意事项 / 对比清单 |
| `comparison` | 左右 `.compare-panel` 对比 | A vs B（如 SSE vs WebSocket） |
| `flow` | 流程箭头盒链（CSS/SVG 自绘） | 握手流程 / 请求链路 / 执行流 |
| `mix-layout` | 文字与局部图并排或居中穿插 | 200–350 字原文 + 1 张小插画或截图（图占比 ≤ 45%） |

> **语义理解优先**：先问「这段内容在描述什么场景？」，再从 [`references/visual-visualization.md`](visual-visualization.md) 选择合适的局部组件。

## 尾卡设计规范（轻量 `.comment-cta` + `.follow-card`）

1. **总结金句**：提炼 1–2 句贴合本期主题的收束结论，不用空洞模板。
2. **控制视觉密度**：尾卡避免超过 **3 个**重实底色块盒子堆叠，优先使用轻量 `.comment-cta`（细虚线框、极浅/透明底）与留白分隔。
3. **评论区引导语**（受 `commentCta.enabled` 控制，单一规则）：
   - 开启且用户配置了 `commentCta.text` → `publish.md` 与尾卡均采用该文案。
   - 开启且 `commentCta.text` 为空 → 由 Agent 按主题生成 **2–3 个开放式问题** 写入 `publish.md`，并**默认选 1 条精简问题**放入尾卡 `.comment-cta`：
     - ✅ "你在项目里遇到过 SSE 断线或超时吗？怎么处理的？"
     - ✅ "流式输出场景你会优先选 SSE 还是 WebSocket？"
     - ❌ "评论区聊聊"（太泛）
     - ❌ "你应该马上用 SSE"（替用户做决定）
   - 关闭 → 尾卡与 `publish.md` 均不展示评论区引导语。
4. **引导关注卡片**（受 `followCta.enabled` 控制）：
   - 开启 → 在结尾卡底部预留 `.follow-card`（约 `160px` 高），展示头像 + ID + 关注引导文案 + `+ 关注` 按钮；若用户缺头像或未配置，按 `design-system.md` 优雅降级。**禁止**在非尾卡或重复放置 `.follow-card`。
   - 关闭 → 不渲染 `.follow-card`。

## 发布文案包 `publish.md` 规划

在 `outline.md` 中同时列出 `publish.md` 拟包含的内容方向：

- 3 个小红书标题候选（≤ 20 字，直白有价值，不标题党夸大）
- 简明正文（100–300 字，总结本期亮点与目录）
- 5–8 个精准话题 `#Tag`
- 评论区引导语（受 `commentCta.enabled` 控制，与尾卡保持一致）

## 闸门 A — 示意图点表（必做）

在 `outline.md` 末尾直接填写下表（用户逐行回填 `ok` / `del` / `change→X` / `keep-text-only`）：

```markdown
## 待确认示意图点（闸门 A）

| # | 卡号 / 段号 | 主视觉类型 | 字数预算 | 实现方式 | 文件位置 | 备注（AIGC 必无文字 / 禁 Emoji 主图标） | 用户回填 |
|---|---|---|---|---|---|---|---|
| 1 | 01 / S0 | SVG 场景图（服务器→浏览器） | 35–60 字 | 内联 SVG + 1 处印章 | 内联 HTML | 纯文字胶囊标签，不塞冗余小图标 | 待确认 |
| 2 | 03 / S2 | 刻度温度计 / 流程链路图 | 95–135 字 | `.diagram-frame` 纯 SVG | 内联 HTML | 含中文短标签，讲透机理与控温原因 | 待确认 |
| 3 | 04 / S3 | 代码/终端框 + 双色对比 | 95–135 字 | `.code-frame` + `.vs-grid` | 内联 HTML | 关键 5-8 行 + 双栏解释原因与做法 | 待确认 |
| 4 | 05 / S4 | 局部无字小插画（可选） | 95–135 字 | AIGC（native/external） | html/assets/cover-doodle.png | no text, no letters, 暖纸底 | 待确认 |
```

**硬规则**：

- 带中文标签的流程图、对比图、表格、刻度图、清单 → **必须用 CSS/SVG/HTML 自绘**，严禁 AI 生图。
- 严禁把 3 个彩底文字框并排当图解；严禁连续 2 张纯列表卡。
- 严禁把 Emoji 或裸字符 `✓ / ✕ / 🔄` 当卡片主图标，必须通过 `node scripts/icons.js` 获取开源双色 SVG 图标。
- 局部 AIGC 元素 prompt 必须声明 `no text, no letters, no words, no Chinese characters`，且只做局部装饰/简笔画/漫画小格，**严禁生成整张卡片**。
- 未经用户确认的图点不要进入 Step 5。

## `outline.md` 标准输出结构

```markdown
# Outline — <主题>

- 策略：A / B / C
- 平台与尺寸：xhs 1080×1440 (3:4)
- 固定骨架：templates/base-tokens.css（暖纸点阵骨架）
- 主题色 Token：`ocean`（#2E7EB3 / ...）
- 身份配置状态：avatar-and-id / id-only / avatar-only / none
- 评论区引导开关：on / off
- 引导关注尾卡开关：on / off
- AIGC 模式：native / external / none

## 卡片清单

### 01 封面（sparse）— 来源 S0（自拟）
- **内容**：...
- **视觉重心**：...
- **必出素材**：...
- **备注**：预留 `.identity-bar`（如有配置）

...

### 0N 结尾（sparse）— 来源 SN
- **总结**：...
- **评论区引导候选**：（如开启且无固定文案，列 2–3 条）
- **关注尾卡**：按 `followCta.enabled` 渲染 `.follow-card`

## publish.md 文案规划
- 标题候选 1 / 2 / 3
- 正文结构要点
- 推荐 Tags

## 待确认示意图点（闸门 A）
<按上方表格填写>
```
