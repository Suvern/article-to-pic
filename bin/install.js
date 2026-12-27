#!/usr/bin/env node
// article-to-pic Skill 一键安装脚本（零外部依赖，兼容 Node.js >= 18）
// 参考 Suvern/ai-explainer-studio 的多 Agent 目录映射、幂等更新与用户配置保护策略。

const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const SKILL_NAME = 'article-to-pic';
const DEFAULT_REPO = process.env.ARTICLE_TO_PIC_REPO || 'Suvern/article-to-pic';
const DEFAULT_REF = process.env.ARTICLE_TO_PIC_REF || 'master';
const SUPPORTED_AGENTS = ['agents', 'claude', 'codex', 'gemini', 'antigravity', 'cursor'];
const REQUIRED_ENTRIES = ['SKILL.md', 'AGENTS.md', 'references', 'scripts', 'templates'];
const OPTIONAL_ENTRIES = ['LICENSE', 'THIRD_PARTY_NOTICES.md'];
const IGNORED_NAMES = new Set(['.git', 'node_modules', '.DS_Store', 'Thumbs.db']);

const AGENT_ALIASES = {
  agents: 'agents',
  universal: 'agents',
  claude: 'claude',
  'claude-code': 'claude',
  codex: 'codex',
  gemini: 'gemini',
  'gemini-cli': 'gemini',
  antigravity: 'antigravity',
  agy: 'antigravity',
  cursor: 'cursor',
};

function printHelp() {
  console.log(`安装 ${SKILL_NAME} Skill 到一个或多个本地 Agent 技能目录。

用法：
  npx --yes github:Suvern/article-to-pic [选项]
  node bin/install.js [选项]

选项：
  --agents <list>      逗号分隔的目标 Agent 列表（支持：${SUPPORTED_AGENTS.join(',')}；
                       别名：universal->agents，claude-code->claude，gemini-cli->gemini，agy->antigravity）
  --all                安装到全部受支持的 Agent 技能目录
  --dir, --target <path>
                       安装到指定的精确目录（不追加 ${SKILL_NAME} 子目录；也可通过 ARTICLE_TO_PIC_INSTALL_DIR 覆盖）
  --source <dir>       指定本地 Skill 源码目录（跳过远程下载）
  --repo <owner/repo>  指定 GitHub 仓库（默认：${DEFAULT_REPO}，支持 ARTICLE_TO_PIC_REPO）
  --ref <ref>          指定分支或标签（默认：${DEFAULT_REF}，支持 ARTICLE_TO_PIC_REF）
  --dry-run            仅打印将要安装的目标目录与文件清单，不写入磁盘
  -h, --help           显示帮助信息

默认行为（未传 --agents / --all / --dir）：
  总是安装到通用目录 ~/.agents/skills/${SKILL_NAME}，
  并自动检测本机已存在的 Agent 目录（~/.claude、~/.codex、~/.gemini、~/.gemini/config、~/.cursor）。

安全说明：
  仅复制 SKILL.md、AGENTS.md、LICENSE、THIRD_PARTY_NOTICES.md（如存在）、references/、scripts/（含 icons.js、内置图标数据、validate-publish.js 等）、templates/
  （自动排除 .git、node_modules、.DS_Store、Thumbs.db 及 example/、tests/ 等非运行文件），
  以临时目录切换方式幂等覆盖更新，绝不修改 ~/.config/${SKILL_NAME}/（或 %APPDATA%\\${SKILL_NAME}\\）中的配置与头像。`);
}

function log(msg) {
  console.log(msg);
}

function expandHomePath(input, homeDir = os.homedir()) {
  if (!input) return '';
  if (input === '~') return homeDir;
  if (input.startsWith('~/') || input.startsWith('~\\')) {
    return path.join(homeDir, input.slice(2));
  }
  return input;
}

function normalizeAgent(raw) {
  const key = String(raw || '').trim().toLowerCase();
  return AGENT_ALIASES[key] || null;
}

function getAgentSkillsDir(agent, homeDir = os.homedir()) {
  switch (agent) {
    case 'agents': return path.join(homeDir, '.agents', 'skills');
    case 'claude': return path.join(homeDir, '.claude', 'skills');
    case 'codex': return path.join(homeDir, '.codex', 'skills');
    case 'gemini': return path.join(homeDir, '.gemini', 'skills');
    case 'antigravity': return path.join(homeDir, '.gemini', 'config', 'skills');
    case 'cursor': return path.join(homeDir, '.cursor', 'skills');
    default: throw new Error(`不支持的 Agent: ${agent}`);
  }
}

function detectDefaultAgents(homeDir = os.homedir()) {
  const agents = ['agents'];
  const checks = [
    ['claude', path.join(homeDir, '.claude')],
    ['codex', path.join(homeDir, '.codex')],
    ['gemini', path.join(homeDir, '.gemini')],
    ['antigravity', path.join(homeDir, '.gemini', 'config')],
    ['cursor', path.join(homeDir, '.cursor')],
  ];
  for (const [name, dirPath] of checks) {
    if (fs.existsSync(dirPath)) {
      agents.push(name);
    }
  }
  return agents;
}

function getDefaultConfigPath(homeDir = os.homedir()) {
  if (process.env.ARTICLE_TO_PIC_CONFIG) {
    return path.resolve(expandHomePath(process.env.ARTICLE_TO_PIC_CONFIG, homeDir));
  }
  if (process.platform === 'win32') {
    const appData = process.env.APPDATA || path.join(homeDir, 'AppData', 'Roaming');
    return path.join(appData, SKILL_NAME, 'config.json');
  }
  const xdgConfig = process.env.XDG_CONFIG_HOME || path.join(homeDir, '.config');
  return path.join(xdgConfig, SKILL_NAME, 'config.json');
}

function isValidSkillDir(dir) {
  if (!dir || !fs.existsSync(dir)) return false;
  for (const entry of REQUIRED_ENTRIES) {
    const full = path.join(dir, entry);
    if (!fs.existsSync(full)) return false;
    const stat = fs.statSync(full);
    if (entry.endsWith('.md')) {
      if (!stat.isFile()) return false;
    } else if (!stat.isDirectory()) {
      return false;
    }
  }
  return true;
}

function realOrResolved(p) {
  const abs = path.resolve(p);
  try {
    return fs.realpathSync(abs);
  } catch {
    return abs;
  }
}

function isSameOrSubPath(parent, child) {
  const rel = path.relative(parent, child);
  return rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel));
}

function hasCommand(cmd) {
  try {
    execFileSync(cmd, ['--version'], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

function fetchRemoteSource(repo, ref, tmpWork) {
  const archive = path.join(tmpWork, 'source.tar.gz');
  const extracted = path.join(tmpWork, 'extracted');
  const url = `https://codeload.github.com/${repo}/tar.gz/${ref}`;
  const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || '';

  if (hasCommand('curl') && hasCommand('tar')) {
    log(`正在下载 ${repo}@${ref} ...`);
    const curlArgs = ['-fsSL'];
    if (token) {
      curlArgs.push('-H', `Authorization: Bearer ${token}`);
    }
    curlArgs.push(url, '-o', archive);
    try {
      execFileSync('curl', curlArgs, { stdio: 'ignore' });
      fs.mkdirSync(extracted, { recursive: true });
      execFileSync('tar', ['-xzf', archive, '-C', extracted, '--strip-components=1'], { stdio: 'ignore' });
      if (!isValidSkillDir(extracted)) {
        throw new Error(`下载的仓库内容不完整，缺少 ${REQUIRED_ENTRIES.join(' / ')}`);
      }
      return extracted;
    } catch {
      fs.rmSync(archive, { force: true });
      fs.rmSync(extracted, { recursive: true, force: true });
    }
  }

  if (hasCommand('git')) {
    const repoDir = path.join(tmpWork, 'repo');
    log(`直接下载不可用（可能为私有仓库），尝试通过 git 拉取 ${repo}@${ref} ...`);
    try {
      execFileSync(
        'git',
        ['clone', '--depth', '1', '--branch', ref, `https://github.com/${repo}.git`, repoDir],
        {
          stdio: 'ignore',
          env: { ...process.env, GIT_TERMINAL_PROMPT: '0' },
        },
      );
      if (!isValidSkillDir(repoDir)) {
        throw new Error(`克隆的仓库内容不完整，缺少 ${REQUIRED_ENTRIES.join(' / ')}`);
      }
      return repoDir;
    } catch {
      fs.rmSync(repoDir, { recursive: true, force: true });
    }
  }

  if (hasCommand('gh')) {
    const ghRepoDir = path.join(tmpWork, 'gh-repo');
    log(`尝试通过 gh CLI 下载 ${repo}@${ref} ...`);
    try {
      execFileSync(
        'gh',
        ['repo', 'clone', repo, ghRepoDir, '--', '--depth', '1', '--branch', ref],
        { stdio: 'ignore' },
      );
      if (!isValidSkillDir(ghRepoDir)) {
        throw new Error(`克隆的仓库内容不完整，缺少 ${REQUIRED_ENTRIES.join(' / ')}`);
      }
      return ghRepoDir;
    } catch {
      fs.rmSync(ghRepoDir, { recursive: true, force: true });
    }
  }

  throw new Error(
    `无法获取 ${repo}@${ref}（若为私有仓库，请先配置 git 凭据、执行 gh auth login、设置 GITHUB_TOKEN，或使用 --source 指定本地目录）`,
  );
}

function getRuntimeEntries(srcDir) {
  const entries = [...REQUIRED_ENTRIES];
  for (const entry of OPTIONAL_ENTRIES) {
    if (fs.existsSync(path.join(srcDir, entry))) {
      entries.push(entry);
    }
  }
  return entries;
}

function copyFiltered(src, dest) {
  const stat = fs.lstatSync(src);
  if (stat.isDirectory()) {
    fs.mkdirSync(dest, { recursive: true });
    for (const item of fs.readdirSync(src, { withFileTypes: true })) {
      if (IGNORED_NAMES.has(item.name)) continue;
      copyFiltered(path.join(src, item.name), path.join(dest, item.name));
    }
    return;
  }
  if (stat.isSymbolicLink()) {
    const target = fs.readlinkSync(src);
    fs.symlinkSync(target, dest);
    return;
  }
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
  fs.chmodSync(dest, stat.mode);
}

function removeExistingTarget(dest) {
  let stat = null;
  try {
    stat = fs.lstatSync(dest);
  } catch (err) {
    if (err && err.code === 'ENOENT') return;
    throw err;
  }
  if (stat.isSymbolicLink() || stat.isFile()) {
    fs.unlinkSync(dest);
  } else {
    fs.rmSync(dest, { recursive: true, force: true });
  }
}

function copySkillToTarget(srcDir, destDir, dryRun = false) {
  const srcReal = realOrResolved(srcDir);
  const destAbs = path.resolve(destDir);
  const parentDir = path.dirname(destAbs);
  const parentReal = fs.existsSync(parentDir) ? realOrResolved(parentDir) : parentDir;
  const destRealCheck = fs.existsSync(destAbs)
    ? realOrResolved(destAbs)
    : path.join(parentReal, path.basename(destAbs));

  if (isSameOrSubPath(srcReal, destRealCheck) || isSameOrSubPath(destRealCheck, srcReal)) {
    throw new Error(`拒绝覆盖源目录或存在包含关系的路径: ${destAbs} (source: ${srcReal})`);
  }

  const entries = getRuntimeEntries(srcDir);
  if (dryRun) {
    log(`[dry-run] 将安装到: ${destAbs}`);
    log(`[dry-run] 将复制条目: ${entries.join(', ')}`);
    return { dest: destAbs, entries, dryRun: true };
  }

  fs.mkdirSync(parentDir, { recursive: true });
  const stage = path.join(parentDir, `.${path.basename(destAbs)}.tmp.${process.pid}.${Date.now()}`);
  fs.rmSync(stage, { recursive: true, force: true });
  fs.mkdirSync(stage, { recursive: true });

  try {
    for (const entry of entries) {
      copyFiltered(path.join(srcDir, entry), path.join(stage, entry));
    }
    removeExistingTarget(destAbs);
    fs.renameSync(stage, destAbs);
  } catch (err) {
    fs.rmSync(stage, { recursive: true, force: true });
    throw err;
  }

  log(`✓ 已安装: ${destAbs}`);
  return { dest: destAbs, entries, dryRun: false };
}

function parseArgs(argv) {
  const opts = {
    help: false,
    dryRun: false,
    installAll: false,
    agentsArg: '',
    targetDir: '',
    sourceDir: '',
    repo: DEFAULT_REPO,
    ref: DEFAULT_REF,
    repoExplicit: false,
    refExplicit: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === '-h' || token === '--help') {
      opts.help = true;
    } else if (token === '--dry-run') {
      opts.dryRun = true;
    } else if (token === '--all') {
      opts.installAll = true;
    } else if (token === '--agents') {
      if (i + 1 >= argv.length) throw new Error('--agents 需要参数（例如：--agents claude,codex,gemini,agents）');
      opts.agentsArg = argv[i + 1];
      i += 1;
    } else if (token.startsWith('--agents=')) {
      opts.agentsArg = token.slice('--agents='.length);
    } else if (token === '--dir' || token === '--target') {
      if (i + 1 >= argv.length) throw new Error(`${token} 需要目录路径`);
      opts.targetDir = argv[i + 1];
      i += 1;
    } else if (token.startsWith('--dir=')) {
      opts.targetDir = token.slice('--dir='.length);
    } else if (token.startsWith('--target=')) {
      opts.targetDir = token.slice('--target='.length);
    } else if (token === '--source') {
      if (i + 1 >= argv.length) throw new Error('--source 需要目录路径');
      opts.sourceDir = argv[i + 1];
      i += 1;
    } else if (token.startsWith('--source=')) {
      opts.sourceDir = token.slice('--source='.length);
    } else if (token === '--repo') {
      if (i + 1 >= argv.length) throw new Error('--repo 需要 owner/repo 参数');
      opts.repo = argv[i + 1];
      opts.repoExplicit = true;
      i += 1;
    } else if (token.startsWith('--repo=')) {
      opts.repo = token.slice('--repo='.length);
      opts.repoExplicit = true;
    } else if (token === '--ref') {
      if (i + 1 >= argv.length) throw new Error('--ref 需要分支或标签名');
      opts.ref = argv[i + 1];
      opts.refExplicit = true;
      i += 1;
    } else if (token.startsWith('--ref=')) {
      opts.ref = token.slice('--ref='.length);
      opts.refExplicit = true;
    } else {
      throw new Error(`未知参数: ${token}（使用 --help 查看用法）`);
    }
  }

  return opts;
}

function resolveTargets(opts, homeDir = os.homedir()) {
  if (opts.installAll && opts.agentsArg) {
    throw new Error('--all 与 --agents 不能同时使用');
  }

  const customDir = opts.targetDir || (
    !opts.installAll && !opts.agentsArg && process.env.ARTICLE_TO_PIC_INSTALL_DIR
      ? process.env.ARTICLE_TO_PIC_INSTALL_DIR
      : ''
  );

  if (opts.targetDir && (opts.installAll || opts.agentsArg)) {
    throw new Error('--dir/--target 不能与 --all 或 --agents 同时使用');
  }

  if (customDir) {
    const resolved = path.resolve(expandHomePath(customDir, homeDir));
    return [{ label: 'custom', dest: resolved }];
  }

  let agents = [];
  if (opts.installAll) {
    agents = [...SUPPORTED_AGENTS];
  } else if (opts.agentsArg) {
    const seen = new Set();
    for (const part of opts.agentsArg.split(',')) {
      if (!part.trim()) continue;
      const normalized = normalizeAgent(part);
      if (!normalized) {
        throw new Error(`不支持的 Agent 名称: ${part}（支持：${SUPPORTED_AGENTS.join(',')}）`);
      }
      if (!seen.has(normalized)) {
        seen.add(normalized);
        agents.push(normalized);
      }
    }
    if (agents.length === 0) {
      throw new Error('--agents 参数为空');
    }
  } else {
    agents = detectDefaultAgents(homeDir);
  }

  return agents.map(agent => ({
    label: agent,
    dest: path.join(getAgentSkillsDir(agent, homeDir), SKILL_NAME),
  }));
}

function runInstall(argv = process.argv.slice(2)) {
  const opts = parseArgs(argv);
  if (opts.help) {
    printHelp();
    return { help: true };
  }

  const homeDir = os.homedir();
  if (!homeDir) {
    throw new Error('无法确定用户主目录（HOME / USERPROFILE 未设置）');
  }

  const targets = resolveTargets(opts, homeDir);
  const packageRoot = path.resolve(__dirname, '..');
  let tmpWork = '';
  let resolvedSrc = '';

  try {
    if (opts.sourceDir) {
      const candidate = path.resolve(expandHomePath(opts.sourceDir, homeDir));
      if (!isValidSkillDir(candidate)) {
        throw new Error(`指定的 --source 目录缺少 ${REQUIRED_ENTRIES.join(' / ')}: ${candidate}`);
      }
      resolvedSrc = candidate;
    } else if (!opts.repoExplicit && !opts.refExplicit && isValidSkillDir(packageRoot)) {
      resolvedSrc = packageRoot;
    } else {
      tmpWork = fs.mkdtempSync(path.join(os.tmpdir(), `${SKILL_NAME}-install-`));
      resolvedSrc = fetchRemoteSource(opts.repo, opts.ref, tmpWork);
    }

    log(`Skill 名称: ${SKILL_NAME}`);
    log(`安装来源: ${resolvedSrc}`);
    log(`目标位置: ${targets.map(t => t.label).join(', ')}`);

    const results = targets.map(t => copySkillToTarget(resolvedSrc, t.dest, opts.dryRun));

    if (!opts.dryRun) {
      const cfgPath = getDefaultConfigPath(homeDir);
      const cfgDir = path.dirname(cfgPath);
      const cfgExists = fs.existsSync(cfgPath) || fs.existsSync(path.join(cfgDir, 'assets'));
      if (cfgExists) {
        log(`保留既有用户配置与资产: ${cfgDir}（未覆盖）`);
      } else {
        const exampleDir = results[0].dest;
        log(`提示: 首次使用请运行 node "${path.join(exampleDir, 'scripts', 'config.js')}" init 初始化账号与 workspace`);
      }
    }

    return {
      ok: true,
      source: resolvedSrc,
      targets: results,
      dryRun: opts.dryRun,
    };
  } finally {
    if (tmpWork && fs.existsSync(tmpWork)) {
      fs.rmSync(tmpWork, { recursive: true, force: true });
    }
  }
}

module.exports = {
  SKILL_NAME,
  SUPPORTED_AGENTS,
  REQUIRED_ENTRIES,
  OPTIONAL_ENTRIES,
  normalizeAgent,
  getAgentSkillsDir,
  detectDefaultAgents,
  getDefaultConfigPath,
  isValidSkillDir,
  parseArgs,
  resolveTargets,
  copySkillToTarget,
  runInstall,
};

if (require.main === module) {
  try {
    runInstall(process.argv.slice(2));
  } catch (err) {
    console.error(`错误: ${err.message}`);
    process.exit(1);
  }
}
