# Step 5 终检清单

输出 PNG 前逐卡检查以下 4 项：

## 逐卡终检表

| # | 检查项 | 检查方法 | 通过标准 |
|---|--------|---------|---------|
| 1 | **原文出处** | 每卡内容在 `segments.md` 有对应段号引用 | 所有正文段落可回溯到 S1..SN |
| 2 | **用户确认** | outline.md 已被用户确认 | 用户确认后才进 Step 4 |
| 3 | **底部署名** | tag / page-num 可见不被内容覆盖 | 浏览器预览确认 |
| 4 | **平台尺寸** | 截图尺寸与目标平台一致 | xhs:1080×1440 / douyin:1080×1920 / circle:1080×1080 / custom:W×H |

## checklist.json schema

由 `shoot.js` 自动输出到 `png/checklist.json`：

```json
[
  {
    "file": "01-cover.png",
    "card": "c1",
    "width": 1080,
    "height": 1440,
    "timestamp": "2026-07-28T12:00:00.000Z"
  },
  ...
]
```

## 交付前快速自查

- [ ] 所有 PNG 尺寸正确（`checklist.json` 确认）
- [ ] 所有 PNG 中文清晰无变形
- [ ] 底部署名/页码可见
- [ ] outline.md 已被用户确认
- [ ] 总文件单图 200KB-700KB
