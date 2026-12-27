# AGENTS.md — article-to-pic 仓库护栏规范（v0.5.2）

所有在此仓库中工作或调用本 Skill 的 Agent / 开发者必须遵守以下硬约束：

## 不可妥协的红线

1. **制卡方式硬约束**：
   - 所有卡片本体 **必须** 使用 **HTML/CSS + 浏览器无头截图**（`scripts/render-cards.js` 或 `templates/shoot.js.tmpl`）渲染输出。
   - **严禁** 直接调用模型生图能力生成整张卡片（包括整卡封面底图+文字、整卡信息图），避免 AI 味过浓及中文变形。
   - **允许** 仅在卡片内部局部区域（`.aigc-slot`：简笔画、漫画、小插画、装饰贴纸）使用 AI 生图，prompt 必须声明 `no text, no letters, no words, no Chinese characters`，然后作为图片资源嵌入 HTML。
   - 严禁在任何文档或兜底策略中重新引入「AI 生图全图派」。
   - 严禁把 Emoji 或裸字符 `✓ / ✕ / 🔄` 当作卡片主图标；优先使用 `node scripts/icons.js` 获取开源双色 SVG 图标（内置 Phosphor Icons `duotone` 1,526 枚，MIT），并遵守「图文平衡」黄金预算（图负责一眼看懂结构与重点，字负责讲透为什么和怎么做：封面 35–60 字、内容卡正文 95–135 字；非矩阵卡每卡 1 个主视觉锚点 + 最多 1–3 个辅助语义图标，`> 5` 个 `<svg>` 告警；锯齿印章/贴纸胶带整组最多 1–2 处）。

2. **固定整体画风 + 主题微调**：
   - 整体视觉骨架由 [`references/design-system.md`](references/design-system.md) 与 [`templates/base-tokens.css`](templates/base-tokens.css) 统一锁定：暖纸底色、极细点阵质感、卡片尺寸与圆角、安全边距、字体层级、头部头像栏、底部页码栏、尾卡结构与核心组件样式均不得随意大改。
   - 期与期之间的画风差异 **主要体现在**：① 主题色 token（`--accent` 等）② AIGC 局部内部元素（简笔画/漫画/小插画）。
   - 深色面板（如终端/代码块）仅作为卡片内部局部组件出现，不得把整套卡片改成暗黑/霓虹等脱离骨架的风格。

3. **用户配置与 Skill 解耦**：
   - 用户配置必须存放在 Skill 仓库之外（默认 macOS/Linux `~/.config/article-to-pic/config.json`，Windows `%APPDATA%\article-to-pic\config.json`，支持 `ARTICLE_TO_PIC_CONFIG` 或 `--config` 覆盖）。
   - 禁止把个人头像、账号 ID、API Key、个人偏好写进 Skill 源码或提交到仓库。
   - `aigc.apiKeyEnv` 只保存 **环境变量名**，严禁保存真实 API Key。

4. **头像、ID 与优雅降级**：
   - 配置了有效头像/ID 时，每张卡片顶部置入 `.identity-bar`；`followCta.enabled === true` 且满足条件时，尾卡置入 `.follow-card`。
   - 未配置或头像文件缺失时必须优雅降级：不输出破图 `<img>`、不留空白占位框、不抛错中断流程。

5. **文档与脚本一致性**：
   - 修改 `SKILL.md`、工作流步骤、配置 schema 或设计 token 时，同步更新 `references/`、`scripts/`、`templates/`、`tests/`。
   - 禁止保留指向已删除文件的死链。
   - 修改 `scripts/` 或 `templates/` 后必须运行 `node tests/run-tests.js` 验证通过。
   - 新增/更新内置第三方图标数据时，必须同步维护 `THIRD_PARTY_NOTICES.md` 并核对 `npm pack --dry-run` 体积与 `bin/install.js` 复制清单。
   - `scripts/render-cards.js` 检测到静态 error 或任何 `domIssues`（包括 `overflow-*`、`broken-image`、`footer-overlap`、`footer-gap-tight` `footerGapPx < 24`）时**默认返回非零退出码**；严禁把默认退出行为改回静默返回 `0`。
   - `scripts/validate-publish.js` 用于校验 `publish.md` 纯文本直贴规范（正文与 Tag 区出现 Markdown 残留报 error；直角引号 `「」`、AI 模板口癖、Tag 数量/纯长英文词/中文占比给 warning）。
   - `scripts/config.js init` 配置 `workspace` 时，严禁在 Skill 仓库目录内自动执行 `git init` 或覆写仓库 `.gitignore`。

6. **发布文案包专业性红线（v0.5.2）**：
   - `publish.md` 初稿完成后，推荐调用 `/humanizer-zh`（若本机已安装）对标题候选与正文去 AI 味润色；未安装时按内置清单执行且不中断流程。
   - 润色时**必须保留事实、术语、边界条件、调用关系与确定程度**；**严禁为了口语化、玩梗或“去 AI 味”而过度比喻导致概念偏离原意**。

## 仓库约定

- 主分支为 `master`（不要提交/推送到无关分支，除非用户明确要求）。
- 代码风格：Node.js CommonJS、2 空格缩进、单引号、结尾分号、`camelCase` / `UPPER_SNAKE_CASE`。
- 提交规范：Conventional Commits（`feat` / `fix` / `docs` / `refactor` / `test` / `chore`）。
- 历史示例目录 `example/` 保持原样，除非任务明确要求重做示例。
