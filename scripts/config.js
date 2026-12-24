#!/usr/bin/env node
// article-to-pic 用户配置管理（v0.4.2）
// 与 Skill 源码完全解耦，升级 Skill 不会覆盖用户配置。
// 零外部依赖（仅使用 Node.js 内置模块）。

const fs = require('fs');
const os = require('os');
const path = require('path');
const readline = require('readline');
const { execFileSync } = require('child_process');

const SCHEMA_VERSION = 1;
const SKILL_REPO_ROOT = path.resolve(__dirname, '..');
const GITIGNORE_START_MARKER = '# >>> article-to-pic generated artifacts >>>';
const GITIGNORE_END_MARKER = '# <<< article-to-pic generated artifacts <<<';
const VALID_PLATFORMS = ['xhs', 'douyin', 'wechat', 'circle'];
const VALID_THEMES = ['coral', 'ocean', 'forest', 'amber', 'plum', 'slate'];
const VALID_AIGC_MODES = ['native', 'external', 'none'];
const IMAGE_MIME_MAP = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.avif': 'image/avif',
};

const SECRET_PATTERN = /^(sk-|pk-|ghp_|github_pat_|AKIA|AIza|xox[baprs]-)/i;
const ENV_NAME_PATTERN = /^[A-Za-z_][A-Za-z0-9_]*$/;

function getDefaultConfigPath() {
  if (process.env.ARTICLE_TO_PIC_CONFIG) {
    return path.resolve(process.env.ARTICLE_TO_PIC_CONFIG);
  }
  if (process.platform === 'win32') {
    const appData = process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming');
    return path.join(appData, 'article-to-pic', 'config.json');
  }
  const xdgConfig = process.env.XDG_CONFIG_HOME || path.join(os.homedir(), '.config');
  return path.join(xdgConfig, 'article-to-pic', 'config.json');
}

function createDefaultConfig() {
  return {
    schemaVersion: SCHEMA_VERSION,
    profile: {
      id: '',
      avatar: {
        enabled: false,
        path: '',
        sourcePath: '',
        alt: '',
      },
    },
    commentCta: {
      enabled: true,
      text: '',
    },
    followCta: {
      enabled: false,
      text: '关注我，持续拆解更多实用干货',
      subtitle: '',
      buttonText: '+ 关注',
    },
    aigc: {
      mode: 'native',
      provider: '',
      command: '',
      apiBase: '',
      apiKeyEnv: '',
      model: '',
      notes: '',
    },
    style: {
      defaultPlatform: 'xhs',
      defaultTheme: 'coral',
    },
    workspace: {
      path: '',
      git: {
        enabled: false,
        gitignoreManaged: false,
      },
    },
    updatedAt: '',
  };
}

function mergeConfig(base, raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  return {
    schemaVersion: SCHEMA_VERSION,
    profile: {
      id: typeof src.profile?.id === 'string' ? src.profile.id.trim() : base.profile.id,
      avatar: {
        enabled: typeof src.profile?.avatar?.enabled === 'boolean'
          ? src.profile.avatar.enabled
          : base.profile.avatar.enabled,
        path: typeof src.profile?.avatar?.path === 'string'
          ? src.profile.avatar.path.trim()
          : base.profile.avatar.path,
        sourcePath: typeof src.profile?.avatar?.sourcePath === 'string'
          ? src.profile.avatar.sourcePath.trim()
          : base.profile.avatar.sourcePath,
        alt: typeof src.profile?.avatar?.alt === 'string'
          ? src.profile.avatar.alt.trim()
          : base.profile.avatar.alt,
      },
    },
    commentCta: {
      enabled: typeof src.commentCta?.enabled === 'boolean'
        ? src.commentCta.enabled
        : base.commentCta.enabled,
      text: typeof src.commentCta?.text === 'string'
        ? src.commentCta.text.trim()
        : base.commentCta.text,
    },
    followCta: {
      enabled: typeof src.followCta?.enabled === 'boolean'
        ? src.followCta.enabled
        : base.followCta.enabled,
      text: typeof src.followCta?.text === 'string'
        ? src.followCta.text.trim()
        : base.followCta.text,
      subtitle: typeof src.followCta?.subtitle === 'string'
        ? src.followCta.subtitle.trim()
        : base.followCta.subtitle,
      buttonText: typeof src.followCta?.buttonText === 'string' && src.followCta.buttonText.trim()
        ? src.followCta.buttonText.trim()
        : base.followCta.buttonText,
    },
    aigc: {
      mode: typeof src.aigc?.mode === 'string' ? src.aigc.mode.trim() : base.aigc.mode,
      provider: typeof src.aigc?.provider === 'string' ? src.aigc.provider.trim() : base.aigc.provider,
      command: typeof src.aigc?.command === 'string' ? src.aigc.command.trim() : base.aigc.command,
      apiBase: typeof src.aigc?.apiBase === 'string' ? src.aigc.apiBase.trim() : base.aigc.apiBase,
      apiKeyEnv: typeof src.aigc?.apiKeyEnv === 'string' ? src.aigc.apiKeyEnv.trim() : base.aigc.apiKeyEnv,
      model: typeof src.aigc?.model === 'string' ? src.aigc.model.trim() : base.aigc.model,
      notes: typeof src.aigc?.notes === 'string' ? src.aigc.notes.trim() : base.aigc.notes,
    },
    style: {
      defaultPlatform: typeof src.style?.defaultPlatform === 'string'
        ? src.style.defaultPlatform.trim()
        : base.style.defaultPlatform,
      defaultTheme: typeof src.style?.defaultTheme === 'string'
        ? src.style.defaultTheme.trim()
        : base.style.defaultTheme,
    },
    workspace: {
      path: typeof src.workspace?.path === 'string'
        ? src.workspace.path.trim()
        : base.workspace.path,
      git: {
        enabled: typeof src.workspace?.git?.enabled === 'boolean'
          ? src.workspace.git.enabled
          : base.workspace.git.enabled,
        gitignoreManaged: typeof src.workspace?.git?.gitignoreManaged === 'boolean'
          ? src.workspace.git.gitignoreManaged
          : base.workspace.git.gitignoreManaged,
      },
    },
    updatedAt: typeof src.updatedAt === 'string' ? src.updatedAt : base.updatedAt,
  };
}

function expandHomePath(inputPath) {
  const trimmed = String(inputPath || '').trim();
  if (!trimmed) return '';
  if (trimmed === '~') return os.homedir();
  if (trimmed.startsWith('~/') || trimmed.startsWith('~\\')) {
    return path.resolve(path.join(os.homedir(), trimmed.slice(2)));
  }
  return path.resolve(trimmed);
}

function resolveCanonical(targetPath) {
  const abs = path.resolve(targetPath);
  try {
    return fs.realpathSync(abs);
  } catch {
    const parent = path.dirname(abs);
    if (parent !== abs) {
      return path.join(resolveCanonical(parent), path.basename(abs));
    }
    return abs;
  }
}

function isInsideSkillRepo(targetPath) {
  if (!targetPath) return false;
  const repoRoot = resolveCanonical(SKILL_REPO_ROOT);
  const candidate = resolveCanonical(targetPath);
  const rel = path.relative(repoRoot, candidate);
  return rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel));
}

function buildManagedGitignoreBlock() {
  return [
    GITIGNORE_START_MARKER,
    '# 保留代码与文稿（*.md / *.html / *.css / *.js / *.json [除 png/、audit/] / *.svg），HTML 可随时重渲 PNG',
    '# 若需跟踪特定非代码素材，请在此受管区块之外自行添加 ! 规则',
    '**/png/',
    '**/audit/',
    '**/tmp/',
    '*.tmp',
    '*.temp',
    '*.log',
    '',
    '# 位图与媒体资源',
    '*.png',
    '*.jpg',
    '*.jpeg',
    '*.webp',
    '*.gif',
    '*.avif',
    '*.bmp',
    '*.ico',
    '*.tiff',
    '*.tif',
    '*.psd',
    '*.mp4',
    '*.mov',
    '*.webm',
    '*.mp3',
    '*.wav',
    '*.m4a',
    '*.pdf',
    '*.zip',
    '*.tar',
    '*.tar.gz',
    '',
    '# 依赖与系统垃圾',
    'node_modules/',
    '.DS_Store',
    'Thumbs.db',
    'Desktop.ini',
    GITIGNORE_END_MARKER,
  ].join('\n');
}

function upsertManagedGitignore(gitignorePath) {
  const block = buildManagedGitignoreBlock();
  const exists = fs.existsSync(gitignorePath);
  const current = exists ? fs.readFileSync(gitignorePath, 'utf-8') : '';
  const startIdx = current.indexOf(GITIGNORE_START_MARKER);
  const endIdx = current.indexOf(GITIGNORE_END_MARKER);

  let nextContent;
  if (startIdx !== -1 && endIdx !== -1 && endIdx >= startIdx) {
    const before = current.slice(0, startIdx);
    const after = current.slice(endIdx + GITIGNORE_END_MARKER.length);
    nextContent = `${before}${block}${after}`;
  } else {
    const trimmed = current.replace(/\s+$/, '');
    nextContent = trimmed ? `${trimmed}\n\n${block}\n` : `${block}\n`;
  }

  if (exists && nextContent === current) {
    return { updated: false, created: false };
  }
  fs.writeFileSync(gitignorePath, nextContent, 'utf-8');
  return { updated: true, created: !exists };
}

function hasManagedGitignore(gitignorePath) {
  if (!fs.existsSync(gitignorePath)) return false;
  const content = fs.readFileSync(gitignorePath, 'utf-8');
  const startIdx = content.indexOf(GITIGNORE_START_MARKER);
  const endIdx = content.indexOf(GITIGNORE_END_MARKER);
  return startIdx !== -1 && endIdx !== -1 && endIdx > startIdx;
}

function setupWorkspace(config) {
  const warnings = [];
  const rawWs = config.workspace?.path || '';
  if (!rawWs) {
    return { configured: false, gitInitialized: false, gitignoreUpdated: false, warnings };
  }
  const wsPath = expandHomePath(rawWs);
  config.workspace.path = wsPath;

  if (isInsideSkillRepo(wsPath)) {
    warnings.push(`拒绝在 Skill 仓库目录内自动执行 git init 或覆写 .gitignore: ${wsPath}（请改选仓库外独立目录）`);
    config.workspace.git.gitignoreManaged = false;
    return {
      configured: true,
      path: wsPath,
      skippedInsideRepo: true,
      gitInitialized: false,
      gitignoreUpdated: false,
      warnings,
    };
  }

  fs.mkdirSync(wsPath, { recursive: true });
  let gitInitialized = false;
  let gitignoreUpdated = false;

  if (config.workspace.git?.enabled) {
    const gitDir = path.join(wsPath, '.git');
    if (!fs.existsSync(gitDir)) {
      execFileSync('git', ['init'], { cwd: wsPath, stdio: 'pipe' });
      gitInitialized = true;
    }
    const gitignoreRes = upsertManagedGitignore(path.join(wsPath, '.gitignore'));
    gitignoreUpdated = gitignoreRes.updated;
    config.workspace.git.gitignoreManaged = true;
  }

  return {
    configured: true,
    path: wsPath,
    skippedInsideRepo: false,
    gitInitialized,
    gitignoreUpdated,
    warnings,
  };
}

function loadConfig(configPath = getDefaultConfigPath()) {
  const resolved = path.resolve(configPath);
  if (!fs.existsSync(resolved)) {
    return { exists: false, configPath: resolved, config: createDefaultConfig() };
  }
  const raw = JSON.parse(fs.readFileSync(resolved, 'utf-8'));
  return { exists: true, configPath: resolved, config: mergeConfig(createDefaultConfig(), raw) };
}

function saveConfig(config, configPath = getDefaultConfigPath()) {
  const resolved = path.resolve(configPath);
  const dir = path.dirname(resolved);
  fs.mkdirSync(dir, { recursive: true });
  const next = mergeConfig(createDefaultConfig(), {
    ...config,
    updatedAt: new Date().toISOString(),
  });
  const tmpPath = path.join(dir, `.config.${process.pid}.${Date.now()}.tmp`);
  fs.writeFileSync(tmpPath, JSON.stringify(next, null, 2) + '\n', 'utf-8');
  fs.renameSync(tmpPath, resolved);
  return { configPath: resolved, config: next };
}

function validateConfig(config) {
  const errors = [];
  const warnings = [];

  if (!VALID_PLATFORMS.includes(config.style.defaultPlatform)) {
    errors.push(`style.defaultPlatform 无效: ${config.style.defaultPlatform}（可选: ${VALID_PLATFORMS.join(' / ')}）`);
  }
  if (!VALID_THEMES.includes(config.style.defaultTheme)) {
    errors.push(`style.defaultTheme 无效: ${config.style.defaultTheme}（可选: ${VALID_THEMES.join(' / ')}）`);
  }
  if (!VALID_AIGC_MODES.includes(config.aigc.mode)) {
    errors.push(`aigc.mode 无效: ${config.aigc.mode}（可选: ${VALID_AIGC_MODES.join(' / ')}）`);
  }

  if (config.aigc.apiKeyEnv) {
    if (SECRET_PATTERN.test(config.aigc.apiKeyEnv) || config.aigc.apiKeyEnv.includes('=')) {
      errors.push('aigc.apiKeyEnv 严禁填入真实密钥，请只填写环境变量名（例如 OPENAI_API_KEY）');
    } else if (!ENV_NAME_PATTERN.test(config.aigc.apiKeyEnv)) {
      errors.push(`aigc.apiKeyEnv 不是合法的环境变量名: ${config.aigc.apiKeyEnv}`);
    }
  }

  if (config.aigc.mode === 'external' && !config.aigc.command && !config.aigc.apiBase) {
    warnings.push('aigc.mode 为 external，但尚未填写 command 或 apiBase；生图前需补齐');
  }

  if (config.profile.avatar.enabled && config.profile.avatar.path) {
    const avatarPath = config.profile.avatar.path;
    const isRemoteOrData = /^(https?:\/\/|data:image\/)/i.test(avatarPath);
    if (!isRemoteOrData && !fs.existsSync(avatarPath)) {
      warnings.push(`头像文件不存在，将优雅降级为不显示头像: ${avatarPath}`);
    }
  }

  if (config.profile.avatar.enabled && !config.profile.avatar.path) {
    warnings.push('profile.avatar.enabled 为 true 但未设置 path，将优雅降级为不显示头像');
  }

  if (config.workspace?.path) {
    const wsPath = expandHomePath(config.workspace.path);
    if (isInsideSkillRepo(wsPath)) {
      warnings.push(`workspace.path 位于 Skill 仓库内，不建议混放且将拒绝自动覆写 .gitignore: ${wsPath}`);
    } else if (config.workspace.git?.enabled) {
      if (!fs.existsSync(wsPath)) {
        warnings.push(`workspace 目录尚不存在: ${wsPath}`);
      } else {
        if (!fs.existsSync(path.join(wsPath, '.git'))) {
          warnings.push(`workspace.git.enabled 为 true，但未检测到 .git 目录: ${wsPath}`);
        }
        if (!hasManagedGitignore(path.join(wsPath, '.gitignore'))) {
          warnings.push(`workspace.git.enabled 为 true，但 .gitignore 缺少受管区块: ${path.join(wsPath, '.gitignore')}`);
        }
      }
    }
  }

  return { ok: errors.length === 0, errors, warnings };
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function isRemoteOrDataUri(value) {
  return /^(https?:\/\/|data:image\/)/i.test(value);
}

function copyAvatarAsset(sourceInput, configPath, copyEnabled = true) {
  const trimmed = String(sourceInput || '').trim();
  if (!trimmed) {
    return { enabled: false, path: '', sourcePath: '' };
  }
  if (isRemoteOrDataUri(trimmed)) {
    return { enabled: true, path: trimmed, sourcePath: trimmed };
  }
  const absSource = path.resolve(trimmed);
  if (!fs.existsSync(absSource)) {
    throw new Error(`头像文件不存在: ${absSource}`);
  }
  const ext = path.extname(absSource).toLowerCase();
  if (!IMAGE_MIME_MAP[ext]) {
    throw new Error(`不支持的头像格式: ${ext || '(无扩展名)'}（支持: ${Object.keys(IMAGE_MIME_MAP).join(', ')}）`);
  }
  if (!copyEnabled) {
    return { enabled: true, path: absSource, sourcePath: absSource };
  }
  const assetsDir = path.join(path.dirname(path.resolve(configPath)), 'assets');
  fs.mkdirSync(assetsDir, { recursive: true });
  // 清理旧的托管头像文件（避免更换格式后残留）
  for (const name of fs.readdirSync(assetsDir)) {
    if (name.startsWith('avatar.')) {
      fs.unlinkSync(path.join(assetsDir, name));
    }
  }
  const targetPath = path.join(assetsDir, `avatar${ext}`);
  fs.copyFileSync(absSource, targetPath);
  return { enabled: true, path: targetPath, sourcePath: absSource };
}

function toDataUri(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  const mime = IMAGE_MIME_MAP[ext] || 'application/octet-stream';
  const buf = fs.readFileSync(filePath);
  return `data:${mime};base64,${buf.toString('base64')}`;
}

function resolveIdentity(config, options = {}) {
  const warnings = [];
  const rawId = typeof config.profile?.id === 'string' ? config.profile.id.trim() : '';
  const hasId = rawId.length > 0;

  let hasAvatar = false;
  let avatarSrc = '';
  const avatarCfg = config.profile?.avatar || {};
  if (avatarCfg.enabled && avatarCfg.path) {
    if (isRemoteOrDataUri(avatarCfg.path)) {
      hasAvatar = true;
      avatarSrc = avatarCfg.path;
    } else if (fs.existsSync(avatarCfg.path)) {
      hasAvatar = true;
      avatarSrc = options.inlineAvatar
        ? toDataUri(avatarCfg.path)
        : avatarCfg.path;
    } else {
      warnings.push(`头像文件缺失，已降级隐藏头像: ${avatarCfg.path}`);
    }
  }

  let identityState = 'none';
  if (hasAvatar && hasId) identityState = 'avatar-and-id';
  else if (hasId) identityState = 'id-only';
  else if (hasAvatar) identityState = 'avatar-only';

  const avatarAlt = avatarCfg.alt || (hasId ? `${rawId} 头像` : '作者头像');

  return {
    hasAvatar,
    hasId,
    id: rawId,
    avatarSrc,
    avatarAlt,
    identityState,
    warnings,
  };
}

function buildIdentitySnippets(config, options = {}) {
  const identity = resolveIdentity(config, options);
  const series = typeof options.series === 'string' ? options.series.trim() : '';

  let headerHtml = '';
  if (identity.identityState !== 'none') {
    const avatarTag = identity.hasAvatar
      ? `<img class="identity-avatar" src="${escapeHtml(identity.avatarSrc)}" alt="${escapeHtml(identity.avatarAlt)}" />`
      : '';
    const nameTag = identity.hasId
      ? `<span class="identity-name">${escapeHtml(identity.id)}</span>`
      : '';
    const metaTag = series
      ? `<span class="identity-meta">${escapeHtml(series)}</span>`
      : '';
    headerHtml = [
      '<header class="identity-bar">',
      '  <div class="identity-left">',
      avatarTag ? `    ${avatarTag}` : '',
      nameTag ? `    ${nameTag}` : '',
      '  </div>',
      metaTag ? `  ${metaTag}` : '',
      '</header>',
    ].filter(Boolean).join('\n');
  }

  let followCardHtml = '';
  if (config.followCta?.enabled) {
    const followText = (config.followCta.text || '').trim();
    const followSub = (config.followCta.subtitle || '').trim();
    const followBtn = (config.followCta.buttonText || '+ 关注').trim();
    const hasIdentity = identity.identityState !== 'none';

    if (hasIdentity || followText) {
      const avatarTag = identity.hasAvatar
        ? `<img class="follow-card-avatar" src="${escapeHtml(identity.avatarSrc)}" alt="${escapeHtml(identity.avatarAlt)}" />`
        : '';
      const nameTag = identity.hasId
        ? `<div class="follow-card-name">${escapeHtml(identity.id)}</div>`
        : '';
      const textTag = followText
        ? `<div class="follow-card-text">${escapeHtml(followText)}</div>`
        : '';
      const subTag = followSub
        ? `<div class="follow-card-sub">${escapeHtml(followSub)}</div>`
        : '';
      const btnTag = hasIdentity
        ? `<div class="follow-card-btn">${escapeHtml(followBtn)}</div>`
        : '';

      followCardHtml = [
        '<section class="follow-card">',
        '  <div class="follow-card-left">',
        avatarTag ? `    ${avatarTag}` : '',
        '    <div class="follow-card-info">',
        nameTag ? `      ${nameTag}` : '',
        textTag ? `      ${textTag}` : '',
        subTag ? `      ${subTag}` : '',
        '    </div>',
        '  </div>',
        btnTag ? `  ${btnTag}` : '',
        '</section>',
      ].filter(Boolean).join('\n');
    }
  }

  return {
    identityState: identity.identityState,
    headerHtml,
    followCardHtml,
    commentCta: {
      enabled: Boolean(config.commentCta?.enabled),
      text: config.commentCta?.text || '',
    },
    aigc: config.aigc,
    style: config.style,
    workspace: config.workspace,
    warnings: identity.warnings,
  };
}

function parseBoolFlag(value, flagName) {
  const v = String(value).toLowerCase();
  if (['on', 'true', '1', 'yes', 'y'].includes(v)) return true;
  if (['off', 'false', '0', 'no', 'n'].includes(v)) return false;
  throw new Error(`${flagName} 值无效: ${value}（可选: on / off / true / false）`);
}

function parseCliArgs(argv) {
  const positionals = [];
  const flags = {};
  const booleanFlags = new Set([
    'non-interactive',
    'no-copy-avatar',
    'clear-avatar',
    'inline-avatar',
    'init-git',
    'no-init-git',
    'help',
  ]);

  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === '-h') {
      flags.help = true;
      continue;
    }
    if (token.startsWith('--')) {
      const eqIdx = token.indexOf('=');
      if (eqIdx !== -1) {
        flags[token.slice(2, eqIdx)] = token.slice(eqIdx + 1);
      } else {
        const key = token.slice(2);
        if (booleanFlags.has(key)) {
          flags[key] = true;
        } else if (i + 1 < argv.length && !argv[i + 1].startsWith('--')) {
          flags[key] = argv[i + 1];
          i += 1;
        } else {
          throw new Error(`参数 --${key} 缺少值`);
        }
      }
    } else {
      positionals.push(token);
    }
  }
  return { command: positionals[0] || 'show', positionals, flags };
}

function promptLine(rl, question, defaultValue = '') {
  const suffix = defaultValue ? ` [${defaultValue}]` : '';
  return new Promise(resolve => {
    rl.question(`${question}${suffix}: `, answer => {
      const trimmed = answer.trim();
      resolve(trimmed === '' ? defaultValue : trimmed);
    });
  });
}

async function runInteractiveInit(baseConfig, configPath) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  try {
    console.log(`\narticle-to-pic 初始化配置\n配置文件: ${configPath}\n（留空直接回车保留当前默认值）\n`);
    const next = mergeConfig(createDefaultConfig(), baseConfig);

    next.profile.id = await promptLine(rl, '账号 ID / 显示名', next.profile.id);
    const avatarInput = await promptLine(rl, '头像本地路径或 URL（输入 none 清空）', next.profile.avatar.path);
    if (avatarInput.toLowerCase() === 'none') {
      next.profile.avatar = { enabled: false, path: '', sourcePath: '', alt: '' };
    } else if (avatarInput) {
      const copied = copyAvatarAsset(avatarInput, configPath, true);
      next.profile.avatar = {
        ...next.profile.avatar,
        ...copied,
        alt: next.profile.id ? `${next.profile.id} 头像` : '作者头像',
      };
    }

    const commentSwitch = await promptLine(rl, '开启评论区引导语? (on/off)', next.commentCta.enabled ? 'on' : 'off');
    next.commentCta.enabled = parseBoolFlag(commentSwitch, '--comment-cta');
    if (next.commentCta.enabled) {
      next.commentCta.text = await promptLine(rl, '评论区引导语（留空则每期按主题自动生成候选）', next.commentCta.text);
    }

    const followSwitch = await promptLine(rl, '开启尾卡引导关注（头像+ID 卡片）? (on/off)', next.followCta.enabled ? 'on' : 'off');
    next.followCta.enabled = parseBoolFlag(followSwitch, '--follow-cta');
    if (next.followCta.enabled) {
      next.followCta.text = await promptLine(rl, '引导关注主文案', next.followCta.text);
      next.followCta.subtitle = await promptLine(rl, '引导关注副文案（可选）', next.followCta.subtitle);
      next.followCta.buttonText = await promptLine(rl, '关注按钮文案', next.followCta.buttonText);
    }

    const aigcMode = await promptLine(rl, 'AIGC 生图方式 (native=自带 / external=外部 / none=禁用)', next.aigc.mode);
    next.aigc.mode = aigcMode;
    if (aigcMode === 'external') {
      next.aigc.provider = await promptLine(rl, '外部生图提供方名称', next.aigc.provider);
      next.aigc.command = await promptLine(rl, '外部 CLI 命令模板（可选，支持 {prompt}/{out}/{aspect}）', next.aigc.command);
      next.aigc.apiBase = await promptLine(rl, '外部生图 API URL（可选）', next.aigc.apiBase);
      next.aigc.apiKeyEnv = await promptLine(rl, 'API Key 环境变量名（只填变量名，勿填真实密钥）', next.aigc.apiKeyEnv);
      next.aigc.model = await promptLine(rl, '模型名（可选）', next.aigc.model);
    }

    next.style.defaultPlatform = await promptLine(
      rl,
      `默认平台 (${VALID_PLATFORMS.join('/')})`,
      next.style.defaultPlatform,
    );
    next.style.defaultTheme = await promptLine(
      rl,
      `默认主题色 (${VALID_THEMES.join('/')})`,
      next.style.defaultTheme,
    );

    const wsInput = await promptLine(
      rl,
      '默认工作区目录 workspace（支持 ~，留空表示不固定）',
      next.workspace.path,
    );
    if (!wsInput) {
      next.workspace = { path: '', git: { enabled: false, gitignoreManaged: false } };
    } else {
      next.workspace.path = expandHomePath(wsInput);
      const defaultGit = next.workspace.git.enabled ? 'Y' : 'N';
      const gitAnswer = await promptLine(
        rl,
        '是否在该 workspace 初始化 Git 仓库并写入 .gitignore 忽略非代码/可重新生成资源? (y/N)',
        defaultGit,
      );
      next.workspace.git.enabled = parseBoolFlag(gitAnswer, '--git-init');
      if (!next.workspace.git.enabled) {
        next.workspace.git.gitignoreManaged = false;
      }
    }

    return next;
  } finally {
    rl.close();
  }
}

function applyFlagsToConfig(baseConfig, flags, configPath) {
  const next = mergeConfig(createDefaultConfig(), baseConfig);
  const copyAvatar = !flags['no-copy-avatar'];

  if (flags.id !== undefined) next.profile.id = String(flags.id).trim();
  if (flags['clear-avatar']) {
    next.profile.avatar = { enabled: false, path: '', sourcePath: '', alt: '' };
  } else if (flags.avatar !== undefined) {
    const copied = copyAvatarAsset(flags.avatar, configPath, copyAvatar);
    next.profile.avatar = {
      ...next.profile.avatar,
      ...copied,
      alt: next.profile.id ? `${next.profile.id} 头像` : '作者头像',
    };
  }

  if (flags['comment-cta'] !== undefined) {
    next.commentCta.enabled = parseBoolFlag(flags['comment-cta'], '--comment-cta');
  }
  if (flags['comment-text'] !== undefined) {
    next.commentCta.text = String(flags['comment-text']).trim();
  }

  if (flags['follow-cta'] !== undefined) {
    next.followCta.enabled = parseBoolFlag(flags['follow-cta'], '--follow-cta');
  }
  if (flags['follow-text'] !== undefined) {
    next.followCta.text = String(flags['follow-text']).trim();
  }
  if (flags['follow-subtitle'] !== undefined) {
    next.followCta.subtitle = String(flags['follow-subtitle']).trim();
  }
  if (flags['follow-button'] !== undefined) {
    next.followCta.buttonText = String(flags['follow-button']).trim() || '+ 关注';
  }

  if (flags['aigc-mode'] !== undefined) next.aigc.mode = String(flags['aigc-mode']).trim();
  if (flags['aigc-provider'] !== undefined) next.aigc.provider = String(flags['aigc-provider']).trim();
  if (flags['aigc-command'] !== undefined) next.aigc.command = String(flags['aigc-command']).trim();
  if (flags['aigc-api-base'] !== undefined) next.aigc.apiBase = String(flags['aigc-api-base']).trim();
  if (flags['aigc-api-key-env'] !== undefined) next.aigc.apiKeyEnv = String(flags['aigc-api-key-env']).trim();
  if (flags['aigc-model'] !== undefined) next.aigc.model = String(flags['aigc-model']).trim();
  if (flags['aigc-notes'] !== undefined) next.aigc.notes = String(flags['aigc-notes']).trim();

  if (flags.platform !== undefined) next.style.defaultPlatform = String(flags.platform).trim();
  if (flags.theme !== undefined) next.style.defaultTheme = String(flags.theme).trim();

  if (flags.workspace !== undefined) {
    const rawWs = String(flags.workspace).trim();
    if (!rawWs) {
      next.workspace = { path: '', git: { enabled: false, gitignoreManaged: false } };
    } else {
      next.workspace.path = expandHomePath(rawWs);
    }
  }
  if (flags['git-init'] !== undefined) {
    next.workspace.git.enabled = parseBoolFlag(flags['git-init'], '--git-init');
    if (!next.workspace.git.enabled) next.workspace.git.gitignoreManaged = false;
  } else if (flags['init-git']) {
    next.workspace.git.enabled = true;
  } else if (flags['no-init-git']) {
    next.workspace.git.enabled = false;
    next.workspace.git.gitignoreManaged = false;
  }

  return next;
}

function printHelp() {
  console.log(`用法：node scripts/config.js <command> [options]

命令：
  init        初始化或更新用户配置（支持交互式与 --non-interactive）
  show        输出当前配置 JSON
  path        输出配置文件绝对路径
  validate    校验当前配置文件
  snippet     生成可直接嵌入 cards.html 的 .identity-bar 与 .follow-card HTML 片段
  reset       重置配置为默认值

常用选项：
  --config <path>              指定配置文件路径（优先级高于 ARTICLE_TO_PIC_CONFIG）
  --non-interactive            非交互模式（配合 init）
  --id <name>                  账号 ID / 显示名
  --avatar <path|url>          头像本地路径或 URL（默认复制到配置目录 assets/）
  --clear-avatar               清除头像配置
  --no-copy-avatar             引用原本地路径，不复制到托管目录
  --comment-cta <on|off>       评论区引导语开关
  --comment-text <text>        评论区引导语自定义文案
  --follow-cta <on|off>        引导关注尾卡开关
  --follow-text <text>         引导关注主文案
  --follow-subtitle <text>     引导关注副文案
  --follow-button <text>       关注按钮文案
  --aigc-mode <native|external|none>
  --aigc-provider <name>       外部生图服务商
  --aigc-command <cmd>         外部生图 CLI 命令模板
  --aigc-api-base <url>        外部生图 API URL
  --aigc-api-key-env <ENV>     只填 API Key 环境变量名
  --aigc-model <model>         外部生图模型名
  --aigc-notes <text>          备注
  --platform <xhs|douyin|wechat|circle>
  --theme <coral|ocean|forest|amber|plum|slate>
  --workspace <dir>            默认工作区目录（支持 ~，空串可清空）
  --git-init <on|off>          在 workspace 初始化 Git 仓库并托管 .gitignore
  --init-git / --no-init-git   --git-init 的布尔别名
  --inline-avatar              snippet 时把本地头像转为 base64 data URI
  --series <label>             snippet 时在 .identity-bar 右侧附加本期短标签
`);
}

async function main() {
  const { command, flags } = parseCliArgs(process.argv.slice(2));
  if (flags.help) {
    printHelp();
    return;
  }

  const configPath = flags.config ? path.resolve(flags.config) : getDefaultConfigPath();

  if (command === 'path') {
    console.log(configPath);
    return;
  }

  if (command === 'show') {
    const loaded = loadConfig(configPath);
    console.log(JSON.stringify({
      exists: loaded.exists,
      configPath: loaded.configPath,
      config: loaded.config,
    }, null, 2));
    return;
  }

  if (command === 'validate') {
    const loaded = loadConfig(configPath);
    const result = validateConfig(loaded.config);
    console.log(JSON.stringify({
      exists: loaded.exists,
      configPath: loaded.configPath,
      ...result,
    }, null, 2));
    if (!result.ok) process.exit(1);
    return;
  }

  if (command === 'reset') {
    const saved = saveConfig(createDefaultConfig(), configPath);
    console.log(JSON.stringify({
      reset: true,
      configPath: saved.configPath,
      config: saved.config,
    }, null, 2));
    return;
  }

  if (command === 'snippet') {
    const loaded = loadConfig(configPath);
    const snippet = buildIdentitySnippets(loaded.config, {
      inlineAvatar: Boolean(flags['inline-avatar']),
      series: flags.series || '',
    });
    console.log(JSON.stringify({
      configPath: loaded.configPath,
      configExists: loaded.exists,
      ...snippet,
    }, null, 2));
    return;
  }

  if (command === 'init') {
    const loaded = loadConfig(configPath);
    const hasMutatingFlags = Object.keys(flags).some(k => !['config', 'non-interactive', 'help'].includes(k));
    const useNonInteractive = Boolean(flags['non-interactive']) || hasMutatingFlags || !process.stdin.isTTY;

    const candidate = useNonInteractive
      ? applyFlagsToConfig(loaded.config, flags, configPath)
      : await runInteractiveInit(loaded.config, configPath);

    const preCheck = validateConfig(candidate);
    if (!preCheck.ok) {
      console.error(JSON.stringify({ ok: false, errors: preCheck.errors, warnings: preCheck.warnings }, null, 2));
      process.exit(1);
    }

    const workspaceResult = setupWorkspace(candidate);
    const check = validateConfig(candidate);
    const saved = saveConfig(candidate, configPath);
    const warnings = [...new Set([...workspaceResult.warnings, ...check.warnings])];
    console.log(JSON.stringify({
      ok: true,
      configPath: saved.configPath,
      workspaceSetup: workspaceResult,
      warnings,
      config: saved.config,
    }, null, 2));
    return;
  }

  console.error(`未知命令: ${command}`);
  printHelp();
  process.exit(1);
}

module.exports = {
  SCHEMA_VERSION,
  SKILL_REPO_ROOT,
  GITIGNORE_START_MARKER,
  GITIGNORE_END_MARKER,
  VALID_PLATFORMS,
  VALID_THEMES,
  VALID_AIGC_MODES,
  getDefaultConfigPath,
  createDefaultConfig,
  mergeConfig,
  expandHomePath,
  isInsideSkillRepo,
  buildManagedGitignoreBlock,
  upsertManagedGitignore,
  hasManagedGitignore,
  setupWorkspace,
  loadConfig,
  saveConfig,
  validateConfig,
  escapeHtml,
  copyAvatarAsset,
  resolveIdentity,
  buildIdentitySnippets,
  parseCliArgs,
};

if (require.main === module) {
  main().catch(err => {
    console.error(`错误: ${err.message}`);
    process.exit(1);
  });
}
