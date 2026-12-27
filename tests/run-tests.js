#!/usr/bin/env node
// article-to-pic 单元测试与冒烟测试（零外部依赖，使用 node:test + assert）
// 运行：node tests/run-tests.js

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { test } = require('node:test');

const {
  createDefaultConfig,
  loadConfig,
  saveConfig,
  validateConfig,
  copyAvatarAsset,
  resolveIdentity,
  buildIdentitySnippets,
  getDefaultConfigPath,
  GITIGNORE_START_MARKER,
  GITIGNORE_END_MARKER,
} = require('../scripts/config');
const { validateHtmlString, validateHtmlFile } = require('../scripts/validate-html');
const { validatePublishString, validatePublishFile } = require('../scripts/validate-publish');
const { parseDims, parseRenderArgs, findChromeExecutable, readPngSize } = require('../scripts/render-cards');
const { REQUIRED_ENTRIES } = require('../bin/install');

const REPO_ROOT = path.resolve(__dirname, '..');
const BASE_TOKENS_CSS = fs.readFileSync(path.join(REPO_ROOT, 'templates/base-tokens.css'), 'utf-8');

// 最小 1×1 PNG 二进制（用于测试头像复制与 base64 内联）
const TINY_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);

function makeTmpDir(prefix = 'a2p-test-') {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

function buildSampleHtml({ theme = 'ocean', headerHtml = '', followCardHtml = '', bodyExtra = '', imgTag = '' }) {
  return `<!DOCTYPE html>
<html lang="zh-CN" data-theme="${theme}">
<head>
<meta charset="UTF-8">
<style>
${BASE_TOKENS_CSS}
</style>
</head>
<body>
<div class="card" id="c1" data-name="01-cover">
  ${headerHtml}
  <div class="eyebrow">前端实战</div>
  <h1 class="cover-title">前端如何使用 <span class="hl">SSE</span>？</h1>
  <p class="cover-subtitle">从 EventSource 握手到断线重连</p>
  <div class="body-text">
    <p>SSE 基于标准 HTTP 长连接，适合 AI 流式输出、日志推送与实时通知。</p>
    ${bodyExtra}
  </div>
  ${imgTag}
  <footer class="card-footer">
    <span>01 / 02</span>
    <span>前端实战 · SSE</span>
  </footer>
</div>
<div class="card" id="c2" data-name="02-ending">
  ${headerHtml}
  <h2 class="section-title">总结一下</h2>
  <div class="quote-box">只需要单向推送时，SSE 往往比 WebSocket 更轻更稳。</div>
  <div class="comment-cta">
    <div class="comment-cta-label">评论区聊聊</div>
    <div class="comment-cta-text">你在流式输出场景优先选 SSE 还是 WebSocket？</div>
  </div>
  ${followCardHtml}
  <footer class="card-footer">
    <span>02 / 02</span>
    <span>前端实战 · SSE</span>
  </footer>
</div>
</body>
</html>`;
}

test('config: default path is outside the skill repository', () => {
  const defaultPath = getDefaultConfigPath();
  assert.equal(defaultPath.startsWith(REPO_ROOT), false, '配置文件不应放在 Skill 仓库目录内');
});

test('config: non-interactive init persists config & copies avatar asset', () => {
  const dir = makeTmpDir();
  try {
    const cfgPath = path.join(dir, 'user-cfg', 'config.json');
    const srcAvatar = path.join(dir, 'me.png');
    fs.writeFileSync(srcAvatar, TINY_PNG);

    const rawOut = execFileSync(process.execPath, [
      path.join(REPO_ROOT, 'scripts/config.js'),
      'init', '--non-interactive',
      '--config', cfgPath,
      '--id', '前端小墨',
      '--avatar', srcAvatar,
      '--comment-cta', 'on',
      '--comment-text', '欢迎聊聊你的方案',
      '--follow-cta', 'on',
      '--follow-text', '关注我，持续拆解前端实战',
      '--aigc-mode', 'external',
      '--aigc-provider', 'mock-provider',
      '--aigc-api-key-env', 'MOCK_IMAGE_KEY',
      '--theme', 'ocean',
      '--platform', 'xhs',
    ], { encoding: 'utf-8' });

    const res = JSON.parse(rawOut);
    assert.equal(res.ok, true);
    assert.equal(res.config.profile.id, '前端小墨');
    assert.equal(res.config.profile.avatar.enabled, true);
    assert.equal(fs.existsSync(res.config.profile.avatar.path), true);
    assert.notEqual(res.config.profile.avatar.path, srcAvatar, '应复制到托管目录');
    assert.equal(res.config.aigc.mode, 'external');
    assert.equal(res.config.aigc.apiKeyEnv, 'MOCK_IMAGE_KEY');
    assert.equal(res.config.style.defaultTheme, 'ocean');

    // 删除原图后托管副本仍可正常内联
    fs.unlinkSync(srcAvatar);
    const snippetOut = execFileSync(process.execPath, [
      path.join(REPO_ROOT, 'scripts/config.js'),
      'snippet', '--config', cfgPath, '--inline-avatar', '--series', 'SSE 实战',
    ], { encoding: 'utf-8' });
    const snippet = JSON.parse(snippetOut);
    assert.equal(snippet.identityState, 'avatar-and-id');
    assert.match(snippet.headerHtml, /data:image\/png;base64,/);
    assert.match(snippet.headerHtml, /前端小墨/);
    assert.match(snippet.followCardHtml, /follow-card/);
    assert.match(snippet.followCardHtml, /关注我，持续拆解前端实战/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('config: rejects plaintext API keys in apiKeyEnv', () => {
  const cfg = createDefaultConfig();
  cfg.aigc.mode = 'external';
  cfg.aigc.apiKeyEnv = 'sk-1234567890secret';
  const check = validateConfig(cfg);
  assert.equal(check.ok, false);
  assert.match(check.errors.join('\n'), /严禁填入真实密钥/);
});

test('config: graceful degradation across all identity states', () => {
  // 1) 未配置任何信息
  const empty = buildIdentitySnippets(createDefaultConfig());
  assert.equal(empty.identityState, 'none');
  assert.equal(empty.headerHtml, '');
  assert.equal(empty.followCardHtml, '');

  // 2) 仅 ID（无头像）
  const idOnlyCfg = createDefaultConfig();
  idOnlyCfg.profile.id = '无头像测试<号>';
  idOnlyCfg.followCta.enabled = true;
  const idOnly = buildIdentitySnippets(idOnlyCfg);
  assert.equal(idOnly.identityState, 'id-only');
  assert.match(idOnly.headerHtml, /无头像测试&lt;号&gt;/);
  assert.doesNotMatch(idOnly.headerHtml, /<img/);
  assert.doesNotMatch(idOnly.followCardHtml, /<img/);
  assert.match(idOnly.followCardHtml, /follow-card-btn/);

  // 3) 头像文件已缺失 → 自动降级且不出现破图
  const missingAvatarCfg = createDefaultConfig();
  missingAvatarCfg.profile.id = '丢失头像账号';
  missingAvatarCfg.profile.avatar = { enabled: true, path: '/nonexistent/avatar.png', sourcePath: '', alt: '' };
  missingAvatarCfg.followCta.enabled = true;
  const degraded = buildIdentitySnippets(missingAvatarCfg);
  assert.equal(degraded.identityState, 'id-only');
  assert.equal(degraded.warnings.length > 0, true);
  assert.doesNotMatch(degraded.headerHtml, /<img/);
  assert.doesNotMatch(degraded.followCardHtml, /<img/);

  // 4) 开启关注但均未配置 → 无空头像占位，仅保留文案提示条
  const textOnlyFollowCfg = createDefaultConfig();
  textOnlyFollowCfg.followCta.enabled = true;
  textOnlyFollowCfg.followCta.text = '关注看更多';
  const textOnly = buildIdentitySnippets(textOnlyFollowCfg);
  assert.equal(textOnly.headerHtml, '');
  assert.match(textOnly.followCardHtml, /关注看更多/);
  assert.doesNotMatch(textOnly.followCardHtml, /follow-card-avatar/);
  assert.doesNotMatch(textOnly.followCardHtml, /follow-card-btn/);

  // 5) 关闭关注开关 → 不渲染尾卡
  const followOffCfg = createDefaultConfig();
  followOffCfg.profile.id = '测试号';
  followOffCfg.followCta.enabled = false;
  const followOff = buildIdentitySnippets(followOffCfg);
  assert.equal(followOff.followCardHtml, '');
});

test('config: copyAvatarAsset supports remote URL without touching disk', () => {
  const res = copyAvatarAsset('https://example.com/avatar.png', '/tmp/cfg/config.json', true);
  assert.equal(res.enabled, true);
  assert.equal(res.path, 'https://example.com/avatar.png');
});

test('validate-html: catches placeholders, missing img, overflow:scroll, full-card AI, and config mismatch', () => {
  const htmlBad = `
    <!DOCTYPE html><html><head><style>
      .card { overflow-y: scroll; }
      .body-text { font-size: 26px; text-align: justify; }
    </style></head><body>
      <div class="card" id="c1" data-name="01-cover">
        <p>{{unresolved}}</p>
        <img src="assets/missing.png" data-role="full-card" />
        <img src="" />
      </div>
    </body></html>`;
  const res = validateHtmlString(htmlBad, { baseDir: makeTmpDir() });
  assert.equal(res.ok, false);
  const joined = res.errors.join('\n');
  assert.match(joined, /--card-w/);
  assert.match(joined, /overflow: scroll/);
  assert.match(joined, /占位符/);
  assert.match(joined, /空 src/);
  assert.match(joined, /本地图片文件不存在/);
  assert.match(joined, /data-role="full-card"/);
  assert.match(res.warnings.join('\n'), /justify/);
  assert.match(res.warnings.join('\n'), /正文字号过小/);

  // 配置了身份信息但 HTML 漏放 .identity-bar → 报错
  const cfgWithId = createDefaultConfig();
  cfgWithId.profile.id = '前端小墨';
  const missingBarHtml = buildSampleHtml({ headerHtml: '', followCardHtml: '' });
  const mismatch = validateHtmlString(missingBarHtml, { config: cfgWithId });
  assert.equal(mismatch.ok, false);
  assert.match(mismatch.errors.join('\n'), /缺少 \.identity-bar/);
});

test('render-cards: CLI arg parsing works regardless of flag order and validates size/platform', () => {
  const parsed1 = parseRenderArgs(['--out', 'dist-png', '--platform', 'douyin', 'html/cards.html']);
  assert.equal(parsed1.htmlInput, 'html/cards.html');
  assert.equal(parsed1.outInput, 'dist-png');
  assert.equal(parsed1.dims.w, 1080);
  assert.equal(parsed1.dims.h, 1920);

  const parsed2 = parseRenderArgs(['html/cards.html', '--size', '1200x1600', '--scale', '1', '--strict']);
  assert.equal(parsed2.dims.platform, 'custom');
  assert.equal(parsed2.dims.w, 1200);
  assert.equal(parsed2.dims.h, 1600);
  assert.equal(parsed2.scale, 1);
  assert.equal(parsed2.strict, true);

  assert.throws(() => parseDims('unknown', null), /未知平台/);
  assert.throws(() => parseDims('xhs', 'badsize'), /--size 格式无效/);
});

test('e2e render smoke: renders with & without avatar/ID and detects overflow & broken image', { skip: !findChromeExecutable(null) || typeof WebSocket !== 'function' }, () => {
  const dir = makeTmpDir('a2p-render-');
  try {
    // 场景 A：有头像 + ID + 关注尾卡
    const avatarFile = path.join(dir, 'avatar.png');
    fs.writeFileSync(avatarFile, TINY_PNG);
    const cfgPath = path.join(dir, 'cfg', 'config.json');
    const cfg = createDefaultConfig();
    cfg.profile.id = '前端小墨';
    cfg.profile.avatar = copyAvatarAsset(avatarFile, cfgPath, true);
    cfg.followCta.enabled = true;
    cfg.followCta.text = '关注我，持续拆解前端实战';
    saveConfig(cfg, cfgPath);

    const snippetWith = buildIdentitySnippets(loadConfig(cfgPath).config, { inlineAvatar: true, series: 'SSE 实战' });
    const htmlWithPath = path.join(dir, 'with-id.html');
    fs.writeFileSync(htmlWithPath, buildSampleHtml({
      theme: 'ocean',
      headerHtml: snippetWith.headerHtml,
      followCardHtml: snippetWith.followCardHtml,
    }));

    const outWith = path.join(dir, 'png-with');
    const renderOutWith = execFileSync(process.execPath, [
      path.join(REPO_ROOT, 'scripts/render-cards.js'),
      htmlWithPath, '--out', outWith, '--platform', 'xhs', '--scale', '1', '--config', cfgPath, '--strict',
    ], { encoding: 'utf-8' });
    const reportWith = JSON.parse(renderOutWith);
    assert.equal(reportWith.cardCount, 2);
    assert.equal(reportWith.domIssues.length, 0);
    assert.equal(typeof reportWith.cards[0].footerGapPx, 'number');
    assert.equal(reportWith.cards[0].footerGapPx >= 24, true);
    assert.equal(reportWith.cards[0].footerGapPx, reportWith.cards[0].footerTop - reportWith.cards[0].contentBottom);
    assert.equal(typeof reportWith.cards[1].footerGapPx, 'number');
    assert.equal(reportWith.cards[1].footerGapPx >= 24, true);
    assert.equal(reportWith.cards[1].footerGapPx, reportWith.cards[1].footerTop - reportWith.cards[1].contentBottom);
    const png1 = readPngSize(path.join(outWith, '01-cover.png'));
    assert.equal(png1.pixelWidth, 1080);
    assert.equal(png1.pixelHeight, 1440);

    // 场景 B：未配置头像 + ID（优雅降级，无空占位、无报错）
    const emptyCfgPath = path.join(dir, 'cfg-empty', 'config.json');
    saveConfig(createDefaultConfig(), emptyCfgPath);
    const snippetWithout = buildIdentitySnippets(loadConfig(emptyCfgPath).config);
    const htmlWithoutPath = path.join(dir, 'without-id.html');
    fs.writeFileSync(htmlWithoutPath, buildSampleHtml({
      theme: 'coral',
      headerHtml: snippetWithout.headerHtml,
      followCardHtml: snippetWithout.followCardHtml,
    }));

    const outWithout = path.join(dir, 'png-without');
    const renderOutWithout = execFileSync(process.execPath, [
      path.join(REPO_ROOT, 'scripts/render-cards.js'),
      htmlWithoutPath, '--out', outWithout, '--platform', 'xhs', '--scale', '1', '--config', emptyCfgPath, '--strict',
    ], { encoding: 'utf-8' });
    const reportWithout = JSON.parse(renderOutWithout);
    assert.equal(reportWithout.cardCount, 2);
    assert.equal(reportWithout.domIssues.length, 0);
    assert.equal(fs.existsSync(path.join(outWithout, 'checklist.json')), true);

    // 场景 C：故意制造溢出，验证默认退出码非零（无需 --strict）且 --allow-issues 可放行调试
    const overflowHtmlPath = path.join(dir, 'overflow.html');
    fs.writeFileSync(overflowHtmlPath, buildSampleHtml({
      bodyExtra: '<div style="height:1600px;background:#eee;">溢出测试块</div>',
    }));
    let overflowExitCode = 0;
    let overflowStdout = '';
    try {
      overflowStdout = execFileSync(process.execPath, [
        path.join(REPO_ROOT, 'scripts/render-cards.js'),
        overflowHtmlPath, '--check-only', '--platform', 'xhs',
      ], { encoding: 'utf-8' });
    } catch (err) {
      overflowExitCode = err.status;
      overflowStdout = err.stdout || '';
    }
    assert.notEqual(overflowExitCode, 0, '溢出时默认应返回非零退出码');
    const overflowReport = JSON.parse(overflowStdout);
    assert.equal(overflowReport.domIssues.some(i => i.type === 'overflow-y'), true);

    const allowOut = execFileSync(process.execPath, [
      path.join(REPO_ROOT, 'scripts/render-cards.js'),
      overflowHtmlPath, '--check-only', '--platform', 'xhs', '--allow-issues',
    ], { encoding: 'utf-8' });
    assert.equal(JSON.parse(allowOut).domIssues.some(i => i.type === 'overflow-y'), true);

    // 场景 D：故意制造 footerGapPx < 24（未溢出但净空过紧），验证默认返回非零退出码
    const tightHtmlPath = path.join(dir, 'tight-gap.html');
    fs.writeFileSync(tightHtmlPath, `<!DOCTYPE html><html lang="zh-CN" data-theme="ocean"><head><meta charset="UTF-8"><style>${BASE_TOKENS_CSS}</style></head><body>
      <div class="card" id="c1" data-name="01-tight">
        <div style="height: 1295px; margin-bottom: -40px; background: #eee;">净空测试块</div>
        <footer class="card-footer"><span>01 / 01</span><span>测试</span></footer>
      </div>
    </body></html>`);
    let tightExitCode = 0;
    let tightStdout = '';
    try {
      tightStdout = execFileSync(process.execPath, [
        path.join(REPO_ROOT, 'scripts/render-cards.js'),
        tightHtmlPath, '--check-only', '--platform', 'xhs',
      ], { encoding: 'utf-8' });
    } catch (err) {
      tightExitCode = err.status;
      tightStdout = err.stdout || '';
    }
    assert.notEqual(tightExitCode, 0, 'footerGapPx < 24 时默认应返回非零退出码');
    const tightReport = JSON.parse(tightStdout);
    assert.equal(tightReport.cards[0].footerGapPx < 24, true);
    assert.equal(tightReport.domIssues.some(i => i.type === 'footer-gap-tight'), true);

    // 验证 validate-html 直接通过文件检查
    const staticOk = validateHtmlFile(htmlWithPath, { config: loadConfig(cfgPath).config });
    assert.equal(staticOk.ok, true);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('validate-html v0.4.1: missing stylesheet, placeholder/wrong ID, follow-card position/count, style font-size, punctuation', () => {
  const dir = makeTmpDir('a2p-val041-');
  try {
    // 1) 外链 CSS 缺失报错
    const cssMissingHtml = `<!DOCTYPE html><html><head>
      <link rel="stylesheet" href="missing-base-tokens.css">
    </head><body>
      <div class="card" id="c1" data-name="01-cover"><h1 class="cover-title">前端如何使用 SSE?</h1></div>
    </body></html>`;
    const r1 = validateHtmlString(cssMissingHtml, { baseDir: dir });
    assert.equal(r1.ok, false);
    assert.match(r1.errors.join('\n'), /外链 CSS 文件不存在/);
    assert.match(r1.warnings.join('\n'), /半角标点/);

    // 2) .identity-bar 占位词与配置 ID 不匹配报错
    const cfg = createDefaultConfig();
    cfg.profile.id = '前端小墨';
    cfg.followCta.enabled = true;
    const badIdHtml = `<!DOCTYPE html><html><head><style>${BASE_TOKENS_CSS}</style></head><body>
      <div class="card" id="c1" data-name="01-cover">
        <header class="identity-bar"><span class="identity-name">占位</span></header>
        <section class="follow-card"><div class="follow-card-name">前端小墨</div></section>
      </div>
      <div class="card" id="c2" data-name="02-ending">
        <header class="identity-bar"><span class="identity-name">错误账号</span></header>
        <section class="follow-card"><div class="follow-card-name">示例账号</div></section>
      </div>
    </body></html>`;
    const r2 = validateHtmlString(badIdHtml, { baseDir: dir, config: cfg });
    assert.equal(r2.ok, false);
    const e2 = r2.errors.join('\n');
    assert.match(e2, /疑似占位词/);
    assert.match(e2, /的 ID 与配置「前端小墨」不精确匹配/);
    assert.match(e2, /检测到 2 个 \.follow-card/);
    assert.match(e2, /必须放在最后一张卡片/);

    // 3) <style> 块内正文选择器字号 < 32px 检测（忽略辅助选择器）
    const styleFontHtml = `<!DOCTYPE html><html><head><style>
      :root { --card-w: 1080px; --card-h: 1440px; --pad-bottom: 104px; }
      .card p { font-size: 26px; }
      .code-frame code { font-size: 22px; }
      .card-footer { font-size: 24px; }
      .badge { font-size: 24px; }
    </style></head><body>
      <div class="card" id="c1" data-name="01-cover"><p>正文过小</p></div>
    </body></html>`;
    const r3 = validateHtmlString(styleFontHtml, { baseDir: dir });
    assert.equal(r3.ok, true);
    assert.equal(r3.warnings.length, 1, `应只报 .card p 字号过小，实际: ${JSON.stringify(r3.warnings)}`);
    assert.match(r3.warnings[0], /\.card p/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('base-tokens.css v0.4.1: includes mix-blend-mode multiply and lightweight .comment-cta', () => {
  assert.match(BASE_TOKENS_CSS, /\.aigc-slot\s+img\s*\{[^}]*mix-blend-mode\s*:\s*multiply/i);
  assert.match(BASE_TOKENS_CSS, /\.comment-cta\s*\{/);
});

test('config v0.4.2: workspace + git init + managed .gitignore (git check-ignore verified, idempotent, safe)', () => {
  const dir = makeTmpDir('a2p-ws-');
  try {
    const cfgPath = path.join(dir, 'cfg', 'config.json');
    const wsPath = path.join(dir, 'my-workspace');

    // 1) 启用 workspace + --git-init on
    const res1 = JSON.parse(execFileSync(process.execPath, [
      path.join(REPO_ROOT, 'scripts/config.js'),
      'init', '--non-interactive',
      '--config', cfgPath,
      '--workspace', wsPath,
      '--git-init', 'on',
    ], { encoding: 'utf-8' }));

    assert.equal(res1.ok, true);
    assert.equal(res1.workspaceSetup.gitInitialized, true);
    assert.equal(res1.workspaceSetup.gitignoreUpdated, true);
    assert.equal(res1.config.workspace.path, wsPath);
    assert.equal(res1.config.workspace.git.enabled, true);
    assert.equal(res1.config.workspace.git.gitignoreManaged, true);
    assert.equal(fs.existsSync(path.join(wsPath, '.git')), true);
    assert.equal(fs.existsSync(path.join(wsPath, '.gitignore')), true);

    const checkIgnored = relPath => {
      try {
        execFileSync('git', ['check-ignore', '-q', '--no-index', relPath], { cwd: wsPath });
        return true;
      } catch (err) {
        if (err.status === 1) return false;
        throw err;
      }
    };

    for (const ignored of [
      'png/01-cover.png',
      'post-1/png/checklist.json',
      'html/assets/doodle.png',
      'audit/browser-check.json',
      'tmp/cache.txt',
      'run.log',
      'clip.mp4',
      '.DS_Store',
    ]) {
      assert.equal(checkIgnored(ignored), true, `应被忽略: ${ignored}`);
    }

    for (const kept of [
      'html/cards.html',
      'html/base-tokens.css',
      'outline.md',
      'publish.md',
      'html/assets/icon.svg',
      'scripts/helper.js',
      'meta.json',
    ]) {
      assert.equal(checkIgnored(kept), false, `不应被忽略: ${kept}`);
    }

    // 2) 幂等性：保留用户自定义规则且不重复追加受管块，不重建已有 .git
    const giPath = path.join(wsPath, '.gitignore');
    const customRule = 'private-notes/\n';
    fs.writeFileSync(giPath, customRule + fs.readFileSync(giPath, 'utf-8'), 'utf-8');
    const res2 = JSON.parse(execFileSync(process.execPath, [
      path.join(REPO_ROOT, 'scripts/config.js'),
      'init', '--non-interactive',
      '--config', cfgPath,
      '--workspace', wsPath,
      '--init-git',
    ], { encoding: 'utf-8' }));
    assert.equal(res2.workspaceSetup.gitInitialized, false);
    const giContent = fs.readFileSync(giPath, 'utf-8');
    assert.equal(giContent.includes('private-notes/'), true);
    assert.equal(giContent.split(GITIGNORE_START_MARKER).length - 1, 1);
    assert.equal(giContent.split(GITIGNORE_END_MARKER).length - 1, 1);

    // 3) validate 透传并通过；snippet 透传 workspace
    const valOut = JSON.parse(execFileSync(process.execPath, [
      path.join(REPO_ROOT, 'scripts/config.js'),
      'validate', '--config', cfgPath,
    ], { encoding: 'utf-8' }));
    assert.equal(valOut.ok, true);
    assert.equal(valOut.warnings.length, 0);
    const snipOut = JSON.parse(execFileSync(process.execPath, [
      path.join(REPO_ROOT, 'scripts/config.js'),
      'snippet', '--config', cfgPath,
    ], { encoding: 'utf-8' }));
    assert.equal(snipOut.workspace.path, wsPath);

    // 4) --git-init off 创建目录但不建 .git / .gitignore
    const wsNoGit = path.join(dir, 'ws-no-git');
    const cfgNoGit = path.join(dir, 'cfg-nogit', 'config.json');
    const resNoGit = JSON.parse(execFileSync(process.execPath, [
      path.join(REPO_ROOT, 'scripts/config.js'),
      'init', '--non-interactive',
      '--config', cfgNoGit,
      '--workspace', wsNoGit,
      '--git-init', 'off',
    ], { encoding: 'utf-8' }));
    assert.equal(fs.existsSync(wsNoGit), true);
    assert.equal(fs.existsSync(path.join(wsNoGit, '.git')), false);
    assert.equal(fs.existsSync(path.join(wsNoGit, '.gitignore')), false);
    assert.equal(resNoGit.config.workspace.git.enabled, false);

    // 5) 安全边界：误设 workspace 在 Skill 仓库内时拒绝自动 git init / 覆写 .gitignore
    const cfgBadWs = path.join(dir, 'cfg-bad', 'config.json');
    const insideRepo = path.join(REPO_ROOT, 'temp-unsafe-ws-should-not-exist');
    const resBad = JSON.parse(execFileSync(process.execPath, [
      path.join(REPO_ROOT, 'scripts/config.js'),
      'init', '--non-interactive',
      '--config', cfgBadWs,
      '--workspace', insideRepo,
      '--git-init', 'on',
    ], { encoding: 'utf-8' }));
    assert.equal(resBad.workspaceSetup.skippedInsideRepo, true);
    assert.equal(fs.existsSync(insideRepo), false);
    assert.match(resBad.warnings.join('\n'), /拒绝在 Skill 仓库目录内/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('validate-html v0.4.2: exact ID match on identity-bar & follow-card, and commentCta required on tail card', () => {
  const cfg = createDefaultConfig();
  cfg.profile.id = '前端小墨';
  cfg.commentCta.enabled = true;
  cfg.followCta.enabled = true;

  const forgedHtml = `<!DOCTYPE html><html><head><style>${BASE_TOKENS_CSS}</style></head><body>
    <div class="card" id="c1" data-name="01-cover">
      <header class="identity-bar"><span class="identity-name">前端小墨二号</span></header>
    </div>
    <div class="card" id="c2" data-name="02-ending">
      <header class="identity-bar"><span class="identity-name">前端小墨</span></header>
      <section class="follow-card"><div class="follow-card-name">前端小墨二号</div></section>
    </div>
  </body></html>`;

  const res = validateHtmlString(forgedHtml, { config: cfg });
  assert.equal(res.ok, false);
  const errs = res.errors.join('\n');
  assert.match(errs, /\.identity-bar 的 ID 与配置「前端小墨」不精确匹配: 01-cover/);
  assert.match(errs, /\.follow-card 的 ID 与配置「前端小墨」不精确匹配/);
  assert.match(errs, /缺少 \.comment-cta/);
});

test('installer: dry-run, auto-detect, custom dir, runtime completeness, and config preservation', () => {
  const dir = makeTmpDir('a2p-install-');
  const fakeHome = path.join(dir, 'home');
  const env = { ...process.env, HOME: fakeHome };
  delete env.XDG_CONFIG_HOME;
  delete env.ARTICLE_TO_PIC_CONFIG;
  delete env.ARTICLE_TO_PIC_INSTALL_DIR;

  try {
    fs.mkdirSync(path.join(fakeHome, '.claude'), { recursive: true });
    fs.mkdirSync(path.join(fakeHome, '.cursor'), { recursive: true });

    const installBin = path.join(REPO_ROOT, 'bin/install.js');

    // 1) --help 退出 0
    const helpOut = execFileSync(process.execPath, [installBin, '--help'], { encoding: 'utf-8', env });
    assert.match(helpOut, /npx --yes github:Suvern\/article-to-pic/);

    // 2) --dry-run 不落盘且正确自动检测 agents + claude + cursor
    const dryOut = execFileSync(process.execPath, [installBin, '--dry-run'], { encoding: 'utf-8', env });
    assert.match(dryOut, /目标位置: agents, claude, cursor/);
    assert.equal(fs.existsSync(path.join(fakeHome, '.agents/skills/article-to-pic')), false);

    // 3) 预置用户配置，验证安装与覆盖升级均绝不修改
    const cfgDir = path.join(fakeHome, '.config/article-to-pic');
    const cfgFile = path.join(cfgDir, 'config.json');
    fs.mkdirSync(cfgDir, { recursive: true });
    const sentinel = JSON.stringify({ sentinel: 'do-not-touch', updatedAt: 'keep-me' });
    fs.writeFileSync(cfgFile, sentinel, 'utf-8');

    // 4) 实际安装到自动检测目录，验证包含运行必需条目且不含 example/tests/assets
    const runOut = execFileSync(process.execPath, [installBin], { encoding: 'utf-8', env });
    assert.match(runOut, /保留既有用户配置与资产/);
    const installed = path.join(fakeHome, '.agents/skills/article-to-pic');
    for (const entry of REQUIRED_ENTRIES) {
      assert.equal(fs.existsSync(path.join(installed, entry)), true, `缺少运行条目: ${entry}`);
    }
    assert.equal(fs.existsSync(path.join(installed, 'example')), false);
    assert.equal(fs.existsSync(path.join(installed, 'tests')), false);
    assert.equal(fs.existsSync(path.join(installed, 'assets')), false);
    assert.equal(fs.existsSync(path.join(fakeHome, '.claude/skills/article-to-pic/SKILL.md')), true);
    assert.equal(fs.existsSync(path.join(fakeHome, '.cursor/skills/article-to-pic/SKILL.md')), true);
    assert.equal(fs.existsSync(path.join(fakeHome, '.codex/skills/article-to-pic')), false);

    // 5) 在安装后的目录直接运行核心脚本
    const cfgPathOut = execFileSync(process.execPath, [path.join(installed, 'scripts/config.js'), 'path'], { encoding: 'utf-8', env }).trim();
    assert.equal(cfgPathOut, cfgFile);
    execFileSync(process.execPath, [path.join(installed, 'scripts/validate-html.js'), '--help'], { encoding: 'utf-8', env });
    execFileSync(process.execPath, [path.join(installed, 'scripts/render-cards.js'), '--help'], { encoding: 'utf-8', env });

    // 6) 再次覆盖安装到自定义 --dir（先放脏文件确认被原子替换）且用户配置仍未变
    const customDir = path.join(dir, 'custom-skill');
    fs.mkdirSync(customDir, { recursive: true });
    fs.writeFileSync(path.join(customDir, 'stale-file.txt'), 'old', 'utf-8');
    execFileSync(process.execPath, [installBin, '--dir', customDir], { encoding: 'utf-8', env });
    assert.equal(fs.existsSync(path.join(customDir, 'stale-file.txt')), false);
    assert.equal(fs.existsSync(path.join(customDir, 'SKILL.md')), true);

    // 重复覆盖默认目录，验证哨兵配置完好
    execFileSync(process.execPath, [installBin, '--all'], { encoding: 'utf-8', env });
    assert.equal(fs.existsSync(path.join(fakeHome, '.codex/skills/article-to-pic/SKILL.md')), true);
    assert.equal(fs.existsSync(path.join(fakeHome, '.gemini/skills/article-to-pic/SKILL.md')), true);
    assert.equal(fs.existsSync(path.join(fakeHome, '.gemini/config/skills/article-to-pic/SKILL.md')), true);
    assert.equal(fs.readFileSync(cfgFile, 'utf-8'), sentinel, '升级/重装严禁覆盖用户配置');

    // 7) 安全拒绝：--dir 指向源目录本身应失败
    assert.throws(
      () => execFileSync(process.execPath, [installBin, '--dir', REPO_ROOT], { stdio: 'pipe', env }),
    );
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('icons v0.5.0: bundled Phosphor duotone list, CN/EN search, themed SVG get, weights, and --help', () => {
  const iconsBin = path.join(REPO_ROOT, 'scripts/icons.js');

  // --help
  const helpOut = execFileSync(process.execPath, [iconsBin, '--help'], { encoding: 'utf-8' });
  assert.match(helpOut, /Phosphor Icons/);
  assert.match(helpOut, /fetch <prefix:name>/);

  // list --json（确认远超 36 枚）
  const listOut = JSON.parse(execFileSync(process.execPath, [iconsBin, 'list', '--json', '--limit', '5'], { encoding: 'utf-8' }));
  assert.equal(listOut.total >= 1500, true, `期望内置 >= 1500 枚图标，实际 ${listOut.total}`);
  assert.equal(listOut.license, 'MIT');
  assert.equal(listOut.icons.length, 5);
  assert.equal(listOut.categories.tech > 50, true);

  // 中英文别名搜索
  const cnServer = JSON.parse(execFileSync(process.execPath, [iconsBin, 'search', '服务器', '--json'], { encoding: 'utf-8' }));
  assert.equal(cnServer.results.some(r => r.name === 'hard-drives'), true);

  const enServer = JSON.parse(execFileSync(process.execPath, [iconsBin, 'search', 'server', '--json'], { encoding: 'utf-8' }));
  assert.equal(enServer.results.some(r => r.name === 'hard-drives'), true);

  const cnOffline = JSON.parse(execFileSync(process.execPath, [iconsBin, 'search', '断网', '--json'], { encoding: 'utf-8' }));
  assert.equal(cnOffline.results.some(r => r.name === 'wifi-slash'), true);

  const cnTemp = JSON.parse(execFileSync(process.execPath, [iconsBin, 'search', '温度', '--json'], { encoding: 'utf-8' }));
  assert.equal(cnTemp.results.some(r => r.name.includes('thermometer')), true);

  // get 输出合法 <svg> 且支持主题色与 soft 色替换
  const svgDefault = execFileSync(process.execPath, [iconsBin, 'get', 'hard-drives', '--size', '56', '--inline'], { encoding: 'utf-8' }).trim();
  assert.match(svgDefault, /^<svg\b[^>]*class="svg-icon"[^>]*width="56"[^>]*height="56"[^>]*>[\s\S]*<\/svg>$/);
  assert.match(svgDefault, /fill="currentColor"/);
  assert.match(svgDefault, /style="opacity:var\(--icon-soft-opacity, 0\.2\)"/);

  const svgThemed = execFileSync(process.execPath, [
    iconsBin, 'get', 'thermometer-hot',
    '--color', '#2E7EB3', '--soft', '#E3F0F9', '--size', '40', '--inline',
  ], { encoding: 'utf-8' }).trim();
  assert.match(svgThemed, /fill="#2E7EB3"/);
  assert.match(svgThemed, /fill="#E3F0F9"/);

  const svgBold = execFileSync(process.execPath, [iconsBin, 'get', 'check-circle', '--weight', 'bold', '--color', '#2B7E58'], { encoding: 'utf-8' }).trim();
  assert.match(svgBold, /data-weight="bold"/);
  assert.match(svgBold, /stroke="#2B7E58"/);
  assert.doesNotMatch(svgBold, /--icon-soft/);

  // 找不到图标时退出非零并给出推荐
  assert.throws(
    () => execFileSync(process.execPath, [iconsBin, 'get', 'nonexistent-icon-xyz-999'], { stdio: 'pipe' }),
  );
});

test('validate-html v0.5.1: word budget upper/lower bounds, icon density (>5) & matrix exemption, plain-text, emoji, and 0 warnings on balanced cards', () => {
  const longText = '这是一段刻意写得很长用来测试单卡字数上限告警的正文内容，包含原因分析、实际做法与完整说明。'.repeat(6);
  const sixSvgs = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/></svg>'.repeat(6);
  const tenSvgs = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/></svg>'.repeat(10);
  const badHtml = `<!DOCTYPE html><html lang="zh-CN" data-theme="ocean"><head><meta charset="UTF-8"><style>${BASE_TOKENS_CSS}</style></head><body>
    <div class="card" id="c1" data-name="01-cover">
      <h1 class="cover-title">测试标题</h1>
      <p class="cover-subtitle">${'封面副标题确实很长用来触发七十字告警线'.repeat(5)}</p>
      <div class="icon">🚀</div>
      <footer class="card-footer"><span>01 / 06</span><span>测试</span></footer>
    </div>
    <div class="card" id="c2" data-name="02-text-only">
      <h2 class="section-title">纯文字卡片</h2>
      <div class="body-text"><p>${longText}</p></div>
      <div class="svg-icon-badge">🔥</div>
      <footer class="card-footer"><span>02 / 06</span><span>测试</span></footer>
    </div>
    <div class="card" id="c3" data-name="03-too-sparse">
      <h2 class="section-title">字太少</h2>
      <div class="diagram-frame"><svg viewBox="0 0 100 40"><rect width="80" height="20"/></svg></div>
      <div class="body-text"><p>只有一句话，没有原因也没有做法。</p></div>
      <footer class="card-footer"><span>03 / 06</span><span>测试</span></footer>
    </div>
    <div class="card" id="c4" data-name="04-icon-dense">
      <h2 class="section-title">图标过密测试卡片用来验证超过五个图标的告警规则</h2>
      <div class="body-text"><p>这里补充一段足够长度的正常正文内容，讲清楚为什么会出现这个问题以及具体的解决步骤，确保只触发图标过密告警而不触发字数偏少提示，方便精准验证校验逻辑。</p></div>
      ${sixSvgs}
      <footer class="card-footer"><span>04 / 06</span><span>测试</span></footer>
    </div>
    <div class="card" id="c5" data-name="05-matrix-exempt">
      <h2 class="section-title">九宫格矩阵豁免验证卡片标题</h2>
      <div class="body-text"><p>这里也有一段完整长度的正文说明，解释九宫格内各个经典食物风味的来源与核心特征，确保不会触发字数告警，并且因为带有矩阵容器类名所以十个图标也不会触发图标过密提示。</p></div>
      <div class="food-grid">${tenSvgs}</div>
      <footer class="card-footer"><span>05 / 06</span><span>测试</span></footer>
    </div>
    <div class="card" id="c6" data-name="06-ending">
      <h2 class="section-title">结尾</h2>
      <footer class="card-footer"><span>06 / 06</span><span>测试</span></footer>
    </div>
  </body></html>`;

  const badRes = validateHtmlString(badHtml);
  assert.equal(badRes.ok, true, 'v0.5.1 新增告警应为非阻断 warning');
  const warnText = badRes.warnings.join('\n');
  assert.match(warnText, /01-cover 封面可见字数偏多/);
  assert.match(warnText, /02-text-only 正文可见字数偏多/);
  assert.match(warnText, /02-text-only 缺乏视觉锚点（纯文字卡）/);
  assert.match(warnText, /03-too-sparse 信息偏少、建议补足原因\/做法/);
  assert.match(warnText, /04-icon-dense 图标偏密/);
  assert.doesNotMatch(warnText, /05-matrix-exempt 图标偏密/, '矩阵容器（.food-grid / .icon-grid）应豁免 >5 图标过密告警');
  assert.match(warnText, /Emoji/);

  // 黄金平衡：封面 35–60 字、内容卡 95–135 字 + 代码卡豁免下限 + 非矩阵 ≤5 SVG → 0 warnings
  const iconSvg = execFileSync(process.execPath, [path.join(REPO_ROOT, 'scripts/icons.js'), 'get', 'lightning', '--size', '40', '--inline'], { encoding: 'utf-8' }).trim();
  const cleanHtml = `<!DOCTYPE html><html lang="zh-CN" data-theme="ocean"><head><meta charset="UTF-8"><style>${BASE_TOKENS_CSS}</style></head><body>
    <div class="card" id="c1" data-name="01-cover">
      <h1 class="cover-title">一图看懂 <span class="hl">SSE</span> 原理</h1>
      <p class="cover-subtitle">从一次长连接握手到断线自动重连，搞清为什么流式输出更爱用它</p>
      <div class="diagram-frame"><svg viewBox="0 0 200 60"><circle cx="40" cy="30" r="20"/></svg></div>
      <footer class="card-footer"><span>01 / 03</span><span>SSE</span></footer>
    </div>
    <div class="card" id="c2" data-name="02-diagram">
      <h2 class="section-title">断线为什么能自动重连</h2>
      <div class="body-text"><p>浏览器收到每条消息时都会默默记住它的编号。一旦网络闪断，连接会在几秒后自动重新发起，并在请求头里带上最后收到的编号，告诉服务端从哪一条继续补发，开发者几乎不用手写重连定时器或去重队列。</p></div>
      <div class="diagram-frame"><div class="svg-icon-badge">${iconSvg}</div><svg viewBox="0 0 300 80"><text x="10" y="40">这部分SVG标签文字不计入正文字数预算用来确认剔除逻辑正常</text></svg></div>
      <footer class="card-footer"><span>02 / 03</span><span>SSE</span></footer>
    </div>
    <div class="card" id="c3" data-name="03-code-card">
      <h2 class="section-title">三行代码开启监听</h2>
      <div class="code-frame"><pre class="frame-body">const es = new EventSource('/stream');</pre></div>
      <div class="body-text"><p>自带重连与解析。</p></div>
      <footer class="card-footer"><span>03 / 03</span><span>SSE</span></footer>
    </div>
  </body></html>`;

  const cleanRes = validateHtmlString(cleanHtml);
  assert.equal(cleanRes.ok, true);
  assert.equal(cleanRes.warnings.length, 0, `平衡版 SVG 卡片应为 0 warnings，实际: ${JSON.stringify(cleanRes.warnings)}`);
  assert.equal(cleanRes.cardMetrics[1].svgCount, 2);
  assert.equal(cleanRes.cardMetrics[2].hasCodeBlock, true);

  // .icon-grid 也应豁免图标过密告警
  const iconGridHtml = `<!DOCTYPE html><html lang="zh-CN" data-theme="ocean"><head><meta charset="UTF-8"><style>${BASE_TOKENS_CSS}</style></head><body>
    <div class="card" id="c1" data-name="01-cover">
      <h1 class="cover-title">测试封面</h1>
      <div class="diagram-frame"><svg viewBox="0 0 40 40"></svg></div>
      <footer class="card-footer"><span>01 / 02</span><span>测试</span></footer>
    </div>
    <div class="card" id="c2" data-name="02-icon-grid">
      <h2 class="section-title">六大亮点概览</h2>
      <div class="body-text"><p>这里是一段用来保证正文信息充实的示例文字，解释这一版的核心定位、升级收益以及为什么推荐现有项目逐步评估并尝试接入新特性，避免出现字数过少的软提示。</p></div>
      <div class="icon-grid">${sixSvgs}</div>
      <footer class="card-footer"><span>02 / 02</span><span>测试</span></footer>
    </div>
  </body></html>`;
  const gridRes = validateHtmlString(iconGridHtml);
  assert.equal(gridRes.warnings.length, 0, `带 .icon-grid 的卡片应豁免图标过密告警，实际: ${JSON.stringify(gridRes.warnings)}`);
});

test('base-tokens.css v0.5.0: includes all SVG diagram & icon primitives', () => {
  for (const selector of [
    '.diagram-frame',
    '.svg-icon',
    '.svg-icon-badge',
    '.vs-grid',
    '.vs-bad',
    '.vs-good',
    '.stamp-badge',
    '.tape-strip',
    '.marker-highlight',
    '.decision-tree',
    '.gauge-bar',
    '.stat-meter',
    '.takeaway-line',
    '.symptom-matrix',
  ]) {
    assert.equal(BASE_TOKENS_CSS.includes(selector), true, `base-tokens.css 缺少组件类: ${selector}`);
  }
});

test('installer v0.5.0: installed copy runs scripts/icons.js and includes THIRD_PARTY_NOTICES.md', () => {
  const dir = makeTmpDir('a2p-inst050-');
  const installTarget = path.join(dir, 'installed-skill');
  try {
    execFileSync(process.execPath, [path.join(REPO_ROOT, 'bin/install.js'), '--dir', installTarget], { encoding: 'utf-8' });
    assert.equal(fs.existsSync(path.join(installTarget, 'scripts/icons.js')), true);
    assert.equal(fs.existsSync(path.join(installTarget, 'scripts/data/phosphor-duotone.json')), true);
    assert.equal(fs.existsSync(path.join(installTarget, 'THIRD_PARTY_NOTICES.md')), true);

    const searchOut = JSON.parse(execFileSync(process.execPath, [path.join(installTarget, 'scripts/icons.js'), 'search', 'server', '--json'], { encoding: 'utf-8' }));
    assert.equal(searchOut.results.some(r => r.name === 'hard-drives'), true);
    const getOut = execFileSync(process.execPath, [path.join(installTarget, 'scripts/icons.js'), 'get', 'hard-drives', '--inline'], { encoding: 'utf-8' }).trim();
    assert.match(getOut, /^<svg\b/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('validate-publish v0.5.2: clean publish.md passes, supports alternate headings, --help, --json, --strict', () => {
  const dir = makeTmpDir('a2p-pub-');
  const bin = path.join(REPO_ROOT, 'scripts/validate-publish.js');
  try {
    // 1) --help 退出 0
    const helpOut = execFileSync(process.execPath, [bin, '--help'], { encoding: 'utf-8' });
    assert.match(helpOut, /publish\.md/);
    assert.match(helpOut, /--strict/);
    assert.match(helpOut, /--json/);

    // 2) 干净合规的 publish.md（5 个 Tag：2 中文大流量 + 2 主题核心词 + 1 场景词）
    const cleanMd = `# 发布文案包

## 标题候选
1. 被问懵后，终于分清 MCP 和 Skill

## 正文文案（可直接复制发布）

面 Agent 岗时被问到：你简历写了熟悉 MCP 和 Skill，它们和 Function Calling 到底是什么关系？

回来理了一遍，其实就是调用链里的上下三层：
1. 底层 Function Calling：模型不会自己执行代码，只吐结构化 JSON 喊宿主干活。
2. 中层 MCP 协议：把工具按统一规范包一次，支持的客户端都能复用，省掉反复写适配。
3. 顶层 Agent Skills：把经验写成按需加载的手册和脚本，平时只挂简介，命中任务再展开，也不绑定 MCP。

工程上别一次性挂几十个工具，光说明书就把上下文吃光了。少量核心工具配按需手册更稳。

## 话题 Tag（5 个）

#面经 #大模型 #AIAgent #MCP #技术干货

## 评论区引导语候选

1. 你项目里 MCP 和 Skill 哪个用得更多？
`;
    const cleanRes = validatePublishString(cleanMd);
    assert.equal(cleanRes.ok, true);
    assert.equal(cleanRes.errors.length, 0, `合规文案应无 error，实际: ${JSON.stringify(cleanRes.errors)}`);
    assert.equal(cleanRes.warnings.length, 0, `合规文案应无 warning，实际: ${JSON.stringify(cleanRes.warnings)}`);
    assert.equal(cleanRes.tagStats.tagCount, 5);
    assert.equal(cleanRes.tagStats.cjkTagCount, 3);

    const cleanFile = path.join(dir, 'publish-clean.md');
    fs.writeFileSync(cleanFile, cleanMd, 'utf-8');
    const jsonOut = JSON.parse(execFileSync(process.execPath, [bin, cleanFile, '--json', '--strict'], { encoding: 'utf-8' }));
    assert.equal(jsonOut.ok, true);
    assert.equal(jsonOut.warnings.length, 0);

    // 3) 兼容简化标题：## 正文 + ## 话题
    const altMd = `## 正文

今天整理了一个关于缓存失效的小笔记，写清楚了常见问题和排查顺序。

## 话题

#前端 #缓存 #性能优化 #技术干货 #后端
`;
    const altRes = validatePublishString(altMd);
    assert.equal(altRes.ok, true);
    assert.equal(altRes.warnings.length, 0);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('validate-publish v0.5.2: detects markdown residues (errors), corner quotes, AI tics, and tag issues (warnings)', () => {
  const dir = makeTmpDir('a2p-pub-bad-');
  const bin = path.join(REPO_ROOT, 'scripts/validate-publish.js');
  try {
    const badMd = `# 发布文案包

## 标题候选
1. \`标题允许带反引号\`

## 正文文案

回来复盘彻底通透了——这三个词根本不是谁替代谁，而是**上下三层分工**。
它不仅是工具，更是体验。让我们深入看看「核心边界」。
这里还有 __下划线加粗__ 和 \`行内代码\` 以及 [参考链接](https://example.com)。
- 列表项一
* 列表项二
记住边界，这可是面试加分点！
口诀：函数调用管「开口」，MCP 管「连上」，Skills 管「做好」。

## 话题 Tag

\`#AIAgent\` \`#FunctionCalling\` \`#AgentSkills\` #MCP#Demo
`;
    const res = validatePublishString(badMd);
    assert.equal(res.ok, false);

    const errCodes = new Set(res.errors.map(e => e.code));
    assert.equal(errCodes.has('md-bold'), true);
    assert.equal(errCodes.has('md-underline'), true);
    assert.equal(errCodes.has('md-code'), true);
    assert.equal(errCodes.has('md-list'), true);
    assert.equal(errCodes.has('md-link'), true);
    assert.equal(res.errors.some(e => e.section === '话题 Tag' && e.code === 'md-code'), true, 'Tag 区反引号应报 error');
    assert.equal(res.errors.every(e => typeof e.line === 'number' && e.snippet.length > 0), true, '每个 error 应带行号与片段');

    const warnCodes = new Set(res.warnings.map(w => w.code));
    assert.equal(warnCodes.has('corner-quotes'), true);
    assert.equal(warnCodes.has('ai-not-but'), true);
    assert.equal(warnCodes.has('ai-not-only'), true);
    assert.equal(warnCodes.has('ai-thorough'), true);
    assert.equal(warnCodes.has('ai-dive-in'), true);
    assert.equal(warnCodes.has('ai-interview-bonus'), true);
    assert.equal(warnCodes.has('ai-remember-boundary'), true);
    assert.equal(warnCodes.has('ai-forced-mantra'), true);
    assert.equal(warnCodes.has('ai-em-dash'), true);
    assert.equal(warnCodes.has('tag-spacing'), true);
    assert.equal(warnCodes.has('tag-long-english'), true);
    assert.equal(warnCodes.has('tag-low-cjk'), true);

    // 4) 验证仅 warning 时默认退出 0，--strict 退出非零
    const warnOnlyMd = `## 正文

这个概念「有点绕」，但拆开看就顺了。

## 话题 Tag

#面经 #大模型 #AIAgent #MCP #技术干货
`;
    const warnFile = path.join(dir, 'publish-warn.md');
    fs.writeFileSync(warnFile, warnOnlyMd, 'utf-8');
    const warnJson = JSON.parse(execFileSync(process.execPath, [bin, warnFile, '--json'], { encoding: 'utf-8' }));
    assert.equal(warnJson.ok, true);
    assert.equal(warnJson.warnings.length > 0, true);
    assert.throws(() => execFileSync(process.execPath, [bin, warnFile, '--strict'], { stdio: 'pipe' }));

    // 5) Tag 数量过少/过多告警
    const tooFewTags = validatePublishString('## 正文\n正文内容。\n\n## 话题\n#面经 #大模型\n');
    assert.equal(tooFewTags.warnings.some(w => w.code === 'tag-count'), true);
    const tooManyTags = validatePublishString('## 正文\n正文内容。\n\n## 话题\n#面经 #大模型 #开发 #编程 #职场 #干货 #面试 #教程\n');
    assert.equal(tooManyTags.warnings.some(w => w.code === 'tag-count'), true);

    // 6) validatePublishFile 不存在文件报 error
    const missing = validatePublishFile(path.join(dir, 'nonexistent.md'));
    assert.equal(missing.ok, false);
    assert.equal(missing.errors[0].code, 'file-not-found');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('installer v0.5.2: installed copy includes and runs scripts/validate-publish.js', () => {
  const dir = makeTmpDir('a2p-inst052-');
  const installTarget = path.join(dir, 'installed-skill');
  try {
    execFileSync(process.execPath, [path.join(REPO_ROOT, 'bin/install.js'), '--dir', installTarget], { encoding: 'utf-8' });
    const installedScript = path.join(installTarget, 'scripts/validate-publish.js');
    assert.equal(fs.existsSync(installedScript), true);

    const helpOut = execFileSync(process.execPath, [installedScript, '--help'], { encoding: 'utf-8' });
    assert.match(helpOut, /小红书纯文本直贴规范/);

    const sampleFile = path.join(dir, 'publish.md');
    fs.writeFileSync(sampleFile, '## 正文\n纯文本测试。\n\n## 话题\n#面经 #大模型 #AIAgent #MCP #技术干货\n', 'utf-8');
    const out = JSON.parse(execFileSync(process.execPath, [installedScript, sampleFile, '--json', '--strict'], { encoding: 'utf-8' }));
    assert.equal(out.ok, true);
    assert.equal(out.warnings.length, 0);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
