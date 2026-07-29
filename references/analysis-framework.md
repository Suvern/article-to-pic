# Step 2 — 内容分析（写到 analysis.md）

## 目标

读完 `segments.md`（第 1.5 步产物），输出结构化分析，驱动后续分镜。模板直接拷贝改字段即可。

## 模板

```markdown
# 内容分析 — <一句话主题>

## 基本信息
- **主题**：<一句话>
- **类型**：<吐槽 | 教程 | 避坑 | 种草 | 测评 | 资讯 | 故事>
- **来源**：<URL · 作者 · 发布时间>
- **作者人设**：<影响口吻和角度>

## 核心要点（3-7 条 bullet，每点附段号引用）
1. <第一要点 + 数据/金句>（段号：S2）
2. <第二要点>（段号：S4）
3. ...

## 受众
<年龄/职业/痛点/圈子>

## Hook 潜力
- 标题党候选：<2-3 个>
- 数字锚定：<可量化的数据>
- 圈层梗：<圈内人才懂的词>
- 情绪共鸣：<读者能秒懂的情绪>

## 小红书改造重点
- 文本特点：<短/长/金句多/有数据>
- 适合做的图数量：<2-10，默认 6>
- 风格关键词：<手绘/极简/拼贴/插画>
- 必出素材：<表情包/logo/截图/纯排版>

## 视觉机会图
- 机会 1：<什么视觉元素>（用于卡片 X）
- 机会 2：...
- 机会 3：...

## 推荐方案（自动匹配）
- **策略**：A 故事驱动 / B 信息密集 / C 视觉优先
- **风格**：见 references/card-design.md 的风格表
- **配色**：见 references/card-design.md 的配色表
- **布局**：sparse / balanced / dense / list / comparison / flow / mindmap / quadrant
- **图片数**：<N>
- **预设**：<hand-drawn-edu / knowledge-card / warning / ...>

## Swipe Flow（用户滑图路径，每卡注明关联段号）
1. <卡片 1 任务>（段号：S1-S2）
2. <卡片 2 任务>（段号：S3）
3. ...
N. <卡片 N 任务>（段号：SN）

## 备注
- <任何会影响设计的特殊点>
```

## 策略选择（A/B/C）

| 策略 | 适合 | 结构 |
|---|---|---|
| **A 故事驱动** | 个人吐槽 / 避坑 / 转型 | Hook → 问题 → 发现 → 体验 → 结论 |
| **B 信息密集** | 教程 / 对比 / 清单 | 核心结论 → 信息卡 → 优缺点 → 推荐 |
| **C 视觉优先** | 高颜值产品 / 生活方式 | 主图 → 细节 → 场景 → CTA |

## 风格选择（默认推荐组合）

| 内容信号 | 风格 | 布局 | 预设 |
|---|---|---|---|
| 知识 / 概念 / 干货 / productivity | `notion` | dense/list/mindmap | knowledge-card / checklist |
| 教程 / 学习 | `chalkboard` 或 `sketch-notes` | flow/balanced | tutorial / hand-drawn-edu |
| 真实笔记 / 考试重点 | `study-notes` | dense/list | study-guide |
| 警告 / 避坑 / important | `bold` | list/comparison | warning / versus |
| 吐槽 / 圈内梗 / 自嘲 | `sketch-notes` + warm/coral 配色 | balanced/flow | hand-drawn-edu |
| 测评 / 对比 | `fresh` | comparison | product-review |
| 生活 / 情感 / 故事 | `warm` 或 `cute` | balanced | cozy-story / cute-share |
| 影评 / 书评 / 观点 | `screen-print` | sparse/comparison | poster / editorial |
| 海报 / 极致视觉 | `screen-print` | sparse | poster |

## 原文字数 vs 卡数 vs 每卡保留率

| 原文总字数 | 推荐卡数 | 每卡字数（约） | 保留率 |
|-----------|---------|--------------|--------|
| 800-1000  | 4-5     | 160-250      | 60-70% |
| 1000-1500 | 5-6     | 200-300      | 65-75% |
| 1500-2000 | 6-7     | 200-330      | 60-70% |
| 2000-3000 | 7-9     | 200-350      | 50-60% |

**硬约束**：总正文字数必须落在 1200–1800 区间。超出时优先拆卡或拆段，不靠缩字号塞进去。

## 受众与排版

- 受众是 18-30 女性 → 字体偏圆润、马卡龙、emoji 多
- 受众是程序员 → 字体偏正式、极简、英文术语 OK
- 受众是泛大众 → 标题字号 ≥80px，正文字号 ≥36px
- **目标平台 = 抖音时**：卡数可加 1（9:16 可承载更多），但单卡字数减 10%。正文字号建议 ≥40px（抖音用户多在手机端看，字号太小人眼吃力）

## Step 2 输出

把模板填好，存到 `<work-dir>/analysis.md`。