# 故障排查

## 出图阶段异常

### 1. 卡片底部 tag/page-num 被内容覆盖

**症状**：刷新 HTML 看到 `2/6` 和 `@xxx` 看不到或被压。

**原因**：内容总高 > 1440px。

**诊断**（DevTools 控制台）：
```javascript
document.querySelectorAll('.card').forEach((card, i) => {
  const tag = card.querySelector('.tag').getBoundingClientRect();
  const last = [...card.children].filter(c =>
    !c.classList.contains('tag') && !c.classList.contains('page-num')
  ).pop().getBoundingClientRect();
  console.log(`c${i+1}`, `lastBottom=${Math.round(last.bottom)}`,
    `tagTop=${Math.round(tag.top)}`,
    last.bottom > tag.top ? '❌ OVERFLOW' : '✅');
});
```

**解法**：
- 缩字号（38→36）
- 缩 margin（20→16）
- 缩图片 max-height（520→380）
- 删一段不重要的文字
- 调整内容分布到下一张卡

### 2. 中文字渲染成方框 / 问号

**症状**：HTML 打开中文显示为 □□□。

**原因**：字体没加载。Noto Sans SC 需要从 Google Fonts CDN 拉到。

**解法**：
- 检查 `@import url(...)` 是否正确
- 检查网络能不能访问 fonts.googleapis.com
- 备用：去掉 Google Fonts 用系统字体 `'Microsoft YaHei', '微软雅黑'`
- 最差：本地下载字体，base64 嵌入

### 3. Puppeteer 截图超时

**症状**：`page.screenshot` 卡住或 timeout。

**诊断**：
```javascript
await page.evaluate(() => {
  console.log('readyState:', document.readyState);
  console.log('fonts:', document.fonts.size);
  console.log('images:', [...document.images].filter(i => !i.complete).map(i => i.src));
});
```

**解法**：
- 等 `document.fonts.ready`
- 等所有 `img.onload`
- 增加 `setTimeout` 缓冲

### 4. 截图全黑 / 全白

**症状**：PNG 文件大小正常（200KB+），但打开是单色。

**原因**：可能是 `deviceScaleFactor` 没生效，或 `clip` 区域错。

**解法**：
- 确认 `clip: {x:0, y:0, width:1080, height:1440}`
- 确认 `viewport` 与卡片尺寸一致
- 不设置 deviceScaleFactor 时，输出 1080×1440；设置 2 时输出 2160×2880
- 截图前先 `page.evaluate(() => document.body.offsetHeight)` 看实际渲染高度

### 5. AI 生图失败（通用）

**症状**：`API error: system error (HTTP 200)` 或 `prompt length must be less than 1500`。

**解法**：
- 改 prompt：去掉 "Microsoft" / "logo" / "no text" 等敏感词
- 长度控制在 < 1500 字符
- 重跑 1-2 次
- 若持续失败 → 换其它 image-gen 工具，或放弃该图点改走 CSS 自绘

### 6. 浏览器 DevTools 连不上

**症状**：`chrome-devtools_*` 工具调用失败。

**解法**：
- 跑 `chrome-devtools_list_pages` 看是不是页面没开
- 跑 `chrome-devtools_new_page` 重新打开 file:// URL
- 检查 Chrome 是否在前台运行

## 内容设计阶段异常

### 7. 文章太长

**症状**：原文 3000+ 字。

**解法**：
- 提醒用户图文笔记 800-1500 字最佳
- 建议挑核心 3-5 个要点
- 或者拆成两篇笔记（每篇 6 张）

### 8. 文章以代码为主

**症状**：技术教程，含大量代码块。

**解法**：
- 代码不适合做图文 → 改成"踩坑卡片"风格，代码段截图代替
- 或者只挑结论性观点，不放代码

### 9. 文章没有视觉点

**症状**：纯说理性文章，没有故事/数据/对比。

**解法**：
- 强制改用 `bold` + `warning` 风格，做"观点海报"
- 把核心观点做成大字 quote 卡（sparse layout）
- 减少卡数到 4-5 张，每张就 1 句话

### 10a. 小红书平台（1080×1440）

**症状**：卡片在 1440 高度下装不下内容。

**解法**：
- 缩小正文字号（38→36）
- 缩 line-height（1.7→1.65）
- 缩图片 max-height（520→380）
- 拆段到下一卡（优先于删除内容）

### 10b. 抖音/视频号平台（1080×1920）

**症状**：9:16 长卡下内容分布不均。

**解法**：
- 1920 比 1440 高 33%，单卡可承载字数 +10%
- 但建议保持小红书密度（更聚焦），不要因为 1920 就堆更多字
- tag 底部间距改为 `--pad-bottom: 140px`
- 字号建议 ≥40px（抖音用户多在手机端看）

### 10c. 自定义尺寸

**症状**：用户指定非标准尺寸（如 1200×1800）。

**解法**：
- `--pad-bottom` 按 ≈0.08×H 计算
- clamp 正文字号在 36-42px 区间
- `overflow-check` 的 `--card-h` 一致性校验确保 CSS 变量与截图 clip 对齐

## 交付阶段异常

### 11. AI 示意图生成不达预期（新增）

**症状**：AI 生出来的示意图构图差、风格不搭、或含错误元素。

**解法**：
1. 改 prompt 重跑 — 更具体的场景/构图/色调描述
2. 改用 CSS 绘制 — 纯几何形状、lane 流程图、panel 对比图（CSS 可 100% 控制）
3. 改用真截图替代 — Puppeteer 截 GitHub issue / 网页区域
4. 如果多次尝试都不行 → 放弃 AI 图，该卡改为纯文字卡

### 12. 单段太长任何字号都装不下（新增）

**症状**：某段原文 >400 字，缩到 36px 仍溢出。

**解法**：
- 拆段到下一卡（v0.2 起正式手段，优先级高于删内容）
- 将原文按句号 / 转折词分成两段，分别填两卡
- 或改用 text-image-mix 让图分走半屏
- 绝不缩字号到 32 以下（小红书最低可读线）

### 13. 用户嫌封面不够吸睛

**解法**：
- 增大主图尺寸
- 加大标题字号（80→100）
- 加更多 emoji / 表情包
- 改配色（coral → bold red）

### 14. 用户嫌某张没图太空

**解法**：
- 加示意图（流程图/对比图）
- 加真截图（GitHub / 推特 / 报错页）
- 把文字缩到一半、上面铺图

### 15. 用户要改字号/颜色但不知道值

**解法**：
- 引导参考 `references/html-template.md` 的样式表
- 给具体值："标题 80px、正文 38px、tag 28px"

## 性能优化

如果 6 张图 + 字体加载慢：

- 用 `puppeteer` 自带 Chromium 而非系统 Chrome（启动更快）
- `deviceScaleFactor=1` 输出 1080×1440（文件小一半）
- `waitUntil: 'domcontentloaded'` 而非 `networkidle0`（更激进）
- **抖音 1920 比 1440 渲染慢约 25%**：因为渲染面积大 33%，截图耗时增加正常。可考虑 `deviceScaleFactor=1` 抵消部分开销。

## 兜底策略

如果整个流程跑不通：

1. **AI 生图全图派**：放弃 HTML 渲染，全用任意 image-gen 工具，每张图里都明确 `no text` 然后用户后期加字
2. **Markdown 直接转**：用任意 md→html 工具输出 HTML，再用浏览器/Puppeteer 截图
3. **降级到视频**：6 张图自动拼成 MP4，用 ffmpeg 或任意视频工具