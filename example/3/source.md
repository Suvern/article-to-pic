# Hermes 可以自己提 PR 修自己了？

> 来源：https://juejin.cn/post/7661472977801658387 · 中路法师王昭君 · 2026-07-13 · 阅读约 2 分钟

前段时间在用 Hermes 的时候，经常发现用飞书跟他一对一私聊的时候，会经常出现回复错乱的问题（如图）

![飞书私聊回复错乱截图](https://p3-xtjj-sign.byteimg.com/tos-cn-i-73owjymdk6/ac745039624346ad908d659c0937c5b2~tplv-73owjymdk6-jj-mark-v1:0:0:0:0:5o6Y6YeR5oqA5pyv56S-5Yy6IEAg5Lit6Lev5rOV5biI546L5pit5ZCb:q75.awebp)

大致情况就是：

1. 我发出了指令 A
2. Hermes 回复 B
3. 我发出指令 C
4. **Hermes 在 B 的下面新增了一条话题，然后回复 D**

这搞的我一段时间非常头疼，话题套娃回复起来很不方便

让 Hermes 自查了一下是哪里设置不对，他一阵操作之后告诉我，并不是哪里配置不对，代码里就是这样写的，可以说是一个 bug，官方文档也确实没有相关的配置说明

随后提出了几个建议：

1. Pull 下来 `NousResearch/hermes-agent`，修复后给 NousResearch 提一个 PR
2. 本地修复，然后打个 Patch

我果断选择 1，之前还没有测试过 Hermes 的代码能力以及开源代码的一些流程

回复之后，Hermes 开始了一系列操作，用本地的 `gh` 命令 fork 仓库、拉代码（在此之前我已经登录过我了我自己的账号），然后修复、Commit、提 PR

当天我人在外面玩，全程都是通过飞书和他对话，没有打开命令行，也没有手敲一行代码

回到家打开电脑一看，已经用我的账号提了一条 PR，所有描述都符合官方的 Template

![已提交的 PR 截图](https://p3-xtjj-sign.byteimg.com/tos-cn-i-73owjymdk6/e36e5de2e3b845519addc60d91de5b3a~tplv-73owjymdk6-jj-mark-v1:0:0:0:0:5o6Y6YeR5oqA5pyv56S-5Yy6IEAg5Lit6Lev5rOV5biI546L5pit5ZCb:q75.awebp)

现在这条 PR 已经成功提交了（github.com/NousResearch/hermes-agent/pull/60916），等待仓库 Maintainer 后续的 review 意见，如果没有什么问题，就会合入然后随着下个版本成功带上这个 fix 了👌
