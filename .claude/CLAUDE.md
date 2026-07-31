# 项目开发规范

## 项目概述
article-to-pic - 将长文章转换为小红书/抖音/微信图文卡片的工具链

## 技术栈
- 运行时：Node.js
- 截图：Puppeteer
- 渲染：HTML + CSS

## 开发规范

### 代码风格
- 使用 2 空格缩进
- 字符串使用单引号
- 语句结尾添加分号
- 函数和变量使用 camelCase
- 常量使用 UPPER_SNAKE_CASE

### 文件组织
```
project/
├── .claude/          # 项目配置
├── assets/           # 静态资源
├── example/          # 示例文件
├── references/       # 参考文档
├── templates/        # 模板文件
└── SKILL.md          # 技能说明
```

### 命名约定
- HTML 文件：小写，连字符分隔 (cards.html)
- JS 文件：小写，连字符分隔 (shoot.js)
- Markdown 文件：小写，连字符分隔 (source-acquisition.md)

## 提交规范

### Commit Message 格式
```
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

### 提交示例
```bash
feat(template): 添加抖音平台尺寸支持

- 新增 1080x1920 尺寸配置
- 调整底部边距为 140px

Closes #123
```

### 分支策略
- `main`: 主分支，稳定版本
- `develop`: 开发分支
- `feature/*`: 功能分支
- `fix/*`: 修复分支

## 工作流程

1. 创建功能分支：`git checkout -b feature/xxx`
2. 开发并测试
3. 提交代码：遵循 commit 规范
4. 推送并创建 PR
5. 代码审查后合并
