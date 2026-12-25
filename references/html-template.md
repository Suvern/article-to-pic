# Step 5 — HTML/CSS 编写指导（v0.5.0）

> 卡片本体 **100% 必须由 HTML/CSS 渲染并截图**。
> 所有期次必须沿用 [`references/design-system.md`](design-system.md) 与 [`templates/base-tokens.css`](../templates/base-tokens.css) 的统一视觉骨架，只按期切换 **主题色 Token** 与 **局部 AIGC 元素**。

## 文件位置

`<work-dir>/html/cards.html`，所有卡片写在同一个 HTML 文件中，每张卡是一个 `<div class="card" id="cN" data-name="NN-slug">`。

## 标准 HTML 骨架

两种方式引入统一骨架（**推荐内联或相对引用 `base-tokens.css`**，确保 `<work-dir>` 移动后仍可独立渲染）：

```html
<!DOCTYPE html>
<html lang="zh-CN" data-theme="ocean">
<head>
<meta charset="UTF-8">
<title>文章标题</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<style>
/* 可选加载 Google Fonts；离线或受限网络会自动回退到系统中文字体栈 */
@import url('https://fonts.googleapis.com/css2?family=Noto+Sans+SC:wght@400;500;700;900&family=JetBrains+Mono:wght@400;500;700&display=swap');

/* 粘贴 templates/base-tokens.css 全部内容，或用 <link rel="stylesheet" href="base-tokens.css"> */
/* 如需自定义主题色，仅覆盖以下 7 个 token，不要改动 --paper / --ink* / 圆角 / 边距： */
/*
:root {
  --accent: #2E7EB3;
  --accent-soft: #E3F0F9;
  --accent-border: #A9CFE8;
  --accent-text: #1F5F8A;
  --secondary: #2FA084;
  --secondary-soft: #E2F5EF;
  --surface-tint: #F7FBFE;
}
*/
</style>
</head>
<body>

<div class="card" id="c1" data-name="01-cover">
  <!-- 由 node scripts/config.js snippet --inline-avatar 输出；未配置则完全不插入 -->
  <header class="identity-bar">
    <div class="identity-left">
      <img class="identity-avatar" src="data:image/png;base64,..." alt="头像" />
      <span class="identity-name">前端小墨</span>
    </div>
    <span class="identity-meta">前端实战 · SSE</span>
  </header>

  <div class="eyebrow">一图看懂</div>
  <h1 class="cover-title">前端如何使用 <span class="hl">SSE</span>？</h1>
  <p class="cover-subtitle">从 EventSource 握手到断线重连的完整实践</p>

  <!-- 局部 AIGC 小插画（无文字，占比 ≤ 50%；is-blend 配合 multiply 融纸） -->
  <div class="aigc-slot is-blend" style="height: 460px; margin-top: 24px;">
    <img src="assets/cover-doodle.png" alt="SSE 单向推送概念小插画" />
  </div>

  <footer class="card-footer">
    <span>01 / 06</span>
    <span>前端实战 · SSE</span>
  </footer>
</div>

<!-- 尾卡：根据 followCta.enabled 决定是否插入 .follow-card -->
<div class="card" id="c6" data-name="06-ending">
  <!-- 如有配置，顶部同样插入 .identity-bar -->
  <h2 class="section-title">总结一下</h2>
  <div class="quote-box">只需要服务端向浏览器单向推送，SSE 往往比 WebSocket 更轻、更稳。</div>

  <!-- 受 commentCta.enabled 控制（开启时尾卡默认展示 1 条轻量引导，避免多层实底色块堆叠） -->
  <div class="comment-cta">
    <div class="comment-cta-label">评论区聊聊</div>
    <div class="comment-cta-text">你在流式输出场景里优先用 SSE 还是 WebSocket？</div>
  </div>

  <!-- 由 config.js snippet 输出的 followCardHtml；关闭或无内容时省略 -->
  <section class="follow-card">
    ...
  </section>

  <footer class="card-footer">
    <span>06 / 06</span>
    <span>前端实战 · SSE</span>
  </footer>
</div>

</body>
</html>
```

## 头像、ID 与尾卡嵌入规则（必查）

Step 5 生成前先运行：

```bash
node scripts/config.js snippet --inline-avatar --series "<本期短标签>"
```

- 将返回的 `headerHtml` **原样**插入每一张 `.card` 的开头；若为空字符串，则**完全省略**，不要自己写空 `<header>` 或占位圆圈。
- 将返回的 `followCardHtml` **原样**插入最后一张尾卡；若为空字符串，则**完全省略**。
- 禁止手工留 `{{avatar}}`、`{{id}}`、`src=""` 等占位符（`validate-html.js` 会直接报错）。

## 开源双色图标与真图解组件（v0.5.0）

先按语义从内置 Phosphor Icons（1,526 枚 MIT `duotone`）取图标，严禁用 Emoji 或裸字符 `✓ / ✕ / 🔄` 当卡片主图标：

```bash
node scripts/icons.js search 服务器
node scripts/icons.js get hard-drives --size 48 --inline
node scripts/icons.js get check-circle --size 32 --inline --class is-good
node scripts/icons.js get x-circle --size 32 --inline --class is-bad
```

配合 `templates/base-tokens.css` 新增组件直接组合使用：

- `.diagram-frame`：真图解画布容器（承载纯代码绘制的 SVG 场景图、链路图、温度计、分子图）
- `.svg-icon` / `.svg-icon-badge`：双色图标与圆角徽章容器（支持 `.is-secondary` / `.is-bad` / `.is-good` / `.is-warn`）
- `.vs-grid` + `.vs-bad` / `.vs-good`：带 SVG 勾/叉的避坑双栏对比
- `.stamp-badge` + `.tape-strip` + `.marker-highlight`：锯齿圆章、斜贴胶带、荧光笔底色笔触
- `.decision-tree`：条件分叉连线决策树
- `.stat-meter` / `.gauge-bar`：图形化指标条
- `.symptom-matrix` / `.matrix-row`：症状图标 → 根因 → 动作三栏速查矩阵
- `.takeaway-line`：底部极简带图标微结论

> 完整纯代码 SVG 蓝本见 [`references/visual-visualization.md`](visual-visualization.md)。

## 关键排版规范（防踩坑）

1. **禁止 `text-align: justify`**：中英文混排会出现大片空白断层（例如 `Maintainer    后    续`），统一使用 `text-align: left`。
2. **标题防孤字**：`.cover-title` 与 `.section-title` 必须使用 `text-wrap: balance`。
3. **长 URL / 长英文标识符**：容器加 `overflow-wrap: break-word; word-break: break-word;`，避免撑出卡片右侧边界。
4. **代码块 / 终端**：`.frame-body` 使用 `white-space: pre-wrap; overflow-wrap: break-word;`，控制关键 3–8 行。
5. **字体可读线**：
   - 小红书 / 微信正文 `.body-text` **≥ 32px**（推荐 `34px`）
   - 抖音正文建议 **36–40px**
   - 代码/终端 `24–26px`
   - 底部 `.card-footer` **≤ 28px**（默认 `24px`）
6. **真截图嵌入**：

```html
<div class="code-frame" style="background: #FFFFFF; border: 2px solid var(--border-strong);">
  <div class="frame-header">
    <span class="frame-dot r"></span>
    <span class="frame-dot y"></span>
    <span class="frame-dot g"></span>
    <span>example.com/demo</span>
  </div>
  <img src="assets/screenshot.png" data-role="screenshot" style="display: block; width: 100%; max-height: 400px; object-fit: contain; background: #FFFFFF;" alt="现场截图" />
  <div style="padding: 12px 18px; font-size: 24px; color: var(--ink-muted); border-top: 1px solid var(--border-color);">
    图注说明
  </div>
</div>
```

7. **图文混排（`.mix-layout`）**：
   - 适用：200–350 字 + 1 张小插画或竖/方截图。
   - **硬阈值**：文字 > 400 字或配图宽扁（横图）时不要强塞双栏，改用上下 `.balanced` 布局或拆卡。

## 平台尺寸切换

由 `scripts/render-cards.js --platform <name>` 或 `templates/shoot.js.tmpl --platform <name>` 自动同步 CSS 变量：

| 平台 | `--card-w` | `--card-h` | `--pad-bottom` |
|---|---|---|---|
| `xhs`（默认） | `1080px` | `1440px` | `104px` |
| `wechat` | `1080px` | `1440px` | `104px` |
| `douyin` | `1080px` | `1920px` | `132px` |
| `circle` | `1080px` | `1080px` | `96px` |
| `--size WxH` | `Wpx` | `Hpx` | `round(0.075×H)px` |

## 溢出收紧优先级

1. 精简冗余形容词与重复句子
2. 调整段落间距（`18px → 14px`）与组件 padding（`28px → 22px`）
3. 缩小局部插画或截图容器 `max-height`（`460px → 360px`）
4. 正文字号微调（`36px → 34px → 32px`，**严禁低于 32px**）
5. **拆段到下一张卡**（永远优于硬塞或裁切）

**严禁**：加大卡片高度、用 `overflow: scroll` 假装装下。

## Step 5 完成后必跑

```bash
node scripts/validate-html.js <work-dir>/html/cards.html --config "<config-path>"
```

无 error 后再进入 Step 6 渲染截图。
