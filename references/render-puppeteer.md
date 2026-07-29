# Step 5 — Puppeteer 批量截图（跨平台）

## 目标

把 `cards.html` 渲染成 N 张 PNG，存到 `<work-dir>/png/`。平台尺寸由 `--platform` 或 `--size` 驱动，自动从 DOM 检测卡片数量与名称。

## 前置条件

- Node.js ≥ 18
- puppeteer 已安装（建议用自带 Chromium，跨平台零配置）
- HTML 文件已通过 DevTools 自检（见 html-template.md）
- 已确认示意图闸门 A 通过

```powershell
npm install puppeteer
```

## 脚本（用 [`templates/shoot.js.tmpl`](../templates/shoot.js.tmpl)）

```javascript
// 用法：node shoot.js <cards.html> <out-dir> [--platform xhs|douyin|circle] [--size WxH]
```

## 运行

```powershell
# 小红书默认（1080×1440）
node shoot.js html/cards.html png

# 抖音 / 视频号（1080×1920）
node shoot.js html/cards.html png --platform douyin

# 自定义尺寸
node shoot.js html/cards.html png --size 1080x1920
```

输出：
```
saved png/01-cover.png
saved png/02-opener.png
...
saved png/07-ending.png
checklist.json written
```

## 关键参数

| 参数 | xhs | douyin | circle | custom |
|---|---|---|---|---|
| viewport width | 1080 | 1080 | 1080 | `--size` W |
| viewport height | 1440 | 1920 | 1080 | `--size` H |
| deviceScaleFactor | 2 | 2 | 2 | 2 |
| clip `{w,h}` | 1080×1440 | 1080×1920 | 1080×1080 | W×H |
| `--card-h` | 1440px | 1920px | 1080px | Hpx |
| `--pad-bottom` | 120px | 140px | 100px | ≈0.08×H |
| `waitUntil` | networkidle0 | networkidle0 | networkidle0 | networkidle0 |

deviceScaleFactor=2 输出双倍像素（2160×2880 / 2160×3840），更清晰。

## 脚本核心行为

1. **executablePath 跨平台 fallback**：优先 `puppeteer.executablePath()`（自带 Chromium），找不到时报错提示安装。
2. **headless: true**：新 Puppeteer 默认使用新 headless 模式。
3. **自动抓卡**：`[...document.querySelectorAll('.card')]` 从 DOM 读取，用 `dataset.name` 作为文件名。
4. **输出 checklist.json**：包含每张卡的文件名、尺寸、时间戳。

## 卡号自动命名

脚本从 DOM 抓取所有 `.card` 元素，用 `data-name` 属性输出文件名：

```html
<div class="card" id="c1" data-name="01-cover">   → 01-cover.png
<div class="card" id="c2" data-name="02-opener">   → 02-opener.png
<div class="card" id="c3" data-name="03-content">  → 03-content.png
<div class="card" id="c4" data-name="04-mix">      → 04-mix.png
<div class="card" id="c5" data-name="05-content">   → 05-content.png
<div class="card" id="c6" data-name="06-list">      → 06-list.png
<div class="card" id="c7" data-name="07-ending">    → 07-ending.png
```

N 可变，不硬编码卡数。

## 常见失败

| 错误 | 原因 | 解法 |
|---|---|---|
| `waitForTimeout is not a function` | puppeteer 24+ 移除 | 用 `new Promise(r => setTimeout(r, N))` |
| 截图全黑 | 字体未加载完 | 加 `document.fonts.ready` 等 |
| 截图全空 | HTML 有 JS 错误 | DevTools 控制台看错误 |
| chrome 找不到 | 路径不对 | `npm i puppeteer` 自带 Chromium |
| 单张高度错位 | `clip` 与 `--platform` 不匹配 | 检查 `--platform` / `--size` 参数 |

## Step 5 输出

`<work-dir>/png/` 下的 N 张 PNG + `checklist.json`，每张 200KB-700KB。

用户拿到 PNG 直接上传目标平台即可。
