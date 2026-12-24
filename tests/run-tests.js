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
} = require('../scripts/config');
const { validateHtmlString, validateHtmlFile } = require('../scripts/validate-html');
const { parseDims, parseRenderArgs, findChromeExecutable, readPngSize } = require('../scripts/render-cards');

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
  <div class="comment-cta-box">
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

    // 场景 C：故意制造溢出，验证 --check-only 能准确检测
    const overflowHtmlPath = path.join(dir, 'overflow.html');
    fs.writeFileSync(overflowHtmlPath, buildSampleHtml({
      bodyExtra: '<div style="height:1600px;background:#eee;">溢出测试块</div>',
    }));
    const overflowOut = execFileSync(process.execPath, [
      path.join(REPO_ROOT, 'scripts/render-cards.js'),
      overflowHtmlPath, '--check-only', '--platform', 'xhs',
    ], { encoding: 'utf-8' });
    const overflowReport = JSON.parse(overflowOut);
    assert.equal(overflowReport.domIssues.some(i => i.type === 'overflow-y'), true);

    // 验证 validate-html 直接通过文件检查
    const staticOk = validateHtmlFile(htmlWithPath, { config: loadConfig(cfgPath).config });
    assert.equal(staticOk.ok, true);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
