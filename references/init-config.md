# `init` 初始化与用户配置说明（v0.4.2）

## 为什么需要 `init`

将账号个性化配置（头像、ID、评论区引导、引导关注、AIGC 生图方式）与 Skill 源码完全解耦：

- 升级或重新安装 `article-to-pic` Skill **不会覆盖**用户配置。
- 不同 Agent（Claude Code / Codex / GPT6 等）都能读取同一份持久化配置，自动完成头像/ID 置入、尾卡关注模块与 AIGC 路由。
- 未运行 `init` 时也能正常运行——所有个人元素均优雅降级，不破图、不留空占位、不报错。

## 配置文件与资产持久化位置

优先级（从高到低）：

1. 命令行参数：`--config <path>`
2. 环境变量：`ARTICLE_TO_PIC_CONFIG`
3. 操作系统标准用户配置目录：
   - **macOS / Linux**：`${XDG_CONFIG_HOME:-~/.config}/article-to-pic/config.json`
   - **Windows**：`%APPDATA%\article-to-pic\config.json`（回退 `~/AppData/Roaming/article-to-pic/config.json`）

托管头像副本路径（与配置文件同级）：

- `<config-dir>/assets/avatar.<ext>`（默认将本地头像文件复制到此处，避免原路径移动或删除导致破图；可用 `--no-copy-avatar` 关闭复制）。

> **头像资产 vs 单篇素材职责区分**：
> - `<config-dir>/assets/avatar.*`：跨期复用的**账号级头像托管副本**，配置 JSON 内保存其绝对路径。**跨机器迁移配置文件后需重新执行 `init --avatar <新路径>` 绑定头像**，渲染 HTML 时建议配合 `--inline-avatar` base64 内联确保移动 HTML 目录不丢图。
> - `<work-dir>/html/assets/*`：当期**单篇文章素材**（局部 AIGC 无字小插画、真实截图、SVG logo 等），HTML 用相对路径 `assets/xxx.png` 引用。
>
> **多账号与隔离试产**：隔离验证、测试或切换账号时，所有 `config.js` / `validate-html.js` / `render-cards.js` 命令务必**显式传递 `--config <path>`**，避免误读写全局默认配置。

## 配置 Schema（`schemaVersion: 1`）

```json
{
  "schemaVersion": 1,
  "profile": {
    "id": "前端小墨",
    "avatar": {
      "enabled": true,
      "path": "/Users/<name>/.config/article-to-pic/assets/avatar.png",
      "sourcePath": "/path/to/original/avatar.png",
      "alt": "前端小墨 头像"
    }
  },
  "commentCta": {
    "enabled": true,
    "text": "你在项目里怎么处理断线重连？欢迎评论区交流"
  },
  "followCta": {
    "enabled": true,
    "text": "关注我，持续拆解前端硬核实战",
    "subtitle": "每周更新 2-3 篇图文笔记",
    "buttonText": "+ 关注"
  },
  "aigc": {
    "mode": "native",
    "provider": "",
    "command": "",
    "apiBase": "",
    "apiKeyEnv": "",
    "model": "",
    "notes": ""
  },
  "style": {
    "defaultPlatform": "xhs",
    "defaultTheme": "coral"
  },
  "workspace": {
    "path": "/Users/<name>/notes/xhs-cards",
    "git": {
      "enabled": true,
      "gitignoreManaged": true
    }
  },
  "updatedAt": "2026-12-24T08:00:00.000Z"
}
```

### 字段说明

| 字段 | 类型 | 默认值 | 说明 |
|---|---|---|---|
| `profile.id` | string | `""` | 账号昵称 / 显示名（可带或不带 `@`，脚本渲染时自动规范显示） |
| `profile.avatar.enabled` | boolean | `false` | 是否启用头像展示 |
| `profile.avatar.path` | string | `""` | 托管头像路径、本地路径、`http(s)://` URL 或 `data:image/...` |
| `profile.avatar.sourcePath` | string | `""` | 原始来源路径（仅追溯用） |
| `commentCta.enabled` | boolean | `true` | 评论区引导语开关（控制尾卡与 `publish.md`） |
| `commentCta.text` | string | `""` | 可选自定义引导文案；**`config.js` 在此字段为空时返回空串属预期分工**，由 Agent 按当期主题补 2–3 条开放式候选写入 `publish.md` 并选 1 条放入尾卡 `.comment-cta` |
| `followCta.enabled` | boolean | `false` | 引导关注开关（控制尾卡 `.follow-card`） |
| `followCta.text` | string | `"关注我，持续拆解更多实用干货"` | 尾卡引导关注主文案 |
| `followCta.subtitle` | string | `""` | 尾卡可选副文案 |
| `followCta.buttonText` | string | `"+ 关注"` | 尾卡按钮文案 |
| `aigc.mode` | enum | `"native"` | `native`（模型/Agent 自带生图）/ `external`（外部 CLI 或 API）/ `none`（仅 CSS/SVG/真实素材） |
| `aigc.provider` | string | `""` | 外部生图服务商名称（仅 `external` 模式） |
| `aigc.command` | string | `""` | 外部生图命令模板（支持 `{prompt}` / `{out}` / `{aspect}` 占位符） |
| `aigc.apiBase` | string | `""` | 外部生图 API 基础 URL（仅 `external` 模式） |
| `aigc.apiKeyEnv` | string | `""` | **只填环境变量名**（如 `OPENAI_API_KEY`），严禁填真实密钥 |
| `aigc.model` | string | `""` | 外部生图模型名 |
| `aigc.notes` | string | `""` | 其他备注（如画风补充偏好） |
| `style.defaultPlatform` | enum | `"xhs"` | `xhs` / `douyin` / `wechat` / `circle` |
| `style.defaultTheme` | enum | `"coral"` | `coral` / `ocean` / `forest` / `amber` / `plum` / `slate` |
| `workspace.path` | string | `""` | 可选默认工作区目录（支持 `~` 展开；留空表示按当期目录运行） |
| `workspace.git.enabled` | boolean | `false` | 是否在 `workspace.path` 自动执行 `git init`（已存在 `.git` 则跳过）并维护受管 `.gitignore` 区块 |
| `workspace.git.gitignoreManaged` | boolean | `false` | 是否已写入 `# >>> article-to-pic generated artifacts >>>` 受管 `.gitignore` 区块 |

### `workspace` 与 `.gitignore` 规则

当用户指定 `workspace.path` 且开启 `--git-init on`（交互式默认 `N`）时：

- 自动创建目录；若 `<workspace>/.git` 不存在则执行 `git init`（已有仓库保留原历史）。
- 幂等更新 `<workspace>/.gitignore` 的受管区块（保留用户已有规则）：
  - **忽略**：`**/png/`、`**/audit/`、`**/tmp/`、`*.tmp`、`*.temp`、`*.log`、位图与音视频/压缩包（`*.png` / `*.jpg` / `*.jpeg` / `*.webp` / `*.gif` / `*.avif` / `*.bmp` / `*.ico` / `*.tiff` / `*.tif` / `*.psd` / `*.mp4` / `*.mov` / `*.webm` / `*.mp3` / `*.wav` / `*.m4a` / `*.pdf` / `*.zip` / `*.tar` / `*.tar.gz`）、`node_modules/`、`.DS_Store`、`Thumbs.db`、`Desktop.ini`。
  - **保留**：`*.md` / `*.html` / `*.css` / `*.js` / `*.json`（除 `png/`、`audit/`）/ `*.svg` 等代码与文稿，HTML 可随时重新渲染出 PNG；如需跟踪特定非代码素材，可在受管区块外自行添加 `!` 规则。
- **安全边界**：若 `workspace.path` 误设在 Skill 仓库根目录内，脚本会发出明确警告并**拒绝**自动执行 `git init` 或覆写 `.gitignore`。

## 常用命令（[`scripts/config.js`](../scripts/config.js)）

### 1. 查看当前配置文件路径与内容

```bash
node scripts/config.js path
node scripts/config.js show
node scripts/config.js validate
```

### 2. 交互式初始化（终端直接运行）

```bash
node scripts/config.js init
```

### 3. 非交互式初始化（Agent 帮用户配置时推荐）

```bash
# 使用 Agent/模型自带生图 + 配置头像与 ID + 开启关注尾卡与评论引导
node scripts/config.js init --non-interactive \
  --id "前端小墨" \
  --avatar "/path/to/avatar.png" \
  --comment-cta on \
  --comment-text "" \
  --follow-cta on \
  --follow-text "关注我，持续拆解前端硬核实战" \
  --aigc-mode native \
  --platform xhs \
  --theme ocean \
  --workspace "~/notes/xhs-cards" \
  --git-init on

# 使用外部生图 API / 命令
node scripts/config.js init --non-interactive \
  --id "前端小墨" \
  --aigc-mode external \
  --aigc-provider "custom-http" \
  --aigc-api-base "https://api.example.com/v1/images/generations" \
  --aigc-api-key-env "IMAGE_API_KEY" \
  --aigc-model "img-model-v1"
```

### 4. 生成可直接嵌入 HTML 的头像栏 & 尾卡代码片段

```bash
# --inline-avatar 会把本地头像安全地转为 base64 data URI，避免 file:// 跨目录失效
node scripts/config.js snippet --inline-avatar --series "前端实战 · SSE"
```

返回 JSON：

```json
{
  "configPath": "...",
  "identityState": "avatar-and-id",
  "headerHtml": "<header class=\"identity-bar\">...</header>",
  "followCardHtml": "<section class=\"follow-card\">...</section>",
  "commentCta": { "enabled": true, "text": "" },
  "aigc": { "mode": "native", ... },
  "style": { "defaultPlatform": "xhs", "defaultTheme": "ocean" },
  "warnings": []
}
```

### 5. 重置配置

```bash
node scripts/config.js reset
```

## 安全规则

- `scripts/config.js` 会拒绝将形如 `sk-...`、`ghp_...`、`AKIA...` 的真实密钥写入 `aigc.apiKeyEnv`。
- 请始终使用环境变量传递 API Key，不要把密钥写进配置文件、`outline.md`、`cards.html` 或仓库。
- `headerHtml` 与 `followCardHtml` 内所有用户文本均经过 HTML 转义，防止注入破坏卡片 DOM。

## Agent 调用 `init` 的标准流程

当用户说「初始化 / init / 配置头像 / 配置 ID / 修改引导关注 / 配置生图」时：

1. 依次向用户收集（若用户已给出部分字段，只补问缺失项）：
   - 账号 ID（显示名，可跳过）
   - 头像（本地路径 / URL，可跳过）
   - 评论区引导语开关（默认开）及可选文案（留空则每期自动生成 2–3 条候选）
   - 引导关注开关（默认关）及可选文案（如开启，默认显示头像 + ID 关注尾卡）
   - AIGC 生图方式：`native`（当前 Agent/模型自带生图） / `external`（外部 API 或 CLI，需补充命令或 URL + 环境变量名） / `none`（仅用 CSS/SVG/真实素材）
   - 默认平台与默认主题色（可选，默认 `xhs` + `coral`）
   - 默认 `workspace` 工作区目录（可选，支持 `~`）及是否初始化 Git 仓库并托管 `.gitignore`（默认关闭 `N`）
2. 执行 `node scripts/config.js init --non-interactive ...` 写入用户配置目录。
3. 执行 `node scripts/config.js validate` 并向用户回显配置文件绝对路径与关键项摘要。
4. 若某次图文制作未配置任何项，直接按「优雅降级」继续生成，不要阻塞用户。
