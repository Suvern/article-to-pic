# 视觉化指导 — 如何用代码绘制「真图解」（v0.5.1）

## 核心原则：真图解 vs 彩底文字框

**语义理解优先**：不要把 3 个 `div` 写满句子并排摆就算画图！先问：**这段内容在描述什么物理对象、状态变化、数量区间或因果分叉？**

| ❌ 假图解（彩底文字框） | ✅ 真图解（一眼扫懂结构） |
|---|---|
| 3 个带圆角背景的文字框并排写满解释 | 用 `<svg>` 画出浏览器轮廓、服务器机柜、断线闪电、双向弧形数据包轨迹 |
| 用文字写「140–170°C 是黄金焦香区」 | 用 `<svg>` 画横向三区间温度计（水煮 / 黄金焦香 / 过火），标出刻度与指针 |
| 用一堆 `<li>` 写化学反应机理 | 用 `<svg>` 画六边形还原糖 + 氨基酸 → 烧瓶反应 → 焦香分子 |
| 用 Emoji `✅ / ❌ / 🔄` 或裸字符 `✓ / ✕` 当主图标 | 用 `node scripts/icons.js` 提取 **Phosphor Icons `duotone` 双色 SVG** |

### 强制禁用、节制原则与图标来源（v0.5.1）

- **严禁** 把 Emoji 或裸字符 `✓ / ✕ / 🔄` 当卡片主图标（`validate-html.js` 会触发 warning）。
- **SVG 节制原则（图负责看懂结构，字负责讲透道理）**：
  - 每张内容卡 **1 个主视觉锚点**（SVG 真图解 / 代码对比 / 温度计 / 反应链 / 九宫格 / VS 对比）+ **最多 1–3 个辅助语义图标**。
  - **禁止** 给每个胶囊标签、每个小标题、每个底部结论栏都机械塞图标。
  - 锯齿印章（`.stamp-badge`）与贴纸胶带（`.tape-strip`）整组卡片 **最多 1–2 处**（例如仅封面 + 1 张核心干货卡）。
  - 非矩阵卡（未标 `.icon-grid` / `.food-grid` 等矩阵容器）单卡 `<svg>` **> 5** 会触发「图标偏密」warning。
- **优先** 使用零依赖 CLI `scripts/icons.js`（离线内置 **1,526 枚** Phosphor Icons `duotone` 双色图标，MIT；支持中英文别名检索与 6 套 `data-theme` 自动换肤）：

```bash
node scripts/icons.js list --category tech
node scripts/icons.js search 服务器
node scripts/icons.js search 温度计
node scripts/icons.js get hard-drives --size 48 --inline
node scripts/icons.js get check-circle --size 32 --inline --class is-good
# 如需其它开源图标库（lucide / tabler / mdi 等 200,000+）：
node scripts/icons.js fetch lucide:flame --out <work-dir>/html/assets/icons
```

## 4 类可直接抄改的纯代码 SVG 图解蓝本

> 以下蓝本全部复用 `templates/base-tokens.css` 的 `--accent`、`--accent-soft`、`--accent-border`、`--secondary`、`--ink` 等 token，切换任意 `data-theme` 自动换肤，零 AI 生图、100% 矢量锐利。

### 蓝本 1：设备 / 链路场景图（浏览器 ↔ 服务器 / 断线重连）

适用：HTTP/SSE/WebSocket 协议、微服务调用、缓存穿透、断线重连、消息队列。

```html
<div class="diagram-frame is-tint">
  <svg viewBox="0 0 860 280" role="img" aria-label="断线重连链路示意图">
    <!-- 浏览器窗口轮廓 -->
    <rect x="24" y="56" width="210" height="156" rx="18" fill="var(--paper-elevated)" stroke="var(--ink)" stroke-width="4"/>
    <rect x="24" y="56" width="210" height="36" rx="18" fill="var(--accent-soft)"/>
    <rect x="24" y="78" width="210" height="14" fill="var(--accent-soft)"/>
    <circle cx="50" cy="74" r="6" fill="#FF5F56"/>
    <circle cx="70" cy="74" r="6" fill="#FFBD2E"/>
    <circle cx="90" cy="74" r="6" fill="#27C93F"/>
    <text x="129" y="138" text-anchor="middle" font-size="24" font-weight="800" fill="var(--ink)">浏览器</text>
    <rect x="54" y="158" width="150" height="22" rx="11" fill="var(--accent-soft)"/>
    <rect x="54" y="158" width="90" height="22" rx="11" fill="var(--accent)"/>
    <text x="129" y="246" text-anchor="middle" font-size="22" font-weight="700" fill="var(--accent-text)">已收 60%</text>

    <!-- 服务器机柜轮廓 -->
    <rect x="626" y="48" width="210" height="172" rx="18" fill="var(--paper-elevated)" stroke="var(--ink)" stroke-width="4"/>
    <rect x="652" y="74" width="158" height="36" rx="8" fill="var(--secondary-soft)" stroke="var(--secondary)" stroke-width="2.5"/>
    <circle cx="678" cy="92" r="6" fill="var(--secondary)"/>
    <rect x="698" y="88" width="92" height="8" rx="4" fill="var(--secondary)" opacity="0.5"/>
    <rect x="652" y="122" width="158" height="36" rx="8" fill="var(--secondary-soft)" stroke="var(--secondary)" stroke-width="2.5"/>
    <circle cx="678" cy="140" r="6" fill="var(--secondary)"/>
    <rect x="698" y="136" width="92" height="8" rx="4" fill="var(--secondary)" opacity="0.5"/>
    <text x="731" y="196" text-anchor="middle" font-size="22" font-weight="800" fill="var(--ink)">服务端 · 任务 #42</text>

    <!-- 断线闪电（中段） -->
    <line x1="250" y1="134" x2="395" y2="134" stroke="var(--border-strong)" stroke-width="4" stroke-dasharray="10 10"/>
    <line x1="465" y1="134" x2="610" y2="134" stroke="var(--border-strong)" stroke-width="4" stroke-dasharray="10 10"/>
    <circle cx="430" cy="134" r="28" fill="#FDECEB" stroke="#C9463B" stroke-width="3"/>
    <path d="M434 114 L417 136 H430 L426 154 L443 132 H430 Z" fill="#C9463B"/>

    <!-- 上弧线：Last-Event-ID 重连请求 -->
    <path d="M244 80 Q430 6 616 80" fill="none" stroke="var(--accent)" stroke-width="4.5" stroke-linecap="round"/>
    <polygon points="622,82 602,84 610,67" fill="var(--accent)"/>
    <rect x="306" y="16" width="248" height="38" rx="19" fill="var(--accent)"/>
    <text x="430" y="42" text-anchor="middle" font-size="20" font-weight="700" font-family="var(--font-mono)" fill="#FFFFFF">Last-Event-ID: 7</text>

    <!-- 下弧线：服务端补发 100% -->
    <path d="M616 196 Q430 264 244 196" fill="none" stroke="var(--secondary)" stroke-width="4.5" stroke-linecap="round"/>
    <polygon points="238,194 258,192 250,209" fill="var(--secondary)"/>
    <rect x="330" y="214" width="200" height="38" rx="19" fill="var(--secondary)"/>
    <text x="430" y="240" text-anchor="middle" font-size="20" font-weight="700" fill="#FFFFFF">补发 #8 · 100%</text>
  </svg>
</div>
```

### 蓝本 2：刻度 / 计量图（三区间温度计 / 仪表盘 / 坐标轴）

适用：温度区间、性能阈值、百分比进度、评分分布、时间演化。

```html
<div class="diagram-frame">
  <svg viewBox="0 0 860 220" role="img" aria-label="美拉德反应三区间温度计">
    <!-- 左球体 -->
    <circle cx="88" cy="116" r="46" fill="#E3F0F9" stroke="var(--ink)" stroke-width="4"/>
    <circle cx="88" cy="116" r="28" fill="#5FA3CC"/>
    <!-- 主管底槽 -->
    <rect x="122" y="92" width="696" height="48" rx="24" fill="var(--paper-muted)" stroke="var(--ink)" stroke-width="4"/>
    <!-- 三区间填充 -->
    <rect x="126" y="96" width="210" height="40" rx="20" fill="#7FB5D5"/>
    <rect x="342" y="96" width="256" height="40" fill="var(--accent)"/>
    <rect x="604" y="96" width="210" height="40" rx="20" fill="#8C3B2B"/>
    <!-- 黄金区间括号与标签 -->
    <rect x="342" y="24" width="256" height="40" rx="20" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="2.5"/>
    <text x="470" y="51" text-anchor="middle" font-size="22" font-weight="800" fill="var(--accent-text)">黄金焦香 140–170°C</text>
    <!-- 刻度线与数值 -->
    <line x1="336" y1="86" x2="336" y2="152" stroke="var(--ink)" stroke-width="3.5"/>
    <line x1="600" y1="86" x2="600" y2="152" stroke="var(--ink)" stroke-width="3.5"/>
    <text x="230" y="186" text-anchor="middle" font-size="22" font-weight="700" fill="var(--ink-secondary)">&lt; 100°C 水煮</text>
    <text x="336" y="186" text-anchor="middle" font-size="20" font-family="var(--font-mono)" fill="var(--ink)">140°C</text>
    <text x="600" y="186" text-anchor="middle" font-size="20" font-family="var(--font-mono)" fill="var(--ink)">170°C</text>
    <text x="720" y="186" text-anchor="middle" font-size="22" font-weight="700" fill="#8C3B2B">&gt; 180°C 焦糊</text>
  </svg>
</div>
```

### 蓝本 3：概念 / 科学矢量图（分子六边形 + 反应箭头 / 决策树）

适用：化学反应、生物机制、条件判断树、算法分叉、系统分层。

```html
<!-- 分子六边形反应式 -->
<svg viewBox="0 0 820 180" role="img" aria-label="还原糖加氨基酸反应示意图">
  <polygon points="110,28 164,59 164,121 110,152 56,121 56,59" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="4"/>
  <text x="110" y="98" text-anchor="middle" font-size="22" font-weight="800" fill="var(--accent-text)">还原糖</text>
  <text x="215" y="102" text-anchor="middle" font-size="42" font-weight="900" fill="var(--ink-muted)">+</text>
  <polygon points="320,28 374,59 374,121 320,152 266,121 266,59" fill="var(--secondary-soft)" stroke="var(--secondary)" stroke-width="4"/>
  <text x="320" y="98" text-anchor="middle" font-size="22" font-weight="800" fill="var(--secondary)">氨基酸</text>
  <line x1="404" y1="90" x2="536" y2="90" stroke="var(--ink)" stroke-width="4.5" stroke-linecap="round"/>
  <polygon points="548,90 526,78 526,102" fill="var(--ink)"/>
  <text x="470" y="72" text-anchor="middle" font-size="20" font-weight="700" fill="var(--accent-text)">加热 140–170°C</text>
  <circle cx="676" cy="90" r="62" fill="var(--accent)" opacity="0.16" stroke="var(--accent)" stroke-width="4" stroke-dasharray="10 6"/>
  <text x="676" y="84" text-anchor="middle" font-size="22" font-weight="800" fill="var(--accent-text)">类黑精</text>
  <text x="676" y="114" text-anchor="middle" font-size="20" font-weight="600" fill="var(--ink-secondary)">焦香分子</text>
</svg>
```

### 蓝本 4：贴纸印章 / 斜贴胶带 / 荧光笔圈注

适用：强化视觉重心（「必考」「避坑」「核心」「3 秒懂」），营造暖纸手账活人感。

```html
<div class="diagram-frame" style="position: relative;">
  <span class="tape-strip"></span>
  <div class="stamp-badge">
    <svg viewBox="0 0 120 120" aria-hidden="true">
      <path d="M60,4 L69,16 L84,11 L88,26 L104,26 L102,42 L116,49 L109,63 L116,77 L102,84 L104,100 L88,100 L84,115 L69,110 L60,122 L51,110 L36,115 L32,100 L16,100 L18,84 L4,77 L11,63 L4,49 L18,42 L16,26 L32,26 L36,11 L51,16 Z" fill="var(--accent)"/>
      <circle cx="60" cy="63" r="40" fill="none" stroke="rgba(255,255,255,0.6)" stroke-width="2.5" stroke-dasharray="6 5"/>
    </svg>
    <span class="stamp-badge-text">必考</span>
  </div>
  <!-- 正文中突出核心短语 -->
  <span class="marker-highlight">Last-Event-ID: 7</span>
</div>
```

---

## 既有领域组件参考（CSS/HTML）

以下保留既有领域组件示例；使用时同样须遵循 **正文字号 ≥ 32px、禁用 Emoji 主图标、单卡正文 95–135 字、非矩阵卡 `<svg>` ≤ 5 个**。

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
    <div class="svg-icon-badge" style="margin: 8px auto;"><!-- 由 node scripts/icons.js get image --size 40 --inline 填入 --></div>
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
