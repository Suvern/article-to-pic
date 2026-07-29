# 视觉素材获取策略

封面图、示意图、真截图、表情包——图文笔记的"图"从哪里来？

## 优先级（从高到低）

1. **用户提供的素材**（最高优先）
   - URL / 本地路径 → 直接 `<img src="...">`
   - 用户截图的图片 → 放到 `html/assets/`
2. **Wikimedia Commons**（公司 logo、商标）
3. **已知 CDN URL**（表情包、meme 图）
4. **Puppeteer 截网页**（GitHub issue、推特、错误页）
5. **AI 文生图**（仅纯插画，禁止带文字）

## 1. 用户提供的素材

```html
<img src="assets/user-provided.png" style="width:100%;" />
```

放在 `<work-dir>/html/assets/` 下，HTML 用相对路径引用。

## 2. Wikimedia Commons — 公司 logo / 公共图标

URL 格式：`https://upload.wikimedia.org/wikipedia/commons/<a>/<ab>/<filename>`

实际下载（PowerShell）：

```powershell
# 示例：Microsoft logo
Invoke-WebRequest -Uri "https://upload.wikimedia.org/wikipedia/commons/4/44/Microsoft_logo.svg" `
  -OutFile "assets/microsoft-logo.svg" -UseBasicParsing
```

注意：
- 路径的 `<a>/<ab>/` 是 MD5 前两段，可从 wikimedia 文件页 URL 抠出来
- SVG 优先（小、可缩放）
- 注意 license，公共领域或 CC0 / CC-BY 都可商用，标"©Microsoft"的要保留 trademark 提示

常见目标：
- Microsoft / Google / Apple logo → Wikimedia 有官方 SVG
- 国家旗帜 / 城市轮廓 → 公共领域
- 通用图标（home / search / user）→ 找 CC0 图标包

## 3. 表情包 / Meme

如果用户直接给了 URL，直接下载：

```powershell
Invoke-WebRequest -Uri "<url>" -OutFile "assets/meme.jpg" -UseBasicParsing
```

如果没给，**不要自己去搜版权不明的内容**。让用户提供。

## 4. Puppeteer 截网页（GitHub issue / 错误页）

用 [`templates/shoot-github.js.tmpl`](../templates/shoot-github.js.tmpl)：

```javascript
const rect = await page.evaluate(() => {
  const h1 = document.querySelector('h1');
  const stepsH3 = [...document.querySelectorAll('h3')]
                    .find(h => h.textContent.trim() === 'Steps to reproduce');
  const r1 = h1.getBoundingClientRect();
  const r2 = stepsH3.getBoundingClientRect();
  return { top: r1.top + window.scrollY,
           bottom: r2.top + window.scrollY };
});
await page.screenshot({ path: out, clip: { x:0, y: rect.top, width:1280, height: rect.bottom - rect.top } });
```

适用场景：
- GitHub issue / PR（精确截 h1 到"Steps to reproduce"前）
- Twitter / X 长推文
- 报错页面（保留浏览器 URL 栏）
- 任意网页的关键区域

## 5. AI 文生图（仅纯插画）

**严格规则**：prompt 必须含 `no text, no letters, no words`，且不输出任何中文文字。
可用任何 image-generate 命令行 / API / Web 工具；以下为通用调用模式：

```bash
# 例子 A：任意命令行 image-gen 工具（替换为你装的工具名）
<image-gen-tool> --prompt "A vibrant cartoon illustration, no text, no letters. <场景描述>..." \
  --aspect-ratio 3:4 --out html/cover-art.png

# 例子 B：调用任意文生图 HTTP API（伪代码，按实际 API 调整）
# curl -X POST https://api.example.com/v1/images \
#   -H "Authorization: Bearer $TOKEN" \
#   -d '{"prompt":"...","aspect":"3:4","negative":"text, letters, words"}' \
#   -o html/cover-art.png
```

文生图 API 偶发 `system error` / 超时，重跑 + 精简 prompt 即可。

适用场景：
- 封面需要一个插画氛围图
- 内容卡需要示意图（流程图、对比图）
不适用场景：

- 任何含中文标题/正文的部分（变形严重）

### 5.1 明确条款

- ✅ 允许：纯几何形状 / 装饰元素 / 场景氛围插画 / 无文字 icon — AI 生图适合这些
- ❌ 禁止：带中文 label 的流程图、对比图、清单 — 文字必变形，这类**必须 CSS/SVG 自绘**或 HTML 嵌入
- ❌ 禁止：包含 emoji 的 AI 图 — AI 一般会把 emoji 渲歪，emoji 优先走 HTML/CSS 字体渲染

## 避免

- ❌ 截图版权不明的图（如电影海报、他人原创插画）
- ❌ 用百度/必应图片搜索的图（版权不明）
- ❌ AI 生图里有中文字符
- ❌ 直接引用其他小红书笔记的图

## 素材管理

```
html/
└── assets/
    ├── microsoft-logo.svg          # 矢量 logo
    ├── sweat-bean.jpg              # 表情包
    ├── github-issue-34189.png      # Puppeteer 截
    ├── user-screenshot.png         # 用户截图
    └── cover-art.png               # AI 插画
```

文件命名语义化，方便后续修改时一眼看出用途。

## AI 生图 prompt 模板（通用）

```
A <风格> illustration, no text, no letters, no words, no Chinese characters.

Scene: <具体场景描述，包含所有视觉元素>.

Mood: <情绪基调>.

Style: <画面风格>，<色调>，<线条处理>.

Aspect 3:4 vertical.
```

风格 / 色调 / 线条 / 构图描述越具体，输出越稳。