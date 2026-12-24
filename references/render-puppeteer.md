# Step 6 — HTML 静态校验与无头浏览器截图（跨平台）

## 目标

先用零浏览器静态校验器拦截结构、路径、红线与身份栏问题，再用跨平台渲染脚本批量导出高清晰度 PNG，并输出带溢出/破图检测结果的 `checklist.json`。

## 推荐方案：`scripts/render-cards.js`

内置自动引擎探测顺序：

1. **`puppeteer`**（本地或全局已安装时优先）
2. **`playwright`**（已安装时自动使用）
3. **零依赖 Chrome DevTools Protocol**（Node ≥ 22 + 本机 Google Chrome / Chromium，无需 `npm install`）

### 常用命令（macOS / Linux / Windows 通用）

```bash
# 1. 静态校验（无需浏览器；隔离/多账号环境请显式传 --config <path>）
node scripts/validate-html.js "<work-dir>/html/cards.html" --config "<config-path>"

# 2. 渲染小红书默认（1080×1440，2x 导出 2160×2880；发现任何静态 error 或 DOM 问题默认非零退出）
node scripts/render-cards.js "<work-dir>/html/cards.html" --out "<work-dir>/png" --platform xhs --config "<config-path>"

# 3. 抖音 / 视频号（1080×1920，2x 导出 2160×3840）
node scripts/render-cards.js "<work-dir>/html/cards.html" --out "<work-dir>/png" --platform douyin --config "<config-path>"

# 4. 微信图文（1080×1440） / 朋友圈（1080×1080）
node scripts/render-cards.js "<work-dir>/html/cards.html" --out "<work-dir>/png" --platform wechat --config "<config-path>"
node scripts/render-cards.js "<work-dir>/html/cards.html" --out "<work-dir>/png" --platform circle --config "<config-path>"

# 5. 自定义尺寸 + 严格模式（连同静态 warning 一并返回非零退出码）
node scripts/render-cards.js "<work-dir>/html/cards.html" --out "<work-dir>/png" --size 1200x1600 --scale 2 --strict

# 6. 仅做 DOM 测量校验，不落盘 PNG
node scripts/render-cards.js "<work-dir>/html/cards.html" --check-only --config "<config-path>"

# 7. 调试时临时跳过非零退出（禁止用于正式交付验收）
node scripts/render-cards.js "<work-dir>/html/cards.html" --out "<work-dir>/png" --platform xhs --allow-issues
```

## 独立可拷贝方案：`templates/shoot.js.tmpl`

如果需要在 Skill 仓库外单独拷贝一个 Puppeteer 脚本到 `<work-dir>/html/shoot.js`：

```bash
npm install puppeteer
node shoot.js cards.html --out ../png --platform xhs
```

该脚本已修复旧版缺陷：参数顺序无关、自动创建输出目录、`pathToFileURL` 修复 macOS/Linux `file:////` 路径、不覆盖背景色 token、字体/图片加载超时保护、自动输出实际 PNG 像素宽高与溢出/破图警告。

## 关键参数对照表

| 参数 | `xhs` | `wechat` | `douyin` | `circle` | `--size WxH` |
|---|---|---|---|---|---|
| 逻辑尺寸 | `1080×1440` | `1080×1440` | `1080×1920` | `1080×1080` | `W×H` |
| 2x 导出像素 | `2160×2880` | `2160×2880` | `2160×3840` | `2160×2160` | `2W×2H` |
| `--pad-bottom` | `104px` | `104px` | `132px` | `96px` | `round(0.075×H)px` |
| 默认 `scale` | `2` | `2` | `2` | `2` | `2` |

## 自动检测项

每次运行 `render-cards.js` 会自动检查每张卡片：

- `overflow-y`：垂直溢出（`scrollHeight > clientHeight + 2`）
- `overflow-x`：水平溢出（`scrollWidth > clientWidth + 2`）
- `footer-overlap`：内容覆盖页码栏（`contentBottom > footerTop`）
- `footer-gap-tight`：内容与页码栏净空不足 24px（`footerGapPx < 24`）
- `broken-image`：图片加载失败或 `naturalWidth === 0`
- `full-card-image`：占卡片面积 ≥ 85% 的非 `data-role="screenshot"` 图片（红线提醒）
- PNG 文件魔数与 IHDR 实际像素尺寸校验
- **默认退出门禁**：只要静态校验存在 error 或 `domIssues` 非空，默认返回退出码 `1`（`--strict` 进一步拦截静态 warning；`--allow-issues` 仅调试用）。
- `checklist.json` 每张卡额外记录 `contentBottom`、`footerTop`、`footerGapPx`（整数逻辑像素）。

## 字体与图片加载说明

- 使用 `waitUntil: 'domcontentloaded'` + 有界超时的 `document.fonts.ready` 与 `<img>` load/error 等待，防止 Google Fonts 在离线或受限网络下无限卡死。
- 若想强制指定 Chrome 路径，设置环境变量 `CHROME_PATH`。
- 若单张图体积偏大，可传入 `--scale 1`（输出 1080×1440）或优化嵌入的局部插画尺寸。

## 常见报错

| 错误 | 原因 | 解法 |
|---|---|---|
| `未找到 Chrome/Chromium` | 未安装浏览器且未装 Puppeteer/Playwright | 安装 Google Chrome / Chromium，或设 `CHROME_PATH`，或 `npm install puppeteer` |
| `当前 Node.js 不支持内置 WebSocket` | 使用 CDP 引擎但 Node < 22 | 升级 Node ≥ 22，或安装 `puppeteer` / `playwright` |
| `overflow-y` / `footer-overlap` | 卡片内容过高 | 按 [`references/html-template.md`](html-template.md) 优先级收紧或拆卡 |
| `broken-image` | 图片路径错误或跨目录 `file://` 受限 | 放 `html/assets/` 用相对路径，头像用 `--inline-avatar` base64 内联 |
