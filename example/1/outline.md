# Outline — React 19 新特性速览

Strategy: B 信息密集
Style: notion · Palette: blue+mint+cream · 1080×1440

## 视觉锚（共用）
色调：奶油底 (#F5F0E8) + 蓝色强调 (#A8D8EA) + 珊瑚点缀 (#E8655A) + 薄荷绿卡片 (#B5E5CF)
字体：Noto Sans SC (Google Fonts)
装饰：React logo + 数字 19 + 代码风格 CSS 卡片

## 卡片清单

### 01 封面（sparse）— 来源 S1
- **内容**：大标题"React 19 来了" + 副标"3 个新 Hook，告别 80% 样板代码" + CTA 按钮"速览 5 大特性"
- **视觉重心**：React logo + 数字 19 大图
- **必出素材**：React logo（Wikimedia SVG）
- **备注**：封面用 React 蓝 (#61DAFB) 做主色，数字 19 用珊瑚红

### 02 opener（balanced）— 来源 S1
- **内容**：引言原文（React 19 stable + 新特性 + 升级指南）
- **视觉重心**：标题 + 5 个特性 emoji 预览
- **必出素材**：无（纯文字 + emoji 列表）
- **备注**：引用原文关键句"React 19 正式进入了 stable 状态"

### 03 内容卡-状态管理（comparison）— 来源 S2
- **内容**：useTransition + useActionState 介绍 + 与旧方案对比
- **视觉重心**：CSS 代码风格对比（Before Actions vs With Actions）
- **必出素材**：CSS 模拟代码对比面板
- **备注**：用 CSS panel 做左右对比，绿色标新方案优势

### 04 内容卡-异步资源（content-flow）— 来源 S3
- **内容**：use 关键字支持 Promise + Context + 条件分支使用
- **视觉重心**：CSS 流程图（use Promise → Suspense → 渲染）
- **必出素材**：CSS 流程图
- **备注**：金句"不同于 useContext，use 支持在条件分支中使用"

### 05 list 清单卡（list）— 来源 S4
- **内容**：Form 操作 (useFormStatus) + Ref 直接传 + Context 直接用作标签
- **视觉重心**：3 条精简列表 + 每条配一小段说明
- **必出素材**：无（纯文字清单排版）
- **备注**：每条配 emoji 序号，薄荷绿底色块

### 06 结尾（sparse）— 来源 S5
- **内容**：实战速启命令 + 总结"React 19 是体验升级，不是大改架构" + CTA
- **视觉重心**：居中总结大字 + 底部互动
- **必出素材**：无（纯文字 + CTA）
- **备注**：用引号框做金句，底部加互动问句"你的项目升级 React 19 了吗？"

---

## 待确认示意图点（闸门 A）

以下是 Step 3 自动生成的图点提案。**请逐行回填后才能进 Step 4 写 HTML**。

每行回填方式：
- `ok` — 按方案执行
- `del` — 删除该图点（该卡变纯文字）
- `change→<新方案>` — 改用新方案
- `keep-text-only` — 该段只保留原文，去掉所有视觉元素

| #  | 段号 | 段名     | 图类型       | 生成方式         | 文件位置                | 字数预算 | 用户回填        |
|----|------|----------|--------------|------------------|------------------------|----------|-----------------|
| 1  | S1   | 引言     | React logo+19 大图 | Wikimedia SVG     | cards.html#c1          | 0        |                 |
| 2  | S2   | 状态管理 | 代码对比 A/B | CSS panel         | cards.html#c3          | 80       |                 |
| 3  | S3   | 异步资源 | 流程链       | CSS flow          | cards.html#c4          | 40       |                 |

**图点数量约束**：
- 总图点 ≤ 卡数 − 1（封面不算图点）= 2（3个图点，封面 1 个不算）
- 单卡最多 1 个图点 ✓
- AI 生图点必须 prompt 含 `no text, no letters, no words`（本方案无 AI 生图）
- 带 Chinese label 的流程图/对比图 → 必须走 CSS/SVG ✓
