# Step 1 — URL → Markdown 原文

## 目标

把任何来源的文章（URL 或本地 MD）统一成一份干净的 Markdown 源文件，存到 `<work-dir>/source.md`。

## 输入

- 一段 URL（公众号、掘金、CSDN、博客、Medium、知乎专栏...）
- 或一个本地 .md / .txt 文件
- 或直接贴正文文本

## 输出

`<work-dir>/source.md`，结构：

```markdown
# 标题

> 来源：URL · 作者 · 发布时间

## 章节 1

正文段落...

## 章节 2

正文段落...

(图片/代码块可选保留)
```

## 获取方法

### 方式 A：webfetch（最快，覆盖多数中文站）

```powershell
# PowerShell
$html = Invoke-WebRequest -Uri "https://example.com/post/123" -UseBasicParsing
$md = (curl.exe -s "https://example.com/post/123") # 或 webfetch 工具
# curl.exe -s 是 Windows 原生 curl；旧 PowerShell 无 curl.exe 则用 Invoke-WebRequest
```

主 Claude 调 `webfetch(url=..., format='markdown')` 工具，直接拿 Markdown。

### 方式 B：headless 浏览器抓取（适合 JS 渲染的站）

处理 X/Twitter、YouTube 字幕、HN 线程等需要 JS 渲染的站时，用任意 headless 浏览器
（Puppeteer / Playwright / Chrome DevTools MCP 等）抓取渲染后的 HTML，再转 Markdown。

### 方式 C：用户直接粘贴正文

让用户复制粘贴正文。最高效，最准确。

## 清理规则

拿到 Markdown 后必须做：

1. **删掉导航/侧栏/评论/广告** — 只留正文 + 标题 + 作者 + 时间 + 原文链接
2. **保留原文分段** — 不要把段落合并，便于第 3 步按段分卡
3. **保留关键引用块**（`> ...`）— 适合做"金句"卡片
4. **保留图片 URL**（`![](https://...)`）— 可能是配图素材
5. **代码块保留但不渲染** — 小红书图文笔记通常不展示代码，要么转图要么删
6. **不要翻译、不要改写** — 第 4 步才是设计阶段，第 1 步只做搬运

## 版权提示

- 个人 blog / 自己的文章 → 直接用
- 公众号 / 头条 → 用户已经授权后才转
- 国外平台 Medium / Dev.to → 注意作者署名（卡片底部 tag 可用 `@原作者名`）
- 不要替用户盗文。拿不准让用户确认授权

## 保存示例

```powershell
$dest = "C:\Users\suvern\xiaohongshu_drafts\my-article"
New-Item -ItemType Directory -Force -Path $dest | Out-Null
# 用工具获取 markdown，存到文件
Set-Content -Path "$dest\source.md" -Value $markdown -Encoding UTF8
```

## 失败兜底

- 反爬严的站 → 让用户提供正文文本
- 全文有大量代码 → 提醒用户技术文不适合做图文笔记，建议改"踩坑卡片"风格
- 抖音/视频号来源 → 大量代码同样不适合转图文，建议改口播稿配画面，或只挑结论性观点做成图文卡
- 文章太长（>5000 字）→ 提醒图文笔记 800-1500 字最佳，建议用户删减或只挑核心章节