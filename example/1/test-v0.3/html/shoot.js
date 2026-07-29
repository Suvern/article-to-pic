// Puppeteer 批量截图脚本（v0.2 跨平台）
// 用法：node shoot.js <cards.html> <out-dir> [--platform xhs|douyin|wechat|circle] [--size WxH]

const puppeteer = require('puppeteer');
const path = require('path');
const fs = require('fs');

// --- CLI 参数解析 ---
const args = process.argv.slice(2);
const htmlPath = path.resolve(args.find(a => !a.startsWith('--') && !a.startsWith('-')));
const outIdx = args.indexOf('--out');
const oIdx = args.indexOf('-o');
const outFlagIdx = outIdx !== -1 ? outIdx : oIdx;
const outDir = path.resolve(outFlagIdx !== -1 ? args[outFlagIdx + 1] : (args.find((a, i) => !a.startsWith('--') && !a.startsWith('-') && i > 0) || 'png'));
const platformIdx = args.indexOf('--platform');
const platform = platformIdx !== -1 ? args[platformIdx + 1] : 'xhs';
const sizeIdx = args.indexOf('--size');
const customSize = sizeIdx !== -1 ? args[sizeIdx + 1] : null;

// --- 平台参数表 ---
const PLATFORMS = {
  xhs:     { w: 1080, h: 1440, bottom: 120 },
  douyin:  { w: 1080, h: 1920, bottom: 140 },
  wechat:  { w: 1080, h: 1440, bottom: 120 },
  circle:  { w: 1080, h: 1080, bottom: 100 },
};

let dims;
if (customSize) {
  const [w, h] = customSize.split(/[xX]/).map(Number);
  dims = { w, h, bottom: Math.round(h * 0.08) };
} else if (PLATFORMS[platform]) {
  dims = PLATFORMS[platform];
} else {
  console.error(`未知平台: ${platform}，可选: xhs / douyin / wechat / circle`);
  process.exit(1);
}

// --- executablePath 跨平台 fallback ---
async function findChrome() {
  try {
    const p = puppeteer.executablePath();
    if (fs.existsSync(p)) return p;
  } catch {}
  const candidates = [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/snap/bin/chromium',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/opt/homebrew/bin/google-chrome',
    '/opt/homebrew/bin/chromium',
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  throw new Error('未找到 Chrome/Chromium。请安装或 npm install puppeteer 使用自带 Chromium。');
}

(async () => {
  const browser = await puppeteer.launch({
    executablePath: await findChrome(),
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });
  const page = await browser.newPage();
  await page.setViewport({ width: dims.w, height: dims.h, deviceScaleFactor: 2 });
  await page.goto('file:///' + htmlPath.replace(/\\/g, '/'), { waitUntil: 'networkidle0' });

  // 等字体 + 图片加载
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => Promise.all(
    [...document.images].map(img =>
      img.complete ? Promise.resolve() : new Promise(r => { img.onload = r; img.onerror = r; })
    )
  ));

  // 注入隔离样式 + 同步 CSS 变量到当前平台尺寸
  await page.addStyleTag({ content: `
    :root{--card-h:${dims.h}px;--pad-bottom:${dims.bottom}px;}
    body{display:block !important; padding:0 !important; margin:0 !important; gap:0 !important; background:#F5F0E8 !important;}
    .card{display:none !important;}
    .card.show{display:flex !important; margin:0 !important;}
  `});

  // 自动检测卡片
  const cardInfo = await page.evaluate(() => {
    return [...document.querySelectorAll('.card')].map(card => ({
      id: card.id,
      name: card.dataset.name || card.id,
    }));
  });

  if (cardInfo.length === 0) {
    console.error('未找到任何 .card 元素');
    await browser.close();
    process.exit(1);
  }

  const checklist = [];

  for (let i = 0; i < cardInfo.length; i++) {
    await page.evaluate((id) => {
      document.querySelectorAll('.card').forEach(c => c.classList.remove('show'));
      const target = document.getElementById(id);
      if (target) target.classList.add('show');
      window.scrollTo(0, 0);
    }, cardInfo[i].id);
    await new Promise(r => setTimeout(r, 800));
    const filename = cardInfo[i].name + '.png';
    const out = path.join(outDir, filename);
    await page.screenshot({
      path: out,
      clip: { x: 0, y: 0, width: dims.w, height: dims.h },
    });
    console.log('saved', out);
    checklist.push({
      file: filename,
      card: cardInfo[i].id,
      width: dims.w,
      height: dims.h,
      timestamp: new Date().toISOString(),
    });
  }

  // 输出 checklist.json
  const checklistPath = path.join(outDir, 'checklist.json');
  fs.writeFileSync(checklistPath, JSON.stringify(checklist, null, 2), 'utf-8');
  console.log('checklist.json written');

  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
