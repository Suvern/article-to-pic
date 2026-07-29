# article-to-pic

> 把任意长文转成小红书 / 抖音 / 微信图文 / 朋友圈 可用的竖图卡片。
> 纯 HTML 渲染 + Puppeteer 截图，绕开 AI 生图的中文变形问题。

![Version](https://img.shields.io/badge/version-0.2.0-blue)
![Node](https://img.shields.io/badge/node-%E2%89%A518-green)
![Platform](https://img.shields.io/badge/platform-Windows%20%7C%20macOS%20%7C%20Linux-orange)
![License](https://img.shields.io/badge/license-MIT-green)

## 为什么是这个 Skill

把文章发到小红书、抖音图文等平台时，经常需要正片转为图片发布。但 AI 文生图的中文渲染几乎都会翻车，想改一两个字只能整张重来。

本 skill 用 **HTML + CSS 排版 + Puppeteer 截图** 代替 AI 生图：文字 100% HTML 渲染永远清晰，示意图用真实素材（SVG logo / 截图 / 表情包）或 CSS 自绘，最终批量输出多平台尺寸 PNG。

## 适用场景

告诉 Agent 你想做什么，它自动触发本 skill：

- 把一篇博客 / 公众号文章转成**小红书图文**
- 把技术教程转成**抖音 / 视频号竖图卡片**
- 给科普文章配上**流程示意图**、**对比图**、**清单**
- 把 markdown 笔记做成**微信图文长图**
- 给长文做**结构化分段 + 分镜**后输出成套卡片

无需自己分图、排版，把文章和素材交给 Agent，剩下由 skill 的工作流完成

## 特性

- ✅ **零 AI 中文变形**：正文走 HTML/CSS，截图前所见即所得
- ✅ **多平台尺寸**：小红书 1080×1440、抖音 1080×1920、微信图文 1080×1440、朋友圈 1080×1080、自定义比例
- ✅ **语义分段 → 分镜 → 确认**：先分段再配图再出图，避免 AI 一口气出图后返工
- ✅ **溢出自动检查**：每张卡的 DOM 高度被测量，超出就提示
- ✅ **跨平台零配置**：Windows / macOS / Linux 均支持（Puppeteer 自带 Chromium）
- ✅ **可复制可改写**：HTML 模板与 Puppeteer 脚本都是普通文件，直接编辑


## 作品展示

| 内容简介 | 原文链接 | 抓取后的 MD | 生成效果 |
|---|---|---|---|
| React 19 新特性 | [掘金](https://juejin.cn/post/7445112318694146085) | [source.md](example/1/source.md) | [![React 19](assets/example-1-preview.png)](assets/example-1-preview.png) |
| 美拉德反应科普 | [维基百科](https://zh.wikipedia.org/wiki/%E7%BE%8E%E6%8B%89%E5%BE%B7%E5%8F%8D%E5%BA%94) | [source.md](example/2/source.md) | [![美拉德反应](assets/example-2-preview.png)](assets/example-2-preview.png) |


## 安装

告诉你的 Agent：

```
帮我安装这个 skill：https://github.com/Suvern/article-to-pic
```

---

## 工作流

```mermaid
flowchart TD
  A[输入文章] --> B[自然分段]
  B --> C[寻找关键点]
  C --> D[设计配图]
  D --> D1[理解语义]
  D1 --> D2[寻找素材]
  D2 -->|Web 搜索| D2
  D2 -->|用户提供| D2
  D2 --> D3[编写代码]
  D3 --> D
  D --> E{二次确认配图点}
  E -->|通过| F[绘制 HTML]
  E -->|修改| D1
  F --> G{二次确认HTML内容}
  G -->|通过| H[截图导出]
  G -->|修改| F
```

## 平台尺寸对照

| 参数 | 平台 | 尺寸 | 备注 |
|---|---|---|---|
| 小红书 | 1080×1440 (3:4) | 主流竖图卡 |
| 抖音 / 视频号 | 1080×1920 (9:16) | 单卡字数 −10% 更稳 |
| 微信图文 | 1080×1440 (3:4) | 与小红书同尺寸 |
| 朋友圈 | 1080×1080 (1:1) | 正方形 |
| 自定义 | 用户指定 | 用户指定 |


## 字体

**Google Fonts CDN**

思源黑体 / 思源宋体（Noto Sans SC / Noto Serif SC）

均使用开源可商用字体

---

## Roadmap / TODO

### 已完成（v0.2.0）

- [x] 多平台尺寸（小红书 / 抖音 / 微信图文 / 朋友圈 / 自定义）
- [x] 自然语义分段
- [x] 半屏图文混排
- [x] 跨平台（Windows / macOS / Linux）
- [x] macOS Chrome / Chromium 路径支持

### 进行中

- [ ] GitHub Actions CI：跑 `node shoot.js` 验证模板 + 示例可端到端出图
- [ ] description 自动评测：用 `skill-creator` 的 `improve_description.py` 优化触发率

### 计划

- [ ] 单元测试：每张卡 `overflow-check` 应输出确定性 JSON
- [ ] 视觉回归：示例 1/2 加截图 snapshot，对比 PR diff
- [ ] 加 `references/style-presets.md`：思源黑体 / 圆体 / 暖橙 / 极简单色 等预设
- [ ] `analysis-framework.md` 风格表与模板对齐（当前只实现默认风格）
- [ ] 探索 Puppeteer 替代（Playwright？wkhtmltopdf？）以减小 Chromium 体积

---

## 贡献

欢迎：

- 🐛 Issue：报告 bug / 提改进
- 🔧 PR：修模板、修 references、补示例、新平台尺寸
- 📖 文档：补漏、改错别字

请保留 `templates/` 与 `references/` 各自职责分明，不要把方法论塞进模板。
本 skill 不强依赖其它 skill —— 任何 AI 生图 / 抓 URL 工具都可替换。

---

## License

使用 MIT 协议，点击查看 [LICENSE](LICENSE) 文件

---

## 致谢

- 字体：[Noto Sans SC / Noto Serif SC](https://fonts.google.com/noto/specimen/Noto+Sans+SC)（SIL OFL）
- 流程图灵感：[Logicomix](https://www.logicomix.com/) 的科普漫画叙事
- 示例 美拉德反应文稿综合自 Wikipedia 公共领域内容
