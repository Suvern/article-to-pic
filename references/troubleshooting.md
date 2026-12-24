# 故障排查（v0.4.0）

## 一、渲染与校验阶段

### 1. 卡片溢出或底部页码被覆盖（`overflow-y` / `footer-overlap`）

**诊断**：
```bash
node scripts/render-cards.js "<work-dir>/html/cards.html" --check-only
```
查看输出的 `domIssues` 中具体卡号与 `scrollHeight` / `footerTop`。

**解法**：
1. 精简文案，减少段落间冗余留白
2. 调整 `.body-text` 字号（`36px → 34px → 32px`，不低于 32px）
3. 缩短局部 `.aigc-slot` 或截图容器的 `max-height`
4. 拆分到下一张卡片（优先于硬删重点）

### 2. 中文显示方框 / 离线字体加载超时

**症状**：中文变 □□□，或截图等待时间很长。

**原因**：Google Fonts CDN 离线或被限制访问。

**解法**：
- 使用 [`templates/base-tokens.css`](../templates/base-tokens.css) 的跨平台回退字体栈：`PingFang SC` / `Hiragino Sans GB` / `Microsoft YaHei` / `Noto Sans CJK SC` / `WenQuanYi Micro Hei`。
- `scripts/render-cards.js` 默认有界超时（`--timeout 5000`），不会因为字体 CDN 挂起。

### 3. 头像破图或跨目录 `file://` 图片失败（`broken-image`）

**原因**：本地头像位于 `~/.config/article-to-pic/assets/`，直接用绝对路径或错误的 `file:////` 容易加载失败；或者原路径被移动/删除。

**解法**：
- 始终通过 `node scripts/config.js snippet --inline-avatar` 获取 base64 内联后的 HTML 片段。
- 若原头像文件已删除，`scripts/config.js` 会返回 `warnings` 并自动降级为无头像版，不出现破图或空圆框。
- 其他局部素材统一放 `<work-dir>/html/assets/` 并用相对路径 `assets/xxx.png` 引用。

### 4. 中英文混排出现大段空白（例如 `Maintainer    后    续`）

**原因**：使用了 `text-align: justify`。

**解法**：改为 `text-align: left` + `overflow-wrap: break-word`（`scripts/validate-html.js` 会自动提醒）。

### 5. 封面或章节标题出现单字孤行

**原因**：长短混排标题自然换行。

**解法**：给 `.cover-title` / `.section-title` 添加 `text-wrap: balance`，必要时微调字号或手工断行 `<br>`。

### 6. 未找到 Chrome / Chromium 或 Puppeteer 报 `waitForTimeout is not a function`

**解法**：
- 优先使用 `scripts/render-cards.js`（自动选择 `puppeteer` → `playwright` → 本机 Chrome CDP）。
- 若本机有 Chrome 但不在默认路径，设置 `CHROME_PATH` 环境变量。
- 若拷贝了旧版 `shoot.js`，请用新版 [`templates/shoot.js.tmpl`](../templates/shoot.js.tmpl) 替换（已移除 `waitForTimeout`）。

### 7. 怀疑 `file://` 路径导致相对素材找不到

**解法**：`scripts/render-cards.js` 与新版 `templates/shoot.js.tmpl` 已统一使用 Node 标准 `pathToFileURL(htmlPath).href`，避免手动拼接 `file:///` 在 macOS/Linux 上产生四斜杠 `file:////`。

## 二、内容与设计阶段

### 8. 文章过长（> 3500 字）

**解法**：拆成 2 篇系列图文（每篇 6–8 卡，单篇 ≤ 2000 字），不要靠缩字号硬塞。

### 9. 技术文章代码过多

**解法**：只抽核心 3–8 行放进局部 `.code-frame`（深色框仅作为局部组件，不改整卡底色）；其余逻辑改用步骤流或对比卡解释。

### 10. 局部 AIGC 插画生成失败或质量不佳

**解法**：
1. 精简 prompt，确保包含 `no text, no letters, no words, no Chinese characters` 与单色背景
2. 重跑 1–2 次
3. 若 `aigc.mode=external` 未配好环境变量或命令，先运行 `node scripts/config.js validate`
4. **仍然失败时**：直接降级为 CSS/SVG 自绘示意图、真实截图或简洁排版卡——**严禁**改用 AI 直接生成整张卡片

## 三、平台尺寸问题

- **小红书 / 微信（1080×1440）**：严格按 3:4；内容溢出时先运行 `--check-only` 再拆卡。
- **抖音 / 视频号（1080×1920）**：`--pad-bottom` 为 `132px`，正文字号建议 36–40px。
- **朋友圈（1080×1080）**：1:1 可承载字数少，建议卡数减 1 或降低单卡密度。
- **自定义尺寸（`--size WxH`）**：`scripts/render-cards.js` 自动按 `round(0.075×H)` 同步底部安全区，并用 `--check-only` 复核溢出。

## 四、兜底策略（严格遵守红线）

当某一步工具不可用时，按以下合规路径降级：

1. **AIGC 不可用** → 改为 CSS/SVG 自绘局部示意图 + 真实截图 + 纯排版卡片（保持暖纸骨架）
2. **Google Fonts 不可用** → 自动回退系统 CJK 字体栈，不影响出图
3. **无 Puppeteer/Playwright** → 使用 `scripts/render-cards.js` 零依赖 Chrome CDP（Node ≥ 22）
4. **仍无浏览器** → 先完成 `scripts/validate-html.js` 静态校验，交付完整 `html/cards.html` 与 `publish.md`，并在报告中注明待安装浏览器后执行截图

> **严禁**任何形式的「AI 生图全图派」兜底。
