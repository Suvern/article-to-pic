# 视觉素材与局部 AIGC 策略（v0.4.2）

## 硬红线

- **卡片本体 100% 必须由 HTML/CSS 渲染并截图**。
- **严禁** 调用 AI 生图生成整张卡片（含整卡封面海报、整卡文字图、整卡流程图）。
- **允许** AI 生图仅用于卡片内部的**局部无文字元素**（`.aigc-slot`：简笔画、漫画小格、手绘小插画、装饰贴纸）。

## 素材优先级（从高到低）

1. **用户提供的素材 / 头像资产**（本地路径或 URL）
2. **HTML / CSS / SVG 自绘组件**（流程图、对比图、代码块、终端、聊天气泡、表格）
3. **真实网页 / 产品截图**（如 [`templates/shoot-github.js.tmpl`](../templates/shoot-github.js.tmpl)）
4. **开源/公共领域矢量 Logo**（Wikimedia Commons / 官方品牌 SVG，注意授权）
5. **局部 AIGC 无文字小插画**（严格按 `init` 配置的 `aigc.mode` 执行）

## 根据 `init` 配置路由 AIGC 能力

先读取当前用户配置：

```bash
node scripts/config.js show
```

| `aigc.mode` | 执行方式 |
|---|---|
| `native`（默认） | 使用当前模型 / Agent 自带的生图工具生成**局部无文字**小插画；`config.js` 只负责路由配置，**不代为调用生图**。生成后请核对画面确实无文字/无乱码，再将其移动/复制到 `<work-dir>/html/assets/`（不要直接引用工具临时缓存目录）。若当前 Agent 没有原生生图能力，直接优雅降级为内联 SVG/CSS 自绘示意组件。 |
| `external` | 按用户配置的 `aigc.command`（替换 `{prompt}` / `{out}` / `{aspect}`）或 `aigc.apiBase` + 环境变量 `process.env[aigc.apiKeyEnv]` 调用外部生图能力。**禁止把密钥写进代码、HTML 或仓库** |
| `none` | 不调用任何 AI 生图，全部视觉辅助走 CSS/SVG 组件、真实截图或用户素材 |

> 若配置的 `native` / `external` 不可用或连续失败，**直接降级为 CSS/SVG 自绘或简洁纯排版卡**，严禁退化为「整卡 AI 生图」。

> **点缀节奏建议**：开启 AIGC 时，整组卡片放 **1–3 处**无字局部 `.aigc-slot`（如封面 + 1 张关键内页/尾卡），兼顾暖纸清爽感与小红书笔记活人感。

## 局部 AIGC Prompt 模板

```text
Clean minimalist flat doodle / spot illustration, no numbers, no text, no letters, no words, no Chinese characters, no speech bubbles with text.

Subject: <单一具体的形象/隐喻，例如：一个简洁的快递小信使沿着蓝白虚线向小屏幕递送纸飞机信件>.
Color palette: warm cream paper friendly, accent <本期主题色名称与 hex>, soft charcoal linework (#22201D).
Background: transparent background or solid flat #F7F3EC warm cream paper (fallback solid pure #FFFFFF; CSS applies mix-blend-mode: multiply so white merges seamlessly into paper).
Composition: centered single spot object with generous margin.
```

> **融纸微调小提示**：白底插画推荐使用 `<div class="aigc-slot is-blend">`。若个别生成图的底色偏极浅灰白（例如 `#FCFCFC`）导致正片叠底后仍有极淡方框，可给该 `<img>` 加 `style="filter: brightness(1.01);"` 或轻微提高对比度让底色彻底归白融纸。

### 明确条款

- ✅ **允许**：无文字简笔画、小漫画分格、概念小隐喻插画、装饰贴纸（放入 `.aigc-slot`，建议占卡面面积 ≤ 40%，封面局部焦点 ≤ 50%）
- ❌ **禁止**：整张 3:4 卡片成图、含中文标题/正文的图、带文字 label 的流程图/对比图/清单、让 AI 画 emoji（emoji 直接用 HTML/Unicode）

## 本地图片与头像路径可靠性规范

Chromium 通过 `file://` 打开 `html/cards.html` 时，跨目录绝对路径或错误斜杠容易导致破图：

1. **用户头像**：托管在 `<config-dir>/assets/avatar.*`，优先用 `node scripts/config.js snippet --config "<config-path>" --inline-avatar` 转为 `data:image/...;base64,...` 内联，任何机器/路径都能稳定出图（跨机迁移配置后需重绑头像）。
2. **当期插画 / 截图 / SVG**：统一放在 `<work-dir>/html/assets/` 下，HTML 用相对路径引用：
   ```html
   <div class="aigc-slot is-blend">
     <img src="assets/cover-doodle.png" alt="概念小插画" />
   </div>
   ```
3. **禁止**在 `cards.html` 中留空 `src=""`、不存在的占位路径或 `file:///` 绝对路径（`scripts/validate-html.js` 会直接报错拦截）。

## 网页截图素材（GitHub Issue / PR 等）

使用已修复跨平台路径与参数解析的 [`templates/shoot-github.js.tmpl`](../templates/shoot-github.js.tmpl)：

```bash
node shoot-github.js "https://github.com/org/repo/issues/123" html/assets/github-issue.png --lang zh
```

## 版权底线

- 不直接盗用来源不明的网图、电影海报、他人原创插画或其他小红书笔记截图。
- 品牌 SVG 优先使用公共领域/官方资源并保留合理上下文。
