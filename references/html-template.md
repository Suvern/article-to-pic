# Step 4 — HTML 设计指导

**关键原则**：本 skill 不提供固定 HTML 模板。每篇文章的 HTML 由 AI 根据 `outline.md` 自由生成，确保每次输出都独特、贴合内容。

## 目录

1. [文件位置](#文件位置)
2. [基础结构（v0.2 变量化）](#基础结构v0-2-变量化)
3. [关键 CSS 规则](#关键-css-规则)
4. [推荐字体组合](#推荐字体组合)
5. [推荐配色（马卡龙 + 暖奶油）](#推荐配色马卡龙--暖奶油)
6. [常用元素样式（字号已用具体值，请按需调整）](#常用元素样式字号已用具体值请按需调整)
7. [平台尺寸切换](#平台尺寸切换)
8. [封面图嵌入（重点）](#封面图嵌入重点)
9. [真截图嵌霁（GitHub issue / 错误截图）](#真截图嵌霁github-issue--错误截图)
10. [高度自检（必做！）](#高度自检必做)
11. [收紧溢出常见手段（优先级）](#收紧溢出常见手段优先级)
12. [模板使用](#模板使用)
13. [Step 4 输出](#step-4-输出)

---

## 文件位置

`<work-dir>/html/cards.html`，所有卡片写在一个 HTML 文件里，每张是一个 `.card` div。

## 基础结构（v0.2 变量化）

```html
<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<style>
@import url('https://fonts.googleapis.com/css2?family=Noto+Sans+SC:wght@400;500;700;900&display=swap');
:root {
  --card-w: 1080px;
  --card-h: 1440px;
  --pad-bottom: 120px;

  --cream: #F5F0E8;
  --coral: #E8655A;
  --ink:   #2A2A2A;
  --soft:  #666;
}
/*
  切平台尺寸：只改 --card-h 和 --pad-bottom
  - 抖音 / 视频号:  --card-h: 1920px; --pad-bottom: 140px;
  - 朋友圈 1:1:    --card-h: 1080px; --pad-bottom: 100px;
  - 自定义:          --card-h: <H>px; --pad-bottom: <0.08*H>px;
*/
body { margin:0; padding:40px; background:#ddd;
       font-family:'Noto Sans SC','Microsoft YaHei',sans-serif;
       display:flex; flex-direction:column; align-items:center; gap:40px; }
.card { width: var(--card-w); height: var(--card-h); background:var(--cream);
        padding:90px 100px var(--pad-bottom); box-sizing:border-box;
        position:relative; overflow:hidden;
        display:flex; flex-direction:column; }
.tag      { position:absolute; bottom:36px; right:50px;  font-size:28px; color:#AAA; letter-spacing:1px; }
.page-num { position:absolute; bottom:36px; left:50px;   font-size:28px; color:#AAA; }
</style>
</head>
<body>

<div class="card" id="c1" data-name="01-cover">
  ...
</div>

</body>
</html>
```

**注意**：每张卡必须加 `data-name` 属性，shoot.js 自动按此命名输出文件。

## 关键 CSS 规则

### 卡片尺寸
```css
.card { width: var(--card-w); height: var(--card-h); padding:90px 100px var(--pad-bottom); }
```
- padding 顶部 90 给标题留呼吸
- padding 底部 `var(--pad-bottom)` 留 tag/page-num 空间
- 左右 100 给正文留边距

### 底部署名（绝对定位）
```css
.tag      { position:absolute; bottom:36px; right:50px; font-size:28px; }
.page-num { position:absolute; bottom:36px; left:50px;  font-size:28px; }
```
- 字号 ≤28px，否则超出底部边界

### 内容布局（flex column）
```css
.card > * { flex: 0 0 auto; }
```
- 禁止内容自动撑高超出卡片高度

## 推荐字体组合

| 用途 | 字体 | Google Fonts URL | 字号备注 |
|---|---|---|---|
| 思源黑体（正文首选）| Noto Sans SC | `family=Noto+Sans+SC:wght@400;700;900` | 9:16 下 ≥40px 仍可读，避免 ≤34px |
| 思源宋体（替代）| Noto Serif SC | `family=Noto+Serif+SC:wght@400;700;900` | |
| 站酷庆科黄油体（圆体）| ZCOOL Kuai Le | `family=ZCOOL+KuaiLe` | 仅作标题 |

**只用 Google Fonts 上有 CDN 的字体**。本地字体除非确定机器有装（Windows 自带楷体/微软雅黑可作 fallback）。

## 推荐配色（马卡龙 + 暖奶油）

```css
:root {
  --cream: #F5F0E8;       /* 底色 */
  --coral: #E8655A;       /* 强调红 */
  --blue:  #A8D8EA;       /* 马卡龙蓝 */
  --mint:  #B5E5CF;       /* 薄荷绿 */
  --peach: #F8D5C4;       /* 蜜桃 */
  --lav:   #D5C6E0;       /* 薰衣草紫 */
  --ink:   #2A2A2A;       /* 主文字 */
  --soft:  #666;          /* 副文字 */
}
```

## 常用元素样式（字号已用具体值，请按需调整）

### 标题
```css
.headline {
  font-size: 88px;          /* 字数少可到 100，字数多缩到 80 */
  font-weight: 900;
  color: var(--coral);
  text-align: center;
  line-height: 1.15;
}
.subhead  {
  font-size: 48px;          /* 46-54 区间按字数调整 */
  font-weight: bold;
  color: var(--ink);
  padding-left: 24px;
  border-left: 10px solid var(--blue);
  margin: 0 0 24px;
}
```

### 正文
```css
.body-text {
  font-size: 38px;              /* 36-42 区间；抖音建议 ≥40 */
  line-height: 1.7;             /* 1.65-1.75 */
  color: var(--ink);
  text-align: justify;
}
.body-text p   { margin-bottom: 20px; text-indent: 2em; }
.body-text .em { color: var(--coral); font-weight: bold; }
```

### 金句
```css
.quote {
  border-left: 8px solid var(--coral);
  padding: 20px 36px;
  background: #FFE0DC;
  border-radius: 0 20px 20px 0;
  font-size: 42px;            /* 40-46 区间 */
  color: var(--coral);
  font-weight: bold;
  margin: 24px 0;
  text-indent: 0;
}
```

### 流程图（CSS flex 模拟）
```css
.flow { display:flex; align-items:center; gap:14px; flex-wrap:wrap; justify-content:center; }
.box  { border:4px solid; border-radius:18px; padding:16px 22px;
        font-size:30px; text-align:center; background:#fff; line-height:1.3; }
```

### 对比图（两个 panel）
```css
.panel   { flex:1; border:5px solid; border-radius:24px; padding:30px; }
.divider { font-size:88px; color:var(--coral); align-self:center; font-weight:900; }
```

### text-image-mix 混合排版（v0.2 新增）

**何时用**：单段原文 250-400 字 + 一张配图并列。文字 > 400 字放弃 mix 改纯文字。

**布局方式**：文字包围/绕开图片，而不是左右对半分。

#### 方式 1：图片浮动（推荐）

让图片浮动在文字中，文字自然包围图片：

```css
.mix {
  padding-top: 70px !important;
  position: relative;
}
.mix-image {
  float: right;
  width: 45%;
  margin: 0 0 20px 20px;
}
.mix-image img {
  width: 100%;
  height: auto;
  border-radius: 20px;
}
.mix-text {
  width: 100%;
}
```

**HTML 骨架**：

```html
<div class="card mix" id="c4" data-name="04-mix">
  <div class="subhead">章节名</div>
  <div class="mix-image">
    <img src="assets/illust.png" alt="" />
  </div>
  <div class="mix-text body-text">
    <p>原文段落原文段落…</p>
    <p>第二段原文…</p>
    <div class="quote">金句</div>
  </div>
  <div class="tag">@作者</div>
  <div class="page-num">4/6</div>
</div>
```

#### 方式 2：图片居中

让图片居中显示，文字在图片上下方：

```css
.mix {
  flex-direction: column !important;
  align-items: center;
  padding-top: 70px !important;
}
.mix-image {
  width: 80%;
  margin: 20px 0;
}
.mix-image img {
  width: 100%;
  height: auto;
  border-radius: 20px;
}
.mix-text {
  width: 100%;
}
```

**HTML 骨架**：

```html
<div class="card mix" id="c4" data-name="04-mix">
  <div class="subhead">章节名</div>
  <div class="mix-text body-text">
    <p>原文段落原文段落…</p>
  </div>
  <div class="mix-image">
    <img src="assets/illust.png" alt="" />
  </div>
  <div class="mix-text body-text">
    <p>第二段原文…</p>
    <div class="quote">金句</div>
  </div>
  <div class="tag">@作者</div>
  <div class="page-num">4/6</div>
</div>
```

**mix 装不下的硬阈值**：

- 文字段 > 400 字 → 改为纯文字卡，配图移到下一张
- 配图原始宽高比 < 1（横图）→ 不要用 mix（横图占半屏会变成上下大留白）
- 配图是纯装饰 → 改为 sparse 布局

## 平台尺寸切换

只改 `:root` 三个变量，shoot.js 通过 CLI 参数自动同步 viewport/clip：

| 平台 | --card-w | --card-h | --pad-bottom |
|---|---|---|---|
| xhs（默认）| 1080 | 1440 | 120 |
| douyin | 1080 | 1920 | 140 |
| circle | 1080 | 1080 | 100 |
| wechat | 1080 | 1440 | 120 |
| custom | 用户 | 用户 | 约 0.08×H |

**切平台后字号保留率**：抖音 1920 比 1440 高 33%，单卡可承载字数+10%，但建议保持小红书的密度（更聚焦），不要因为 1920 就堆字。

## 封面图嵌入（重点）

封面可以拼图：

```html
<div style="position:relative; width:480px; height:480px;">
  <img src="assets/logo.svg" style="position:absolute; inset:0; width:100%; height:100%; object-fit:contain;" />
  <img src="assets/meme.jpg" style="position:absolute; right:-30px; bottom:-30px;
                                       width:280px; height:280px; border-radius:50%;
                                       border:6px solid var(--cream); object-fit:cover;" />
  <div style="position:absolute; left:-10px; top:-10px; background:var(--coral); color:#fff;
              padding:8px 22px; border-radius:40px; transform:rotate(-8deg);
              font-weight:bold; font-size:26px;">小标签</div>
</div>
```

## 真截图嵌霁（GitHub issue / 错误截图）

```html
<div style="margin:20px 0 0; background:#fff; border-radius:16px; border:2px solid #DDD; overflow:hidden;">
  <div style="background:#0D1117; color:#fff; padding:10px 18px; font-size:24px;
              display:flex; align-items:center; gap:10px;">
    <span style="width:12px; height:12px; background:#DA3633; border-radius:50%;"></span>
    <span style="width:12px; height:12px; background:#D29922; border-radius:50%;"></span>
    <span style="width:12px; height:12px; background:#238636; border-radius:50%;"></span>
    <span style="color:#8B949E; font-size:20px; margin-left:10px;">github.com/.../issues/123</span>
  </div>
  <img src="assets/screenshot.png" style="display:block; width:100%;
                                            max-height:380px; object-fit:contain; background:#fff;" />
  <div style="padding:14px 18px; font-size:26px; color:#888; border-top:1px solid #EEE;">
    图注文字说明
  </div>
</div>
```

## 高度自检（必做！）

写完 HTML 后用浏览器打开，逐卡检查：

1. 内容是否溢出卡片高度（1440px/1920px/1080px）
2. 底部署名/页码是否被覆盖
3. 如果溢出，按下面手段收紧

**重点检查**：
- 命令行/终端窗口：文字是否自动换行？是否超出容器宽度？
- 对话气泡：文字是否溢出气泡边界？
- 代码块：是否超出卡片宽度？
- 图片：是否超出卡片高度？

**命令行文字溢出检查**：
- 命令行文字应该使用 `word-break: break-all` 或 `overflow-wrap: break-word` 自动换行
- 命令行容器应该设置 `max-width: 100%` 和 `overflow: hidden`
- 命令行字号应该 ≤ 28px（小红书最低可读线）

## 收紧溢出常见手段（优先级）

1. 缩小正文字号（38 → 36）—— 字号 < 32 之前应已尝试拆段
2. 缩紧 line-height（1.7 → 1.65）
3. 减少段落间距（margin-bottom 20 → 16）
4. 缩小示意图 padding / font-size
5. 缩小封面图主体尺寸
6. 缩小真截图 max-height（420 → 380）
7. **拆段到下一卡**（v0.2 起作为正式手段，优先级高于删内容）
8. 改用 `text-image-mix` 让图分走半屏
9. 合并两张卡的相似内容

不要：
- 加大卡片尺寸（用户硬要求 1080×1440 / 1920）
- 用 overflow:scroll 假装装下
- 把字号缩到 < 32（小红书最低可读线）

## Step 4 输出

写完后用本地浏览器打开 `file://...cards.html` 预览。确认所有卡无溢出后，进 Step 5 截图。