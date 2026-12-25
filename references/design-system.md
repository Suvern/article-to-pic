# 统一视觉规范与设计系统（v0.5.1）

> 本文档是 `article-to-pic` 整体画风的 **唯一权威来源**，与 [`templates/base-tokens.css`](../templates/base-tokens.css) 一一对应。

## 一、核心原则：固定整体画风 + 主题微调

过去的版本允许每篇文章完全重做画风（比如一篇暖奶油、一篇暗黑 GitHub），导致同一账号主页割裂、没有系列辨识度。

从 `v0.4.0` 起执行以下硬规则：

1. **必须固定的整体骨架（跨期不变）**：
   - 卡片比例与尺寸：`xhs` / `wechat` 1080×1440（3:4），`douyin` 1080×1920（9:16），`circle` 1080×1080（1:1）
   - 底部纸感背景：`#F7F3EC` 暖纸底色 + 极细点阵纹理（`radial-gradient` 28px 间距）
   - 顶部装饰：10px 主题色细条（`.card::before`）
   - 边距与网格：左右 `76px`，顶部 `64px`，底部 `104px`（douyin `132px` / circle `96px`）
   - 圆角体系：卡面面板 `22px`、尾卡 `28px`、小组件 `14px`、胶囊标签 `999px`
   - 字体层级：无衬线中文栈（`Noto Sans SC` + 跨平台回退）+ 等宽代码栈（`JetBrains Mono` + 跨平台回退）
   - 固定组件外观：`.identity-bar`、`.card-footer`、`.surface-card`、`.quote-box`、`.follow-card`、`.aigc-slot`、局部深色 `.terminal-frame` / `.code-frame`
   - v0.5.0 SVG 真图解与图标原语：`.diagram-frame`、`.svg-icon` / `.svg-icon-badge`、`.vs-grid`（`.vs-bad` / `.vs-good`）、`.stamp-badge`、`.tape-strip`、`.marker-highlight`、`.decision-tree`、`.gauge-bar` / `.stat-meter`、`.takeaway-line`、`.symptom-matrix`
2. **允许每期微调的差异点（仅限两项）**：
   - **主题色 Token**：根据文章领域/情绪切换 `data-theme`（`coral` / `ocean` / `forest` / `amber` / `plum` / `slate`）或自定义覆盖 `--accent`、`--accent-soft`、`--accent-border`、`--accent-text`、`--secondary`、`--secondary-soft`、`--surface-tint`。
   - **AIGC 局部内部元素**：在 `.aigc-slot` 中嵌入与当期主题匹配的**无文字**简笔画、漫画小格、手绘小插画或装饰贴纸。
3. **明确禁止**：
   - ❌ 把整套卡片底色改成纯黑、霓虹、高饱和渐变等脱离暖纸骨架的风格（深色背景只用于局部 `.terminal-frame` / `.code-frame`）
   - ❌ 直接调用 AI 生图生成整张卡片
   - ❌ 把 Emoji 或裸字符 `✓ / ✕ / 🔄` 当作卡片主图标（统一使用 `node scripts/icons.js` 获取开源双色 SVG 图标）
   - ❌ 把 3 个写满句子的彩底 `div` 并排摆放冒充「图解」

## 二、主题色 Token 预设

| `data-theme` | 名称 | 主强调色 `--accent` | 适用主题 |
|---|---|---|---|
| `coral`（默认） | 暖珊瑚 | `#E25E4E` | 通用干货、故事吐槽、避坑指南、产品心得 |
| `ocean` | 晴海蓝 | `#2E7EB3` | 前端/后端工程、网络协议、SSE/HTTP、云原生 |
| `forest` | 苔原绿 | `#3F8A63` | 开源项目、性能优化、效率工具、科普自然 |
| `amber` | 琥珀橙 | `#C97A2B` | 商业拆解、饮食生活、踩坑复盘、读书笔记 |
| `plum` | 梅子紫 | `#7A5BA6` | AI / 大模型 / Agent、创意设计、方法论 |
| `slate` | 岩板灰 | `#455A6B` | 架构评审、制度规范、专业报告、极简观点 |

> 若需要自定义主题色，只需在 `html/cards.html` 的 `:root` 覆盖上述 7 个主题色变量；**不要**修改 `--paper`、`--ink*`、圆角、边距或字体层级。

## 三、字体层级规范（1080×1440 基准）

| 层级 | CSS 类 / 作用 | 字号 | 字重 | 行高 | 说明 |
|---|---|---|---|---|---|
| 封面大标题 | `.cover-title` | `78–92px` | 900 | 1.16 | 必加 `text-wrap: balance`，避免单字孤行 |
| 封面副标 | `.cover-subtitle` | `36–40px` | 500 | 1.5 | 控制 1–2 行 |
| 章节标题 | `.section-title` | `44–50px` | 900 | 1.25 | 左侧 `9px` 主题色竖条 |
| 正文 | `.body-text` | `32–36px` | 400 | 1.68 | **硬下限 32px**，必须 `text-align: left`（禁 justify） |
| 金句框 | `.quote-box` | `34–38px` | 700 | 1.5 | 左侧 `8px` 主题色竖条 + `--accent-soft` |
| 顶部 ID | `.identity-name` | `28px` | 700 | 1.2 | 仅在有配置时渲染 |
| 胶囊/标签 | `.eyebrow` / `.pill` | `24–26px` | 700 | 1.2 | 短词 2–6 字 |
| 代码/终端 | `.frame-body` | `24–26px` | 400 | 1.6 | 强制 `pre-wrap` + `overflow-wrap: break-word` |
| 底部页码/署名 | `.card-footer` | `24px` | 500 | 1.2 | 固定距底 `34px`，上限 `28px` |

### 跨平台中文字体回退链

```css
--font-sans: 'Noto Sans SC', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', 'Noto Sans CJK SC', 'Source Han Sans SC', 'WenQuanYi Micro Hei', sans-serif;
```

离线或 Google Fonts 不可达时，macOS 自动落到 `PingFang SC` / `Hiragino Sans GB`，Windows 落到 `Microsoft YaHei`，Linux 落到 `Noto Sans CJK SC` / `WenQuanYi Micro Hei`。

## 四、头部头像栏（`.identity-bar`）与尾卡（`.follow-card`）

### 1. 顶部 `.identity-bar`（每张卡片顶部）

由 `scripts/config.js snippet` 根据用户配置生成：

| 配置状态 | 渲染行为 |
|---|---|
| 有效头像 + ID | 左侧显示 `52×52` 圆形头像 + ID；右侧可选显示本期系列标签（如 `前端实战 · SSE`） |
| 仅 ID（无头像或头像文件缺失） | 左侧仅显示 ID（**严禁**出现破图或空圆框占位） |
| 仅头像（无 ID） | 左侧仅显示 `52×52` 圆形头像 |
| 均未配置 | **完全省略 `.identity-bar` DOM 节点**，正文自然上移，不留空白占位 |

> 底部 `.card-footer` 始终显示页码（如 `01 / 06`）；若配置了 ID，右侧可省略重复 ID 或仅保留主题短标签，避免视觉冗余。

### 2. 尾卡 `.follow-card`（受 `followCta.enabled` 控制）

| `followCta.enabled` | 身份配置状态 | 尾卡渲染行为 |
|---|---|---|
| `false` | 任意 | **不渲染** `.follow-card` |
| `true` | 有效头像 + ID | 渲染完整卡片：左侧 `96×96` 头像 + ID + 引导文案 + 可选副标，右侧主题色 `+ 关注` 胶囊按钮 |
| `true` | 仅 ID（无头像/缺失） | 渲染无头像版卡片：左侧 ID + 引导文案，右侧 `+ 关注` 按钮（无破图、无空圆框） |
| `true` | 仅头像（无 ID） | 渲染头像 + 引导文案 + 按钮 |
| `true` | 均未配置 | 不渲染头像/ID 槽位；仅当 `followCta.text` 非空时显示精简纯文字引导条，否则完全省略 |

### 3. 评论区引导（轻量 `.comment-cta` 与 `publish.md`）

- 受 `commentCta.enabled` 控制（单一权威规则）：
  - `true` + 自定义 `commentCta.text` → `publish.md` 与尾卡均采用该文案（尾卡默认展示 1 条，使用轻量 `.comment-cta` 虚线框样式）。
  - `true` + `commentCta.text` 为空 → `config.js` 返回空串是预期行为；由 Agent 按本期主题拟 **2–3 条开放式问题** 写入 `publish.md`，并**默认选 1 条精简问题**放入尾卡 `.comment-cta`。
  - `false` → 尾卡与 `publish.md` 均不展示评论区引导语。

## 五、AIGC 局部内部元素（`.aigc-slot`）约束

- **只能**作为卡片内部的局部插图位（如封面右上角小贴纸、内容卡旁边的简笔画/漫画分格、结尾小吉祥物）。
- **点缀节奏**：开启 AIGC 时，建议整组卡片放 **1–3 处**无字局部 `.aigc-slot` 元素（如封面 + 1 张关键内页/尾卡），兼顾暖纸清爽感与小红书笔记活人感。
- 建议尺寸：占比不超过单卡内容区的 **35%–45%**（封面局部插画可至 50%，但绝不可铺满整张卡充当整卡成图）。
- 生成 prompt 必须包含：`no text, no letters, no words, no Chinese characters`，并优先要求透明背景或 `#F7F3EC` 暖纸底；`.aigc-slot img` 已内置 `mix-blend-mode: multiply;` 让纯白底插画自然融入暖纸。
- 图片必须放在 `<work-dir>/html/assets/` 下或转为 base64 data URI 内联进 HTML，严禁使用不可靠的临时外链或跨盘符绝对路径。

## 六、常见排版防踩坑

1. **禁止 `text-align: justify`**：中英文混排会出现大片空白断层，统一 `text-align: left`。
2. **禁止 `overflow: scroll` / `overflow-y: scroll`**：溢出必须通过收紧间距、精简文字或拆卡解决。
3. **长 URL / 长英文标识**：必须加 `overflow-wrap: break-word` 或 `word-break: break-word`。
4. **标题防孤字**：`.cover-title` 与 `.section-title` 使用 `text-wrap: balance`。
5. **留足底部安全区**：正文区底部与 `.card-footer` 之间至少留出 **`24px`** 净空（由 `render-cards.js` 按 `footerGapPx < 24` 自动判定拦截）。
6. **标点全角一致性**：中文标题/小标题统一使用全角标点（`？` / `！` / `：`），避免封面半角 `?` 与内页全角 `？` 混用。
## 七、开源双色图标库与图文平衡规范（v0.5.1）

- **开源图标来源**：离线内置全量 **Phosphor Icons v2.1.1 `duotone`（1,526 枚，MIT）**，通过零依赖 CLI 调用：
  ```bash
  node scripts/icons.js search 服务器
  node scripts/icons.js get hard-drives --size 56 --inline
  node scripts/icons.js fetch lucide:flame --out <work-dir>/html/assets/icons
  ```
- **主题自动换肤**：默认输出的 `<svg class="svg-icon">` 主层使用 `currentColor`，浅色底衬使用 `var(--icon-soft, currentColor)` + `opacity: var(--icon-soft-opacity, 0.2)`；配合 `.svg-icon-badge` 及其语义修饰符（`.is-secondary` / `.is-bad` / `.is-good` / `.is-warn`），在全部 6 套 `data-theme` 下自动和谐换肤。
- **黄金图文平衡预算**：图负责「一眼看懂结构与重点」，字负责「讲透为什么和怎么做」。封面可见文字 **35–60 字**（> 70 告警），内容卡正文 **95–135 字**（不含代码/终端、身份栏、页码、SVG 极短标签；> 165 过密告警；不含代码/终端且 < 45 字给「信息偏少」软提示）；冗长背景移入 `publish.md`。
- **图标与印章节制**：每张内容卡 **1 个主视觉锚点** + **最多 1–3 个辅助语义图标**；禁止给胶囊标签、小标题、底部结论栏机械塞图标；非矩阵卡 `<svg>` > 5 告警（豁免 `.icon-grid` / `.food-grid` 等矩阵容器）；锯齿印章与贴纸胶带整组卡片 **最多 1–2 处**。
- **真图解原语**：设备链路图、刻度温度计/仪表盘、分子/决策树、锯齿印章、斜贴胶带与荧光笔笔触蓝本详见 [`references/visual-visualization.md`](visual-visualization.md)。
