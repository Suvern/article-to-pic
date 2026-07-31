# Step 3 — 分镜设计（写到 outline.md）

## 目标

根据 `analysis.md` 设计 N 张卡片的内容布局，每张卡明确：
- 内容来源（来自哪段 segment）
- 排版位置（sparse / balanced / dense / list / comparison / flow / **text-image-mix**）
- 必出素材（插图 / 表情 / 截图）
- 视觉重心

**输入**：`segments.md` + `analysis.md`
**输出**：`outline.md`，**末尾必须含 schematic-gate 表**（闸门 A）

## 默认卡数

根据文章长度选择合适的卡数（3-10 张）：

| 原文字数 | 卡数 | 策略 |
|----------|------|------|
| <300 | 3-4 | 精简方案，每卡一个核心点 |
| 300-800 | 5 | 短篇方案，原文保留率近 100% |
| 800-2000 | 6 | 标准方案 |
| 2000-3500 | 8-9 | 长文方案 |
| >3500 | 10 | 超长文方案，或拆两篇 |

**平台调整**：
- 抖音 douyin：在上述基础上 +1 张（高度 1920 可承载更多内容）
- 朋友圈 circle（1:1）：在上述基础上 -1 张（正方形可承载字数少）

**永远第 1 张是封面，最后 1 张是结尾互动。**

**告知用户**：当文章较短（<800 字）时，应在 outline.md 中告知用户"原文较短，采用 N 卡精简方案"。

## 原文保留率

| 原文总字数 | 卡数 | 每卡保留字数 | 总正文字数 |
|---|---|---|---|
| <300 | 3-4 | ~100 | ≤400 |
| 300-800 | 5 | ~160 | ≤800 |
| 800-2000 | 6 | 200-280 | 1200-1680 |
| 2000-3500 | 8-9 | 220-300 | 1760-2700 |
| >3500 | 拆两篇 | — | 单篇 ≤2000 |

**根据文章长度选择合适的卡数，不靠缩字号塞进去。**

## 卡片类型

| 类型 | 占比 | 任务 |
|---|---|---|
| 封面（cover）| 1 | 钩子 + 视觉冲击，1 个核心情绪 |
| 故事开头（opener）| 1（可选）| 引子：场景/背景/前置情绪 |
| 内容（content）| N-2 | 核心信息，每张 1 个观点/数据/清单 |
| 结尾（ending）| 1 | CTA + 互动 |

## 布局类型

| layout | 描述 | 何时用 |
|---|---|---|
| `sparse` | 大留白 + 单焦点 | 封面 / 结尾 / 大字金句 |
| `balanced` | 文字 + 小图 上下分布 | opener / 普通内容 |
| `dense` | 多段密集排版 | 干货清单 / 信息密集 |
| `list` | 编号列表 | 步骤 / 要点 |
| `comparison` | 左右 panel 对比 | A vs B |
| `flow` | 流程箭头盒链 | 步骤链 / 思维流 |
| `mindmap` | 中心 + 分支 | 概念扩展 |
| **`text-image-mix`** | **左半屏文字 + 右半屏图（横向 flex）** | **原文 + 配图混合排版（v0.2 新增）** |

## 示意图设计原则

**核心原则**：agent 应该理解文章内容的语义，选择最合适的方式来可视化，而不是固定用某一种方式。

### 语义理解优先

不要一开始就想到"用什么 CSS 组件"，而是先问自己：**这段文字在描述什么场景？**

- **描述对话/聊天** → 用 CSS 模拟对话气泡、聊天气泡、对话框
- **描述命令行/终端** → 用 CSS 模拟终端窗口（三点圆钮 + 等宽字体）
- **描述流程/步骤** → 用 CSS 模拟流程图（箭头 + 步骤框）
- **描述对比/选择** → 用 CSS 模拟双 panel 对比
- **描述代码/配置** → 用 CSS 模拟代码块（语法高亮）
- **描述数据/统计** → 用 CSS 模拟图表（柱状图、饼图、进度条）
- **描述场景/故事** → 用 CSS 模拟场景（背景 + 元素 + 人物）

### 示例：对话场景

如果文章描述了一个对话场景（如"我发出指令 A，agent 回复 B，我发出指令 C，agent 在 B 下面新增话题回复 D"），应该用 CSS 模拟对话气泡：

```css
.chat-bubble {
  background: #f0f0f0;
  border-radius: 12px;
  padding: 12px 16px;
  margin: 8px 0;
  max-width: 80%;
}
.chat-bubble.user {
  background: #007AFF;
  color: white;
  margin-left: auto;
}
.chat-bubble.agent {
  background: #E5E5EA;
  color: black;
  margin-right: auto;
}
.chat-bubble.nested {
  margin-left: 40px;
  border-left: 3px solid #FF3B30;
}
```

### 示例：命令行场景

如果文章描述了一个命令行场景（如"用 gh 命令 fork 仓库、拉代码、修复、Commit、提 PR"），应该用 CSS 模拟终端窗口：

```css
.terminal {
  background: #1E1E1E;
  border-radius: 8px;
  padding: 16px;
  font-family: 'Courier New', monospace;
  color: #00FF00;
}
.terminal-header {
  background: #333;
  border-radius: 8px 8px 0 0;
  padding: 8px 12px;
}
.terminal-dot {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  display: inline-block;
}
```

### 示例：流程图场景

如果文章描述了一个流程图场景（如"用户注册 → 邮箱验证 → 填写资料 → 完成注册"），应该用 CSS 模拟流程图：

```css
.flow {
  display: flex;
  align-items: center;
  gap: 16px;
}
.flow-step {
  background: #007AFF;
  color: white;
  padding: 12px 16px;
  border-radius: 8px;
  text-align: center;
}
.flow-arrow {
  width: 0;
  height: 0;
  border-top: 8px solid transparent;
  border-bottom: 8px solid transparent;
  border-left: 12px solid #007AFF;
}
```

### 关键点

1. **语义理解优先**：先理解文章内容在描述什么，再选择可视化方式
2. **CSS 模拟真实场景**：用 CSS 模拟文章内容所描绘的真实场景
3. **不要固定用某一种方式**：根据文章内容选择最合适的可视化方式
4. **保持简洁**：示意图应该简洁明了，不要过于复杂

## 每张卡片必须填写

```markdown
### NN 类型（layout）— 来源 S<n>
- **内容**：<原文摘录或改写>
- **视觉重心**：<图 / 标题 / 数据>
- **必出素材**：<logo / 截图 / 表情包 / 流程图>
- **备注**：<字号、颜色、特殊样式>
```

**必须标注来源段号**（S<n>），便于闸门 A 校验图点与段的对应。

## 分镜模板（默认 6 张）

### 01 封面（sparse）
- 一句话钩子 + 一张大图 + 副标 + 行动语
- 图片：AI 插画（无文字）+ HTML 叠加中文标题
- 或：真实 logo + 表情包 + HTML 标题

### 02 opener（balanced）
- 第一段原文（删减到 200-300 字内）
- 段头 emoji 或小图
- 金句加 quote 框

### 03-05 内容卡
- 每张 1 个核心要点
- 配 1 个示意图（流程图 / 对比图 / 清单 / 截图 / mix 混合版）
- 文字保持原文 50-80%

### 06 结尾（sparse）
- 大字总结（根据文章内容生成，不要用固定模板）
- 真实截图/截图位（如果有）
- **互动问句（hook）**：生成 2-3 个推荐方案，让用户选择，不要私自帮用户做决定

**结尾 hook 生成规则**：
1. 根据文章主题生成 2-3 个开放式问题
2. 每个问题应该引发读者思考或讨论
3. 不要用固定模板（如"评论区聊聊"）
4. 不要用反问句（如"你敢让 agent 直接动上游仓库吗？"）
5. 不要替用户做决定（如"你应该试试这个功能"）

**示例**：
- ✅ "你认为 AI Agent 的边界应该划在哪里？"
- ✅ "如果你是作者，你会选择方案 A 还是方案 B？"
- ✅ "你遇到过类似的 bug 吗？是怎么解决的？"
- ❌ "你敢让 agent 直接动上游仓库吗？"（反问句，替用户做决定）
- ❌ "评论区聊聊"（固定模板）
- ❌ "你应该试试这个功能"（替用户做决定）

## 视觉机会分配

按"原文密度 vs 配图密度"原则：

| 卡号 | 文字 | 配图 |
|---|---|---|
| 1 封面 | 短（标题+副标）| 满图（AI 插画或素材叠合）|
| 2 opener | 中（原文 200 字）| 小图（emoji 流程或小 logo）|
| 3-5 内容 | 中-长（300-500 字）| 1 张流程图/对比图/真截图/`text-image-mix`|
| 6 结尾 | 短（大字）| 1 张总结图 + 真截图（如果有）|

## text-image-mix 布局规则（v0.2 新增）

**何时用**：

- 某段原文 > 250 字，但有重要配图，单卡装不下纯文字版
- 用户明确要求"这一段要原文 + 配图同时展示"
- 该段一句话金句 + 一张截图并列

**何时不该用**：

- 文字 > 400 字（仍会溢出）→ 改用纯文字卡，配图移到下一张
- 配图是纯装饰（无信息密度）→ 改用 sparse 布局

**CSS 模板**（见 `html-template.md`）：

```html
<div class="card mix">
  <div class="mix-text"><div class="body-text">…</div></div>
  <div class="mix-image"><img src="assets/illust.png"></div>
</div>
```

## 不要做的事

- ❌ 不要 6 张图全是示意图（用户看到的是密密麻麻的方块）
- ❌ 不要把所有原文都堆进去（图文笔记 = 提纯，不是搬运）
- ❌ 不要每张都换风格（小红书读者期待整体一致）
- ❌ 不要超过 9 张（阅读疲劳）
- ❌ 不要把代码块原样放进去（要么截图要么删）

## 闸门 A — 示意图点表确认（必做！）

Step 3 完成 outline 大纲后，**必须**在 `outline.md` 末尾追加 schematic-gate 表，模板见 [`templates/schematic-gate.md.tmpl`](../templates/schematic-gate.md.tmpl)。

表格列：`# / 段号 / 段名 / 图类型 / 生成方式 / 文件位置 / 字数预算 / 用户回填`

**硬规则**：

1. 总图点 ≤ 卡数 − 1（封面不算图点）
2. 单卡最多 1 个图点（除非 `text-image-mix`）
3. 带 Chinese label 的图 → 必须走 CSS/SVG，不能 AI 生
4. AI 生图的 prompt 必须含 `no text, no letters, no words`

**用户回填方式**：

- `ok` — 按方案
- `del` — 删该图点（卡变纯文字）
- `change→X` — 改用 X 方案
- `keep-text-only` — 该段只保留文字

**闸门流程**：

```
Step 3 outline 大纲完成
  ↓
自动生成 schematic-gate 表（填好 # / 段号 / 段名 / 图类型 / 生成方式 / 文件位置 / 字数预算）
  ↓
【暂停】把 outline.md（含 schematic-gate 表）给用户
  ↓
用户逐行回填"用户回填"列
  ↓
主 Claude 把确认结果回填到 segments.md 的"配图建议"字段
  ↓
进入 Step 4 写 HTML
```

**所有未确认的图点禁止写进 HTML**。回 `del` 的图点绝不能出现在 cards.html。

## Step 3 输出

写到 `<work-dir>/outline.md`，结构：

```markdown
# Outline — <主题>

Strategy: A / B / C
Style: <style> · Palette: <palette> · <平台尺寸 如 1080×1440>

## 视觉锚（共用）
<角色 / 色调 / 字体 / 装饰元素>

## 卡片清单

### 01 封面（sparse）— 来源 S0(自拟)
- ...

### 02 opener（balanced）— 来源 S1
- ...
...
### 06 结尾（sparse）— 来源 S<n-1>
- ...

---

## 待确认示意图点（闸门 A）

<按 schematic-gate.md.tmpl 填写>
```

**完成 outline 后立即暂停**，等用户回填闸门 A 表再进 Step 4。