# 项目开发规范

## 项目概述
article-to-pic - 将文章或主题转换为小红书 / 抖音 / 微信图文 / 朋友圈卡片的 Agent Skill 与工具链。

> 硬约束与红线（严禁 AI 整卡生图、统一视觉骨架、解耦用户配置、优雅降级、渲染默认非零退出门禁、禁止在 Skill 仓库内自动覆写 `.gitignore`）见根目录 [`AGENTS.md`](../AGENTS.md)。

## 技术栈
- 运行时：Node.js（零外部依赖脚本，兼容 CommonJS）
- 渲染：HTML/CSS（统一骨架 `templates/base-tokens.css`）
- 截图：`scripts/render-cards.js`（Puppeteer → Playwright → 零依赖 Chrome CDP）
- 测试：`tests/run-tests.js`（Node 内置 `node:test` + `assert`）

## 开发规范

### 代码风格
- 使用 2 空格缩进
- 字符串使用单引号
- 语句结尾添加分号
- 函数和变量使用 camelCase
- 常量使用 UPPER_SNAKE_CASE

### 文件组织
```text
project/
├── AGENTS.md         # 仓库硬护栏
├── SKILL.md          # 技能主入口
├── .claude/          # Claude 项目配置
├── scripts/          # 配置管理、静态校验、多引擎渲染脚本
├── templates/        # 统一 CSS token 与独立截图脚本模板
├── references/       # 设计系统与工作流参考文档
├── tests/            # 单元测试与渲染冒烟测试
├── assets/           # 静态预览资源
└── example/          # 历史示例文件
```

### 命名约定
- HTML 文件：小写，连字符分隔（`cards.html`）
- JS 文件：小写，连字符分隔（`render-cards.js`、`validate-html.js`）
- Markdown 文件：小写，连字符分隔（`source-acquisition.md`）

## 提交规范

### Commit Message 格式
```text
<type>(<scope>): <subject>

<body>

<footer>
```

### Type 类型
- `feat`: 新功能
- `fix`: 修复问题
- `docs`: 文档更新
- `style`: 代码格式调整
- `refactor`: 重构
- `test`: 测试相关
- `chore`: 构建/工具链

### 分支策略
- `master`: 主分支，稳定版本
- `feature/*`: 功能分支
- `fix/*`: 修复分支

## 工作流程

1. 创建功能分支：`git checkout -b feature/xxx`
2. 开发并运行 `node tests/run-tests.js`
3. 检查 `git status` 和 `git diff`
4. 提交代码：遵循 commit 规范
