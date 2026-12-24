# 视觉化指导 — 如何用代码"画出"现实世界

## 核心原则

**语义理解优先**：不要一开始就想到"用什么 CSS 组件"，而是先问自己：**这段文字在描述什么场景？**

1. **理解语义**：这段文字在描述什么？是对话、命令行、流程、对比、数据、还是场景？
2. **选择领域**：根据文章内容选择对应的领域模块
3. **选择方式**：根据语义选择最合适的可视化方式（CSS/SVG/HTML）
4. **模拟真实**：用代码模拟文章内容所描绘的真实场景

## 领域模块

| 领域 | 状态 | 说明 |
|------|------|------|
| [编程与开发](#编程与开发) | ✅ 完整 | 命令行、代码、Git、API、调试 |
| [AI 与机器学习](#ai-与机器学习) | ✅ 完整 | 对话、模型、训练、推理 |
| [产品与设计](#产品与设计) | 🔲 占位 | UI、原型、用户流程 |
| [商业与金融](#商业与金融) | 🔲 占位 | 图表、KPI、财务 |
| [科学与工程](#科学与工程) | 🔲 占位 | 实验、公式、架构 |
| [生活与日常](#生活与日常) | 🔲 占位 | 场景、对话、故事 |

---

## 编程与开发

### 命令行/终端

**适用情况**：文章描述命令行、终端、CLI、Shell 脚本

**CSS 示例**：

```css
.terminal {
  background: #1E1E1E;
  border-radius: 18px;
  overflow: hidden;
}
.terminal-header {
  background: #333;
  padding: 14px 22px;
  display: flex;
  align-items: center;
  gap: 12px;
}
.terminal-dot {
  width: 18px;
  height: 18px;
  border-radius: 50%;
}
.terminal-dot.r { background: #FF5F56; }
.terminal-dot.y { background: #FFBD2E; }
.terminal-dot.g { background: #27C93F; }
.terminal-body {
  padding: 22px 26px;
  font-family: 'JetBrains Mono', monospace;
  font-size: 28px;
  line-height: 1.7;
  color: #DDD;
}
.terminal-body .ps { color: #7FB069; }
.terminal-body .ok { color: #7FB069; font-weight: 700; }
.terminal-body .err { color: #FF5F56; }
.terminal-body .warn { color: #FFBD2E; }
```

**HTML 示例**：

```html
<div class="terminal">
  <div class="terminal-header">
    <span class="terminal-dot r"></span>
    <span class="terminal-dot y"></span>
    <span class="terminal-dot g"></span>
    <span class="terminal-title">~/project · bash</span>
  </div>
  <div class="terminal-body">
    <div><span class="ps">$</span> npm install express</div>
    <div><span class="ok">✓</span> added 57 packages</div>
    <div><span class="ps">$</span> npm run build</div>
    <div><span class="err">✗</span> Build failed: syntax error</div>
    <div><span class="ps">$</span> npm start</div>
    <div><span class="ok">✓</span> Server running on port 3000</div>
  </div>
</div>
```

**关键点**：
- 三点圆钮（红、黄、绿）
- 等宽字体（JetBrains Mono）
- 绿色提示符（$）和绿色成功标记（✓）
- 红色错误标记（✗）、黄色警告标记（⚠）

### 代码块

**适用情况**：文章描述代码、配置、API、语法

**CSS 示例**：

```css
.code-block {
  background: #1E1E1E;
  border-radius: 12px;
  padding: 20px;
  font-family: 'JetBrains Mono', monospace;
  font-size: 24px;
  line-height: 1.6;
  color: #D4D4D4;
  overflow-x: auto;
}
.code-block .keyword { color: #569CD6; }
.code-block .string { color: #CE9178; }
.code-block .comment { color: #6A9955; }
.code-block .function { color: #DCDCAA; }
.code-block .number { color: #B5CEA8; }
.code-block .type { color: #4EC9B0; }
```

**HTML 示例**：

```html
<div class="code-block">
  <span class="keyword">const</span> response = <span class="keyword">await</span> <span class="function">fetch</span>(<span class="string">'https://api.example.com/data'</span>);<br>
  <span class="keyword">const</span> data = <span class="keyword">await</span> response.<span class="function">json</span>();<br>
  <span class="comment">// 处理数据</span><br>
  console.<span class="function">log</span>(data);
</div>
```

**关键点**：
- 用语法高亮区分不同类型代码
- 用等宽字体保持代码对齐
- 用深色背景模拟代码编辑器

### Git 流程

**适用情况**：文章描述 Git 操作、分支、合并、PR

**CSS 示例**：

```css
.git-flow {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.git-branch {
  display: flex;
  align-items: center;
  gap: 12px;
}
.git-branch-name {
  background: #F0F4F9;
  border: 2px solid #58A6FF;
  border-radius: 8px;
  padding: 8px 16px;
  font-family: 'JetBrains Mono', monospace;
  font-size: 24px;
  color: #58A6FF;
}
.git-commit {
  display: flex;
  align-items: center;
  gap: 12px;
}
.git-commit-dot {
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: #39D353;
}
.git-commit-msg {
  font-size: 24px;
  color: #2A2A2A;
}
.git-arrow {
  width: 0;
  height: 0;
  border-left: 8px solid #58A6FF;
  border-top: 6px solid transparent;
  border-bottom: 6px solid transparent;
  margin-left: 24px;
}
```

**HTML 示例**：

```html
<div class="git-flow">
  <div class="git-branch">
    <div class="git-branch-name">main</div>
    <div class="git-commit">
      <div class="git-commit-dot"></div>
      <div class="git-commit-msg">Initial commit</div>
    </div>
  </div>
  <div class="git-arrow"></div>
  <div class="git-branch">
    <div class="git-branch-name">feature/auth</div>
    <div class="git-commit">
      <div class="git-commit-dot"></div>
      <div class="git-commit-msg">Add login page</div>
    </div>
  </div>
</div>
```

**关键点**：
- 用颜色区分分支（main 蓝色，feature 绿色）
- 用圆点表示 commit
- 用箭头表示流向

### API 调用

**适用情况**：文章描述 API 请求、响应、RESTful、GraphQL

**CSS 示例**：

```css
.api-call {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.api-method {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 8px 16px;
  border-radius: 8px;
  font-family: 'JetBrains Mono', monospace;
  font-size: 24px;
  font-weight: 700;
}
.api-method.get { background: #E3F2FD; color: #1976D2; }
.api-method.post { background: #E8F5E9; color: #388E3C; }
.api-method.put { background: #FFF3E0; color: #F57C00; }
.api-method.delete { background: #FFEBEE; color: #D32F2F; }
.api-url {
  font-family: 'JetBrains Mono', monospace;
  font-size: 24px;
  color: #666;
}
.api-response {
  background: #F5F5F5;
  border-radius: 8px;
  padding: 16px;
  font-family: 'JetBrains Mono', monospace;
  font-size: 22px;
  color: #2A2A2A;
}
```

**HTML 示例**：

```html
<div class="api-call">
  <div>
    <span class="api-method get">GET</span>
    <span class="api-url">/api/users/123</span>
  </div>
  <div class="api-response">
    { "id": 123, "name": "John", "email": "john@example.com" }
  </div>
</div>
```

**关键点**：
- 用颜色区分 HTTP 方法（GET 蓝色、POST 绿色、PUT 橙色、DELETE 红色）
- 用等宽字体显示 URL 和响应
- 用圆角框包裹响应内容

### 调试/错误

**适用情况**：文章描述调试、错误、异常、堆栈跟踪

**CSS 示例**：

```css
.error-block {
  background: #FFEBEE;
  border-left: 6px solid #D32F2F;
  border-radius: 0 12px 12px 0;
  padding: 20px;
}
.error-title {
  font-size: 28px;
  font-weight: 700;
  color: #D32F2F;
  margin-bottom: 12px;
}
.error-message {
  font-family: 'JetBrains Mono', monospace;
  font-size: 24px;
  color: #2A2A2A;
  line-height: 1.6;
}
.error-stack {
  font-family: 'JetBrains Mono', monospace;
  font-size: 20px;
  color: #666;
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid #FFCDD2;
}
```

**HTML 示例**：

```html
<div class="error-block">
  <div class="error-title">TypeError: Cannot read property 'map' of undefined</div>
  <div class="error-message">
    at UserList (src/components/UserList.js:15:23)<br>
    at renderWithHooks (react-dom.development.js:14985:18)
  </div>
  <div class="error-stack">
    Stack trace (12 frames)<br>
    ...click to expand...
  </div>
</div>
```

**关键点**：
- 用红色边框和背景表示错误
- 用等宽字体显示错误信息和堆栈
- 用分隔线区分错误消息和堆栈跟踪

---

## AI 与机器学习

### 对话/聊天

**适用情况**：文章描述 AI 对话、聊天机器人、消息交互

**CSS 示例**：

```css
.chat {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.bubble {
  border-radius: 16px;
  padding: 12px 18px;
  font-size: 26px;
  line-height: 1.4;
  max-width: 78%;
  position: relative;
}
.bubble.user {
  background: #95D6F4;
  color: #2A2A2A;
  align-self: flex-end;
  border-bottom-right-radius: 4px;
}
.bubble.assistant {
  background: #F1F1F1;
  color: #2A2A2A;
  align-self: flex-start;
  border-bottom-left-radius: 4px;
}
.bubble.system {
  background: #E8F5E9;
  color: #2A2A2A;
  align-self: center;
  font-style: italic;
  font-size: 22px;
}
.bubble .who {
  font-size: 20px;
  color: #666;
  margin-bottom: 4px;
  font-weight: 700;
}
.bubble .timestamp {
  font-size: 18px;
  color: #999;
  margin-top: 4px;
  text-align: right;
}
```

**HTML 示例**：

```html
<div class="chat">
  <div class="bubble user">
    <div class="who">用户</div>
    帮我解释一下什么是机器学习
  </div>
  <div class="bubble assistant">
    <div class="who">AI</div>
    机器学习是人工智能的一个分支，它让计算机能够从数据中学习，而不需要明确编程。
  </div>
  <div class="bubble user">
    <div class="who">用户</div>
    能举个例子吗？
  </div>
  <div class="bubble assistant">
    <div class="who">AI</div>
    当然！比如垃圾邮件过滤器，它通过学习大量邮件数据，学会识别哪些是垃圾邮件。
  </div>
</div>
```

**关键点**：
- 用户消息右对齐，AI 消息左对齐
- 用颜色区分用户和 AI
- 用时间戳表示消息顺序

### 模型架构

**适用情况**：文章描述神经网络、模型结构、层、参数

**CSS 示例**：

```css
.model-arch {
  display: flex;
  flex-direction: column;
  gap: 16px;
  align-items: center;
}
.model-layer {
  background: #E3F2FD;
  border: 2px solid #1976D2;
  border-radius: 12px;
  padding: 16px 24px;
  text-align: center;
  min-width: 200px;
}
.model-layer.input { background: #E8F5E9; border-color: #388E3C; }
.model-layer.hidden { background: #FFF3E0; border-color: #F57C00; }
.model-layer.output { background: #F3E5F5; border-color: #7B1FA2; }
.model-layer-name {
  font-size: 24px;
  font-weight: 700;
  color: #2A2A2A;
}
.model-layer-size {
  font-size: 20px;
  color: #666;
  margin-top: 4px;
}
.model-arrow {
  width: 0;
  height: 0;
  border-left: 8px solid transparent;
  border-right: 8px solid transparent;
  border-top: 12px solid #1976D2;
}
```

**HTML 示例**：

```html
<div class="model-arch">
  <div class="model-layer input">
    <div class="model-layer-name">Input</div>
    <div class="model-layer-size">784 neurons</div>
  </div>
  <div class="model-arrow"></div>
  <div class="model-layer hidden">
    <div class="model-layer-name">Hidden 1</div>
    <div class="model-layer-size">128 neurons</div>
  </div>
  <div class="model-arrow"></div>
  <div class="model-layer hidden">
    <div class="model-layer-name">Hidden 2</div>
    <div class="model-layer-size">64 neurons</div>
  </div>
  <div class="model-arrow"></div>
  <div class="model-layer output">
    <div class="model-layer-name">Output</div>
    <div class="model-layer-size">10 neurons</div>
  </div>
</div>
```

**关键点**：
- 用颜色区分层类型（输入绿色、隐藏橙色、输出紫色）
- 用箭头表示数据流向
- 显示层名称和参数数量

### 训练过程

**适用情况**：文章描述训练、损失、准确率、epoch

**CSS 示例**：

```css
.training-progress {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.epoch {
  display: flex;
  align-items: center;
  gap: 16px;
}
.epoch-number {
  font-family: 'JetBrains Mono', monospace;
  font-size: 24px;
  color: #666;
  width: 80px;
}
.epoch-bar {
  flex: 1;
  height: 32px;
  background: #E5E5EA;
  border-radius: 16px;
  overflow: hidden;
}
.epoch-bar-fill {
  height: 100%;
  background: linear-gradient(90deg, #4CAF50, #8BC34A);
  border-radius: 16px;
  transition: width 0.3s ease;
}
.epoch-metrics {
  display: flex;
  gap: 16px;
  font-size: 22px;
}
.epoch-metrics .loss { color: #D32F2F; }
.epoch-metrics .accuracy { color: #388E3C; }
```

**HTML 示例**：

```html
<div class="training-progress">
  <div class="epoch">
    <div class="epoch-number">Epoch 1</div>
    <div class="epoch-bar">
      <div class="epoch-bar-fill" style="width: 25%"></div>
    </div>
    <div class="epoch-metrics">
      <span class="loss">Loss: 2.3</span>
      <span class="accuracy">Acc: 45%</span>
    </div>
  </div>
  <div class="epoch">
    <div class="epoch-number">Epoch 10</div>
    <div class="epoch-bar">
      <div class="epoch-bar-fill" style="width: 75%"></div>
    </div>
    <div class="epoch-metrics">
      <span class="loss">Loss: 0.8</span>
      <span class="accuracy">Acc: 82%</span>
    </div>
  </div>
  <div class="epoch">
    <div class="epoch-number">Epoch 50</div>
    <div class="epoch-bar">
      <div class="epoch-bar-fill" style="width: 95%"></div>
    </div>
    <div class="epoch-metrics">
      <span class="loss">Loss: 0.1</span>
      <span class="accuracy">Acc: 97%</span>
    </div>
  </div>
</div>
```

**关键点**：
- 用进度条表示训练进度
- 用颜色区分损失（红色）和准确率（绿色）
- 显示 epoch 编号和指标

### 推理流程

**适用情况**：文章描述推理、预测、输入输出

**CSS 示例**：

```css
.inference-flow {
  display: flex;
  align-items: center;
  gap: 20px;
}
.inference-input {
  background: #E3F2FD;
  border: 2px solid #1976D2;
  border-radius: 12px;
  padding: 20px;
  text-align: center;
}
.inference-model {
  background: #F3E5F5;
  border: 2px solid #7B1FA2;
  border-radius: 50%;
  width: 120px;
  height: 120px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24px;
  font-weight: 700;
  color: #7B1FA2;
}
.inference-output {
  background: #E8F5E9;
  border: 2px solid #388E3C;
  border-radius: 12px;
  padding: 20px;
  text-align: center;
}
.inference-arrow {
  width: 0;
  height: 0;
  border-left: 12px solid #666;
  border-top: 8px solid transparent;
  border-bottom: 8px solid transparent;
}
```

**HTML 示例**：

```html
<div class="inference-flow">
  <div class="inference-input">
    <div>Input</div>
    <div style="font-size: 48px;">🐱</div>
    <div>cat.jpg</div>
  </div>
  <div class="inference-arrow"></div>
  <div class="inference-model">CNN</div>
  <div class="inference-arrow"></div>
  <div class="inference-output">
    <div>Output</div>
    <div style="font-size: 36px; font-weight: 700;">cat: 95%</div>
    <div>dog: 3%</div>
    <div>bird: 2%</div>
  </div>
</div>
```

**关键点**：
- 用圆形表示模型
- 用箭头表示数据流向
- 显示输入、模型、输出

---

## 产品与设计

🔲 **占位** — 待补充

UI 原型、用户流程、线框图、设计稿等可视化方式。

---

## 商业与金融

🔲 **占位** — 待补充

图表、KPI 仪表盘、财务报表、市场分析等可视化方式。

---

## 科学与工程

🔲 **占位** — 待补充

实验流程、公式推导、架构图、流程图等可视化方式。

---

## 生活与日常

🔲 **占位** — 待补充

场景模拟、对话气泡、故事叙述、日常场景等可视化方式。

---

## 局部组件与主题色 Token 搭配（遵循统一暖纸骨架）

> **硬规则**：自 `v0.4.0` 起，所有卡片必须共用 [`references/design-system.md`](design-system.md) 与 [`templates/base-tokens.css`](../templates/base-tokens.css) 的暖纸点阵骨架。
> 文中深色背景（如 `.terminal-frame` / `.code-frame`）**仅作为卡片内部局部组件**，**严禁**把整套卡片底色改成暗黑或霓虹风。

| 主题方向 | 推荐 `data-theme` | 主强调色 `--accent` | 常见局部视觉组件 |
|---|---|---|---|
| 编程与开发 / 网络协议 / SSE | `ocean` | `#2E7EB3` | `.terminal-frame`、`.code-frame`、API 时序流程、Git 分支图 |
| AI 与大模型 / Agent | `plum` | `#7A5BA6` | 对话气泡、推理链路、局部 AIGC 概念小插画 |
| 开源工具 / 性能优化 / 科普 | `forest` | `#3F8A63` | 指标进度条、对比双栏、流程箭头盒链 |
| 商业复盘 / 生活日常 / 读书 | `amber` | `#C97A2B` | 清单卡片、时间轴、局部简笔画插画 |
| 通用干货 / 吐槽 / 避坑 | `coral`（默认） | `#E25E4E` | 金句框 `.quote-box`、红绿避坑对比卡 |
| 架构评审 / 制度规范 / 报告 | `slate` | `#455A6B` | 结构化矩阵、精简数据卡、分层架构框 |

### 局部组件字号提醒（1080×1440 基准）

本文早期示例 CSS 中的 `18px–22px` 在手机端偏小，实际生成 `cards.html` 时请按以下可读线调整：

- 正文 / 对话气泡主文字：**≥ 32px**
- 流程图节点 / 清单项 / 对比项文字：**28–32px**
- 代码块 / 终端文字：**24–26px**（并加 `white-space: pre-wrap; overflow-wrap: break-word;`）
- 辅助标签 / 时间戳 / 图注：**≥ 24px**

---

## 使用指南

### 1. 选择领域

根据文章内容选择对应的领域模块：
- 编程与开发 → 命令行、代码、Git、API、调试
- AI 与机器学习 → 对话、模型、训练、推理
- 产品与设计 → 🔲 占位
- 商业与金融 → 🔲 占位
- 科学与工程 → 🔲 占位
- 生活与日常 → 🔲 占位

### 2. 选择主题色 Token

根据文章类型从上方表格选择 `data-theme`（保持整体暖纸骨架不变）。

### 3. 组合使用

可以组合使用多种可视化方式：
- 对话 + 命令行 → 聊天气泡 + 终端窗口
- 流程 + 对比 → 流程图 + 双 panel 对比
- 数据 + 场景 → 图表 + 场景模拟

### 4. 保持一致性与对称性

同一张卡片内保持一致性：
- 使用相同的颜色方案
- 使用相同的字体
- 使用相同的圆角大小
- 使用相同的阴影效果
- **时序 / 方向示意对称性**：绘制请求与推送的双向流向示意（例如浏览器 `→` 服务端 / 浏览器 `←` 服务端）时，建议将两行箭头放在同一垂直中轴线上（如使用三列 CSS Grid `grid-template-columns: 1fr auto 1fr`），避免箭头左右错位影响扫读。

---

## 扩展领域

当需要添加新领域时：

1. 在 `领域模块` 表格中添加新行
2. 创建新的章节，包含：
   - 适用情况说明
   - CSS 示例
   - HTML 示例
   - 关键点
3. 更新 `使用指南` 中的选择列表

**占位领域标记**：
- 🔲 占位 — 待补充
- ✅ 完整 — 已完成
- 🚧 进行中 — 部分完成
