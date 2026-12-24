# Step 1 — URL / Markdown / 主题 → `source.md`

## 目标

把任何来源的内容（URL、本地 MD/TXT、直接粘贴正文或简短主题）统一成干净的 Markdown 源文件，存到 `<work-dir>/source.md`。

## 输入

- 一段 URL（公众号、掘金、CSDN、博客、Medium、知乎专栏等）
- 一个本地 `.md` / `.txt` 文件
- 用户直接粘贴的正文
- 或一个选题/主题（例如「前端如何使用 SSE」）——此时先整理核实过的基础提纲，注明来源为「主题原创整理」

## 输出

`<work-dir>/source.md`，结构：

```markdown
# 标题

> 来源：URL 或「主题原创整理」 · 作者 · 发布时间

## 章节 1

正文段落...

## 章节 2

正文段落...
```

## 获取方法

### 方式 A：Agent `webfetch` 工具（最快）

优先使用当前 Agent 的网页抓取工具直接拿 Markdown。

### 方式 B：命令行抓取（跨平台）

```bash
# macOS / Linux
mkdir -p "<work-dir>"
curl -fsSL "https://example.com/post/123" -o "<work-dir>/raw.html"
```

```powershell
# Windows PowerShell
New-Item -ItemType Directory -Force -Path "<work-dir>" | Out-Null
Invoke-WebRequest -Uri "https://example.com/post/123" -OutFile "<work-dir>\raw.html" -UseBasicParsing
```

### 方式 C：无头浏览器抓取（适合 JS 渲染站点）

处理需要 JS 渲染的页面时，使用 Puppeteer / Playwright / 浏览器 MCP 抓取渲染后的 HTML 再提取正文。

### 方式 D：用户直接粘贴正文或提供主题

最高效、最准确。若用户只给主题，先围绕核心问题组织 4–6 个清晰章节，确保技术事实准确、不编造虚假数据。

## 清理规则

1. **删掉导航/侧栏/评论/广告** — 只留正文、标题、作者、时间与原文链接
2. **保留原文分段** — 便于 Step 2 按语义切段
3. **保留关键引用块**（`> ...`）— 适合做成 `.quote-box`
4. **保留有效图片 URL**（`![](https://...)`）— 评估是否作为真实配图
5. **代码块保留关键片段** — 图文卡不贴长段代码，只抽最核心 3–8 行放入局部 `.code-frame`
6. **不要改写原文观点** — Step 4 再做图文提纯

## 版权提示

- 个人博客 / 自有文章 / 主题原创 → 直接用
- 公众号 / 头条 / 外部文章 → 确认已授权后再改写搬运，并在底部或 `publish.md` 标注原作者来源

## 失败兜底

- 反爬严的站 → 请用户直接粘贴正文
- 大量代码的技术教程 → 提炼结论与核心流程，代码仅保留关键 3–8 行放 `.code-frame`
- 超长文章（> 3500 字）→ 建议拆成两篇系列笔记（每篇 ≤ 2000 字）
