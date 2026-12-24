#!/usr/bin/env node
// article-to-pic HTML → PNG 渲染与 DOM 自检脚本（v0.4.2）
// 支持引擎自动回退：puppeteer → playwright → 零依赖 Chrome CDP（Node 22+ 内置 WebSocket）
// 用法：node scripts/render-cards.js <cards.html> [--out <dir>] [--platform xhs|douyin|wechat|circle] [--size WxH] [--scale N] [--config <path> | --use-default-config] [--check-only] [--strict] [--allow-issues] [--engine auto|puppeteer|playwright|cdp]

const fs = require('fs');
const os = require('os');
const path = require('path');
const { pathToFileURL } = require('url');
const { spawn } = require('child_process');
const { loadConfig, getDefaultConfigPath } = require('./config');
const { validateHtmlFile } = require('./validate-html');

const PLATFORMS = {
  xhs: { w: 1080, h: 1440, bottom: 104 },
  douyin: { w: 1080, h: 1920, bottom: 132 },
  wechat: { w: 1080, h: 1440, bottom: 104 },
  circle: { w: 1080, h: 1080, bottom: 96 },
};

function parseDims(platform, customSize) {
  if (customSize) {
    const match = String(customSize).trim().match(/^(\d+)[xX](\d+)$/);
    if (!match) {
      throw new Error(`--size 格式无效: ${customSize}（示例: 1080x1440）`);
    }
    const w = Number(match[1]);
    const h = Number(match[2]);
    if (w < 100 || h < 100 || w > 4096 || h > 4096) {
      throw new Error(`--size 超出合理范围 (100-4096): ${w}x${h}`);
    }
    return { platform: 'custom', w, h, bottom: Math.round(h * 0.075) };
  }
  if (PLATFORMS[platform]) {
    return { platform, ...PLATFORMS[platform] };
  }
  throw new Error(`未知平台: ${platform}（可选: ${Object.keys(PLATFORMS).join(' / ')}）`);
}

function parseRenderArgs(argv) {
  const positionals = [];
  const flags = {};
  const booleanFlags = new Set(['check-only', 'strict', 'allow-issues', 'use-default-config', 'help']);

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

  const htmlInput = positionals[0] || '';
  const outInput = flags.out || positionals[1] || 'png';
  const platform = flags.platform || 'xhs';
  const customSize = flags.size || null;
  const scale = flags.scale !== undefined ? Number(flags.scale) : 2;
  if (!Number.isFinite(scale) || scale < 1 || scale > 4) {
    throw new Error(`--scale 无效: ${flags.scale}（范围: 1-4）`);
  }
  const timeout = flags.timeout !== undefined ? Number(flags.timeout) : 5000;
  const engine = flags.engine || 'auto';
  if (!['auto', 'puppeteer', 'playwright', 'cdp'].includes(engine)) {
    throw new Error(`--engine 无效: ${engine}（可选: auto / puppeteer / playwright / cdp）`);
  }

  return {
    help: Boolean(flags.help),
    htmlInput,
    outInput,
    dims: parseDims(platform, customSize),
    scale,
    timeout,
    engine,
    configPath: flags.config || '',
    useDefaultConfig: Boolean(flags['use-default-config']),
    checkOnly: Boolean(flags['check-only']),
    strict: Boolean(flags.strict),
    allowIssues: Boolean(flags['allow-issues']),
  };
}

function findChromeExecutable(puppeteerMod = null) {
  if (process.env.CHROME_PATH && fs.existsSync(process.env.CHROME_PATH)) {
    return process.env.CHROME_PATH;
  }
  if (puppeteerMod && typeof puppeteerMod.executablePath === 'function') {
    try {
      const p = puppeteerMod.executablePath();
      if (p && fs.existsSync(p)) return p;
    } catch {}
  }
  const candidates = [
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/opt/homebrew/bin/google-chrome',
    '/opt/homebrew/bin/chromium',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/snap/bin/chromium',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  return null;
}

function tryRequire(name) {
  try {
    return require(name);
  } catch {
    return null;
  }
}

function readPngSize(filePath) {
  const buf = fs.readFileSync(filePath);
  const pngSig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  if (buf.length < 24 || !buf.subarray(0, 8).equals(pngSig)) {
    throw new Error(`输出文件不是有效 PNG: ${filePath}`);
  }
  return {
    pixelWidth: buf.readUInt32BE(16),
    pixelHeight: buf.readUInt32BE(20),
    bytes: buf.length,
  };
}

// 在浏览器页面里注入的等待与 DOM 测量函数（保持纯 ES 字符串，跨 Puppeteer / Playwright / CDP 复用）
function buildPrepScript(dims) {
  return `(() => {
    const style = document.createElement('style');
    style.id = '__a2p_render_style';
    style.textContent = \`
      :root { --card-w: ${dims.w}px !important; --card-h: ${dims.h}px !important; --pad-bottom: ${dims.bottom}px !important; }
      html, body { display: block !important; padding: 0 !important; margin: 0 !important; gap: 0 !important; overflow: hidden !important; background: transparent !important; }
      .card { display: none !important; margin: 0 !important; border-radius: 0 !important; box-shadow: none !important; }
      .card.__a2p_show { display: var(--a2p-display, flex) !important; }
    \`;
    document.querySelectorAll('.card').forEach(card => {
      const display = getComputedStyle(card).display;
      card.style.setProperty('--a2p-display', display && display !== 'none' ? display : 'flex');
    });
    document.head.appendChild(style);
    return [...document.querySelectorAll('.card')].map((card, i) => ({
      index: i,
      id: card.id || ('__a2p_card_' + i),
      name: card.dataset.name || card.id || ('card-' + String(i + 1).padStart(2, '0')),
    }));
  })()`;
}

function buildWaitAssetsScript(timeoutMs) {
  return `(async () => {
    const waitWithTimeout = (promise, ms) => Promise.race([
      promise.catch(() => {}),
      new Promise(resolve => setTimeout(resolve, ms)),
    ]);
    await waitWithTimeout(document.fonts ? document.fonts.ready : Promise.resolve(), ${timeoutMs});
    const imgs = [...document.images];
    await Promise.all(imgs.map(img => {
      if (img.complete) return Promise.resolve();
      return waitWithTimeout(new Promise(resolve => {
        img.addEventListener('load', resolve, { once: true });
        img.addEventListener('error', resolve, { once: true });
      }), ${timeoutMs});
    }));
    return true;
  })()`;
}

function buildMeasureCardScript(index) {
  return `(() => {
    const cards = [...document.querySelectorAll('.card')];
    cards.forEach(c => c.classList.remove('__a2p_show'));
    const card = cards[${index}];
    if (!card) return { error: 'CARD_NOT_FOUND' };
    card.classList.add('__a2p_show');
    window.scrollTo(0, 0);

    const rect = card.getBoundingClientRect();
    const scrollH = Math.ceil(card.scrollHeight);
    const clientH = Math.ceil(card.clientHeight);
    const scrollW = Math.ceil(card.scrollWidth);
    const clientW = Math.ceil(card.clientWidth);

    const footerEl = card.querySelector('.card-footer, .tag, .page-num');
    const footerTopRaw = footerEl ? footerEl.getBoundingClientRect().top - rect.top : clientH - 34;

    const issues = [];
    if (scrollH > clientH + 2) {
      issues.push({ type: 'overflow-y', message: '卡片内容垂直溢出: scrollHeight=' + scrollH + ' > clientHeight=' + clientH });
    }
    if (scrollW > clientW + 2) {
      issues.push({ type: 'overflow-x', message: '卡片内容水平溢出: scrollWidth=' + scrollW + ' > clientWidth=' + clientW });
    }

    // 检查最后一个非 footer 元素与页码栏的净空（design-system 要求 ≥ 24px）
    // 同源取整：先 round 两个边界值再求差，保证 footerGapPx === footerTop - contentBottom（无 1px 舍入误差）
    const nonFooterChildren = [...card.children].filter(el => {
      if (el.matches('.card-footer, .tag, .page-num')) return false;
      const st = getComputedStyle(el);
      if (st.position === 'absolute' || st.position === 'fixed') return false;
      if (st.display === 'none' || st.visibility === 'hidden') return false;
      return true;
    });
    const contentBottomRaw = nonFooterChildren.length > 0
      ? Math.max(...nonFooterChildren.map(el => el.getBoundingClientRect().bottom - rect.top))
      : 0;
    const footerTop = Math.round(footerTopRaw);
    const contentBottom = Math.round(contentBottomRaw);
    const footerGapPx = footerTop - contentBottom;
    if (nonFooterChildren.length > 0 && footerEl) {
      if (contentBottom > footerTop) {
        issues.push({ type: 'footer-overlap', message: '内容覆盖页码栏: contentBottom=' + contentBottom + ' > footerTop=' + footerTop + ' (footerGapPx=' + footerGapPx + ')' });
      } else if (footerGapPx < 24) {
        issues.push({ type: 'footer-gap-tight', message: '内容距页码栏净空不足 24px: footerGapPx=' + footerGapPx + 'px (contentBottom=' + contentBottom + ', footerTop=' + footerTop + ')' });
      }
    }

    // 检查破图与疑似整卡 AI 图
    const brokenImages = [];
    const cardArea = Math.max(rect.width * rect.height, 1);
    [...card.querySelectorAll('img')].forEach(img => {
      if (!img.complete || img.naturalWidth === 0) {
        brokenImages.push(img.getAttribute('src') || '(empty)');
      } else {
        const ir = img.getBoundingClientRect();
        const ratio = (ir.width * ir.height) / cardArea;
        if (ratio >= 0.85 && img.dataset.role !== 'screenshot') {
          issues.push({ type: 'full-card-image', message: '检测到占卡片面积 ' + Math.round(ratio * 100) + '% 的图片，违反「局部插图嵌入 HTML」原则: ' + (img.getAttribute('src') || '') });
        }
      }
    });
    if (brokenImages.length > 0) {
      issues.push({ type: 'broken-image', message: '存在破图或未加载图片: ' + brokenImages.join(', ') });
    }

    return {
      width: Math.round(rect.width),
      height: Math.round(rect.height),
      scrollHeight: scrollH,
      scrollWidth: scrollW,
      contentBottom,
      footerTop,
      footerGapPx,
      issues,
    };
  })()`;
}

// --- 引擎 1：Puppeteer ---
async function renderWithPuppeteer(htmlUrl, outDir, dims, scale, timeout, checkOnly) {
  const puppeteer = tryRequire('puppeteer');
  if (!puppeteer) return null;
  const executablePath = findChromeExecutable(puppeteer);
  const browser = await puppeteer.launch({
    ...(executablePath ? { executablePath } : {}),
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });
  try {
    const page = await browser.newPage();
    await page.setViewport({ width: dims.w, height: dims.h, deviceScaleFactor: scale });
    await page.goto(htmlUrl, { waitUntil: 'domcontentloaded', timeout: Math.max(timeout, 15000) });
    await page.evaluate(buildWaitAssetsScript(timeout));
    const cards = await page.evaluate(buildPrepScript(dims));
    const results = [];
    for (const card of cards) {
      const metrics = await page.evaluate(buildMeasureCardScript(card.index));
      await new Promise(r => setTimeout(r, 80));
      let fileInfo = null;
      if (!checkOnly) {
        const outPath = path.join(outDir, `${card.name}.png`);
        await page.screenshot({ path: outPath, clip: { x: 0, y: 0, width: dims.w, height: dims.h } });
        fileInfo = readPngSize(outPath);
      }
      results.push({ card, metrics, fileInfo });
    }
    return { engine: 'puppeteer', results };
  } finally {
    await browser.close();
  }
}

// --- 引擎 2：Playwright ---
async function renderWithPlaywright(htmlUrl, outDir, dims, scale, timeout, checkOnly) {
  const playwright = tryRequire('playwright');
  if (!playwright) return null;
  const browser = await playwright.chromium.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });
  try {
    const page = await browser.newPage({
      viewport: { width: dims.w, height: dims.h },
      deviceScaleFactor: scale,
    });
    await page.goto(htmlUrl, { waitUntil: 'domcontentloaded', timeout: Math.max(timeout, 15000) });
    await page.evaluate(buildWaitAssetsScript(timeout));
    const cards = await page.evaluate(buildPrepScript(dims));
    const results = [];
    for (const card of cards) {
      const metrics = await page.evaluate(buildMeasureCardScript(card.index));
      await new Promise(r => setTimeout(r, 80));
      let fileInfo = null;
      if (!checkOnly) {
        const outPath = path.join(outDir, `${card.name}.png`);
        await page.screenshot({ path: outPath, clip: { x: 0, y: 0, width: dims.w, height: dims.h } });
        fileInfo = readPngSize(outPath);
      }
      results.push({ card, metrics, fileInfo });
    }
    return { engine: 'playwright', results };
  } finally {
    await browser.close();
  }
}

// --- 引擎 3：零依赖 Chrome DevTools Protocol（Node 22+）---
async function renderWithCdp(htmlUrl, outDir, dims, scale, timeout, checkOnly) {
  if (typeof WebSocket !== 'function') {
    throw new Error('当前 Node.js 不支持内置 WebSocket，请升级至 Node 22+ 或安装 puppeteer/playwright');
  }
  const chromePath = findChromeExecutable(null);
  if (!chromePath) {
    throw new Error('未找到 Chrome/Chromium。请安装 Google Chrome / Chromium，或设置 CHROME_PATH，或 npm install puppeteer');
  }

  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'a2p-chrome-'));
  const chrome = spawn(chromePath, [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--disable-setuid-sandbox',
    '--disable-dev-shm-usage',
    '--hide-scrollbars',
    `--user-data-dir=${userDataDir}`,
    '--remote-debugging-port=0',
    'about:blank',
  ], { stdio: ['ignore', 'ignore', 'pipe'] });

  let ws;
  try {
    const wsUrl = await new Promise((resolve, reject) => {
      let stderrBuf = '';
      const timer = setTimeout(() => reject(new Error(`启动 headless Chrome 超时\n${stderrBuf}`)), 15000);
      chrome.stderr.on('data', chunk => {
        stderrBuf += chunk.toString();
        const match = stderrBuf.match(/DevTools listening on (ws:\/\/[^\s]+)/);
        if (match) {
          clearTimeout(timer);
          resolve(match[1]);
        }
      });
      chrome.once('exit', code => {
        clearTimeout(timer);
        reject(new Error(`Chrome 提前退出 (code=${code})\n${stderrBuf}`));
      });
    });

    const parsed = new URL(wsUrl);
    const httpBase = `http://127.0.0.1:${parsed.port}`;
    const targetRes = await fetch(`${httpBase}/json/new?about:blank`, { method: 'PUT' });
    const target = await targetRes.json();

    ws = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {
      ws.addEventListener('open', resolve, { once: true });
      ws.addEventListener('error', reject, { once: true });
    });

    let seq = 0;
    const pending = new Map();
    const events = [];
    ws.addEventListener('message', event => {
      const msg = JSON.parse(event.data);
      if (msg.id && pending.has(msg.id)) {
        const handler = pending.get(msg.id);
        pending.delete(msg.id);
        if (msg.error) handler.reject(new Error(msg.error.message));
        else handler.resolve(msg.result);
      } else if (msg.method) {
        events.push(msg);
      }
    });

    const send = (method, params = {}) => new Promise((resolve, reject) => {
      seq += 1;
      const id = seq;
      pending.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params }));
    });

    const evalValue = async (expression, awaitPromise = false) => {
      const res = await send('Runtime.evaluate', {
        expression,
        awaitPromise,
        returnByValue: true,
      });
      if (res.exceptionDetails) {
        throw new Error(`页面执行出错: ${res.exceptionDetails.text || 'unknown'}`);
      }
      return res.result?.value;
    };

    await send('Page.enable');
    await send('Runtime.enable');
    await send('Emulation.setDeviceMetricsOverride', {
      width: dims.w,
      height: dims.h,
      deviceScaleFactor: scale,
      mobile: false,
    });

    await send('Page.navigate', { url: htmlUrl });
    const waitStart = Date.now();
    while (Date.now() - waitStart < Math.max(timeout, 10000)) {
      const ready = await evalValue('document.readyState');
      if (ready === 'complete' || ready === 'interactive') break;
      await new Promise(r => setTimeout(r, 80));
    }

    await evalValue(buildWaitAssetsScript(timeout), true);
    const cards = await evalValue(buildPrepScript(dims));

    const results = [];
    for (const card of cards) {
      const metrics = await evalValue(buildMeasureCardScript(card.index));
      await new Promise(r => setTimeout(r, 80));
      let fileInfo = null;
      if (!checkOnly) {
        const shot = await send('Page.captureScreenshot', {
          format: 'png',
          clip: { x: 0, y: 0, width: dims.w, height: dims.h, scale: 1 },
          captureBeyondViewport: false,
        });
        const outPath = path.join(outDir, `${card.name}.png`);
        fs.writeFileSync(outPath, Buffer.from(shot.data, 'base64'));
        fileInfo = readPngSize(outPath);
      }
      results.push({ card, metrics, fileInfo });
    }
    return { engine: 'cdp', results };
  } finally {
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.close();
    }
    chrome.kill('SIGTERM');
    await new Promise(r => setTimeout(r, 150));
    if (chrome.exitCode === null) {
      try { chrome.kill('SIGKILL'); } catch {}
    }
    try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
  }
}

function printHelp() {
  console.log(`用法：node scripts/render-cards.js <cards.html> [options]

选项：
  --out <dir>                    输出目录（默认: png）
  --platform <xhs|douyin|wechat|circle>  目标平台（默认: xhs）
  --size <WxH>                   自定义尺寸（覆盖 --platform）
  --scale <1-4>                  deviceScaleFactor（默认: 2）
  --config <path>                可选用户配置路径（用于一致性校验）
  --use-default-config           使用默认用户配置路径进行一致性校验
  --engine <auto|puppeteer|playwright|cdp>  渲染引擎（默认: auto）
  --timeout <ms>                 字体与图片加载等待上限（默认: 5000）
  --check-only                   仅执行静态与 DOM 校验，不导出 PNG
  --strict                       严格模式（连同静态 warning 一并返回非零退出码）
  --allow-issues                 仅调试用：即使存在静态 error 或 DOM 问题也返回 0
`);
}

async function main() {
  const opts = parseRenderArgs(process.argv.slice(2));
  if (opts.help || !opts.htmlInput) {
    printHelp();
    process.exit(opts.help ? 0 : 1);
  }

  const htmlPath = path.resolve(opts.htmlInput);
  if (!fs.existsSync(htmlPath)) {
    throw new Error(`HTML 文件不存在: ${htmlPath}`);
  }
  const outDir = path.resolve(opts.outInput);
  if (!opts.checkOnly) {
    fs.mkdirSync(outDir, { recursive: true });
  }

  const config = opts.configPath
    ? loadConfig(opts.configPath).config
    : (opts.useDefaultConfig ? loadConfig(getDefaultConfigPath()).config : null);
  const staticCheck = validateHtmlFile(htmlPath, { config });
  if (!staticCheck.ok && !opts.allowIssues && (opts.strict || opts.checkOnly)) {
    console.error(JSON.stringify({ ok: false, stage: 'static-validation', ...staticCheck }, null, 2));
    process.exit(1);
  }

  const htmlUrl = pathToFileURL(htmlPath).href;
  let rendered = null;

  if (opts.engine === 'puppeteer') {
    rendered = await renderWithPuppeteer(htmlUrl, outDir, opts.dims, opts.scale, opts.timeout, opts.checkOnly);
    if (!rendered) throw new Error('未安装 puppeteer');
  } else if (opts.engine === 'playwright') {
    rendered = await renderWithPlaywright(htmlUrl, outDir, opts.dims, opts.scale, opts.timeout, opts.checkOnly);
    if (!rendered) throw new Error('未安装 playwright');
  } else if (opts.engine === 'cdp') {
    rendered = await renderWithCdp(htmlUrl, outDir, opts.dims, opts.scale, opts.timeout, opts.checkOnly);
  } else {
    rendered = await renderWithPuppeteer(htmlUrl, outDir, opts.dims, opts.scale, opts.timeout, opts.checkOnly)
      || await renderWithPlaywright(htmlUrl, outDir, opts.dims, opts.scale, opts.timeout, opts.checkOnly)
      || await renderWithCdp(htmlUrl, outDir, opts.dims, opts.scale, opts.timeout, opts.checkOnly);
  }

  if (!rendered.results || rendered.results.length === 0) {
    throw new Error('未找到任何 .card 元素');
  }

  const domIssues = [];
  const cardsReport = rendered.results.map(({ card, metrics, fileInfo }) => {
    for (const issue of metrics.issues || []) {
      domIssues.push({ card: card.name, ...issue });
    }
    return {
      file: `${card.name}.png`,
      card: card.id,
      width: opts.dims.w,
      height: opts.dims.h,
      deviceScaleFactor: opts.scale,
      pixelWidth: fileInfo ? fileInfo.pixelWidth : opts.dims.w * opts.scale,
      pixelHeight: fileInfo ? fileInfo.pixelHeight : opts.dims.h * opts.scale,
      bytes: fileInfo ? fileInfo.bytes : null,
      scrollHeight: metrics.scrollHeight,
      scrollWidth: metrics.scrollWidth,
      contentBottom: metrics.contentBottom,
      footerTop: metrics.footerTop,
      footerGapPx: metrics.footerGapPx,
      issues: metrics.issues || [],
      timestamp: new Date().toISOString(),
    };
  });

  const checklist = {
    schemaVersion: 2,
    engine: rendered.engine,
    platform: opts.dims.platform,
    htmlPath,
    cardCount: cardsReport.length,
    deviceScaleFactor: opts.scale,
    staticCheck: {
      ok: staticCheck.ok,
      errors: staticCheck.errors,
      warnings: staticCheck.warnings,
    },
    domIssues,
    cards: cardsReport,
  };

  if (!opts.checkOnly) {
    const checklistPath = path.join(outDir, 'checklist.json');
    fs.writeFileSync(checklistPath, JSON.stringify(checklist, null, 2) + '\n', 'utf-8');
    checklist.checklistPath = checklistPath;
  }

  console.log(JSON.stringify(checklist, null, 2));
  const hasAnyError = !staticCheck.ok || domIssues.length > 0;
  const hasStrictWarning = opts.strict && staticCheck.warnings.length > 0;
  if (!opts.allowIssues && (hasAnyError || hasStrictWarning)) {
    process.exit(1);
  }
}

module.exports = {
  PLATFORMS,
  parseDims,
  parseRenderArgs,
  findChromeExecutable,
  readPngSize,
};

if (require.main === module) {
  main().catch(err => {
    console.error(`错误: ${err.message}`);
    process.exit(1);
  });
}
