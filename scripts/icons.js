#!/usr/bin/env node
// article-to-pic 零依赖开源图标库 CLI（v0.5.0）
// 内置全量 Phosphor Icons v2.1.1 duotone（MIT，1,526 枚双色图标），离线可用；
// 可选通过 Iconify API（https://api.iconify.design）按需拉取 200,000+ 开源图标到本地缓存。

const fs = require('fs');
const https = require('https');
const path = require('path');

const DATA_PATH = path.join(__dirname, 'data', 'phosphor-duotone.json');
const ICONIFY_BASE = 'https://api.iconify.design';
const DEFAULT_FETCH_TIMEOUT_MS = 10000;

let cachedDataset = null;

function loadDataset() {
  if (!cachedDataset) {
    cachedDataset = JSON.parse(fs.readFileSync(DATA_PATH, 'utf-8'));
  }
  return cachedDataset;
}

// 中英文常见别名映射（覆盖技术、科普、UI、状态、生活、商业、箭标等高频场景）
const KEYWORD_ALIASES = {
  // 技术 / 网络 / 工程
  '服务器': ['hard-drives', 'cloud', 'database', 'stack'],
  server: ['hard-drives', 'cloud', 'database'],
  '主机': ['hard-drives', 'desktop'],
  '浏览器': ['browser', 'browsers', 'globe', 'window'],
  browser: ['browser', 'browsers', 'globe'],
  '电脑': ['desktop', 'laptop'],
  '手机': ['device-mobile'],
  '断网': ['wifi-slash', 'cloud-slash', 'plugs', 'link-break'],
  '离线': ['wifi-slash', 'cloud-slash'],
  offline: ['wifi-slash', 'cloud-slash'],
  '网络': ['wifi-high', 'globe', 'broadcast', 'share-network'],
  network: ['wifi-high', 'globe', 'broadcast'],
  '信号': ['wifi-high', 'broadcast', 'radio', 'rss'],
  '连接': ['plugs-connected', 'link', 'wifi-high'],
  '断开': ['link-break', 'plugs', 'wifi-slash'],
  '重连': ['arrows-clockwise', 'plugs-connected', 'arrow-clockwise'],
  reconnect: ['arrows-clockwise', 'plugs-connected'],
  '推送': ['paper-plane-tilt', 'broadcast', 'bell', 'rss'],
  push: ['paper-plane-tilt', 'broadcast', 'bell'],
  '纸飞机': ['paper-plane-tilt', 'paper-plane-right'],
  '数据库': ['database', 'hard-drives', 'cylinder'],
  database: ['database', 'hard-drives'],
  db: ['database', 'hard-drives'],
  '缓存': ['lightning', 'stack', 'database'],
  '代码': ['code', 'file-code', 'terminal-window', 'brackets-curly'],
  '终端': ['terminal-window', 'terminal', 'command'],
  '调试': ['bug', 'wrench', 'magnifying-glass'],
  debug: ['bug', 'wrench', 'magnifying-glass'],
  '报错': ['bug', 'warning-circle', 'x-circle'],
  '虫子': ['bug'],
  '接口': ['plugs-connected', 'webhooks-logo', 'swap', 'code'],
  api: ['plugs-connected', 'brackets-curly', 'code'],
  '分支': ['git-branch', 'git-fork', 'tree-structure'],
  '流程': ['flow-arrow', 'tree-structure', 'git-branch', 'arrows-left-right'],
  '云': ['cloud', 'cloud-arrow-up', 'cloud-arrow-down'],
  '芯片': ['cpu', 'circuitry'],
  '机器人': ['robot', 'brain'],
  ai: ['sparkle', 'brain', 'robot', 'cpu'],
  '大模型': ['brain', 'sparkle', 'robot'],
  '大脑': ['brain'],
  '齿轮': ['gear', 'gear-six', 'wrench'],
  '工具': ['wrench', 'toolbox', 'hammer'],

  // 状态 / 符号 / 校验
  '对勾': ['check', 'check-circle', 'check-fat', 'seal-check'],
  '勾': ['check', 'check-circle', 'check-fat'],
  '成功': ['check-circle', 'seal-check', 'check-fat', 'confetti'],
  '通过': ['check-circle', 'seal-check', 'check'],
  ok: ['check-circle', 'check'],
  '叉': ['x', 'x-circle', 'prohibit'],
  '错误': ['x-circle', 'warning-circle', 'prohibit', 'bug'],
  '失败': ['x-circle', 'prohibit', 'warning-octagon'],
  '禁止': ['prohibit', 'x-circle', 'hand-palm'],
  error: ['x-circle', 'warning-circle', 'bug'],
  '警告': ['warning', 'warning-circle', 'seal-warning', 'warning-diamond'],
  '避坑': ['warning', 'seal-warning', 'shield-warning', 'prohibit'],
  '注意': ['warning', 'info', 'push-pin', 'bell-ringing'],
  '提示': ['info', 'lightbulb', 'question'],
  '疑问': ['question', 'chat-circle-dots'],
  '闪电': ['lightning', 'zap'],
  zap: ['lightning'],
  '快': ['lightning', 'rocket', 'gauge'],
  '火': ['flame', 'fire'],
  '火焰': ['flame', 'fire'],
  '焦香': ['flame', 'sparkle', 'cooking-pot'],
  '热度': ['flame', 'thermometer-hot', 'fire'],
  '星星': ['star', 'sparkle', 'shooting-star'],
  '闪烁': ['sparkle', 'magic-wand', 'star'],
  '印章': ['seal', 'seal-check', 'seal-warning', 'stamp'],
  stamp: ['seal', 'seal-check', 'stamp'],
  '必考': ['seal-check', 'star', 'bookmark', 'exam'],
  '标签': ['tag', 'bookmark', 'flag'],
  '图钉': ['push-pin'],
  '奖杯': ['trophy', 'medal', 'crown'],
  '目标': ['target', 'crosshair', 'flag'],
  '火箭': ['rocket', 'rocket-launch'],

  // 科学 / 温度 / 实验
  '温度': ['thermometer', 'thermometer-hot', 'thermometer-cold', 'thermometer-simple'],
  '温度计': ['thermometer', 'thermometer-hot', 'thermometer-cold'],
  '高温': ['thermometer-hot', 'flame', 'sun'],
  '低温': ['thermometer-cold', 'snowflake'],
  '烧瓶': ['flask', 'test-tube', 'beaker'],
  '实验': ['flask', 'test-tube', 'atom', 'microscope'],
  '化学': ['flask', 'atom', 'test-tube', 'hexagon'],
  '分子': ['atom', 'hexagon', 'graph', 'circles-three'],
  molecule: ['atom', 'hexagon', 'graph'],
  '六边形': ['hexagon'],
  '原子': ['atom'],
  '水滴': ['drop', 'waves'],
  '太阳': ['sun', 'sun-horizon'],
  '月亮': ['moon', 'moon-stars'],
  '叶子': ['leaf', 'plant', 'tree'],

  // 饮食 / 生活
  '烹饪': ['cooking-pot', 'flame', 'knife', 'fork-knife'],
  '锅': ['cooking-pot', 'oven'],
  '咖啡': ['coffee', 'coffee-bean'],
  '面包': ['bread', 'cookie', 'croissant'],
  '饼干': ['cookie'],
  '汉堡': ['hamburger'],
  '披萨': ['pizza'],
  '食物': ['bowl-food', 'cooking-pot', 'fork-knife'],

  // 时间 / 数据 / 指标
  '时钟': ['clock', 'timer', 'hourglass', 'watch'],
  '时间': ['clock', 'timer', 'hourglass', 'calendar'],
  '计时': ['timer', 'hourglass', 'stopwatch'],
  '沙漏': ['hourglass', 'hourglass-medium'],
  '仪表盘': ['gauge', 'speedometer', 'chart-donut'],
  '图表': ['chart-bar', 'chart-line', 'chart-pie-slice', 'trend-up'],
  '柱状图': ['chart-bar'],
  '折线图': ['chart-line', 'chart-line-up'],
  '上涨': ['trend-up', 'arrow-up-right', 'chart-line-up'],
  '下跌': ['trend-down', 'arrow-down-right', 'chart-line-down'],
  '清单': ['list-checks', 'check-square-offset', 'clipboard-text'],
  '心跳': ['heartbeat', 'pulse'],
  '节奏': ['pulse', 'waveform', 'heartbeat'],

  // 安全 / 权限 / 认证
  '锁': ['lock', 'lock-simple', 'lock-key'],
  '解锁': ['lock-open', 'lock-key-open'],
  '盾牌': ['shield', 'shield-check', 'shield-warning'],
  '安全': ['shield-check', 'lock', 'key'],
  '钥匙': ['key', 'password'],

  // 灵感 / 文档 / 互动
  '灯泡': ['lightbulb', 'lightbulb-filament'],
  '灵感': ['lightbulb', 'sparkle', 'magic-wand'],
  '要点': ['lightbulb', 'star', 'push-pin', 'seal-check'],
  '书': ['book-open', 'books', 'notebook'],
  '笔记': ['notebook', 'note', 'pencil-line'],
  '荧光笔': ['highlighter', 'marker-circle', 'pen-nib'],
  '铅笔': ['pencil', 'pencil-line'],
  '眼睛': ['eye', 'eye-slash'],
  '查看': ['eye', 'magnifying-glass', 'binoculars'],
  '搜索': ['magnifying-glass', 'binoculars'],
  '筛选': ['funnel', 'sliders', 'sliders-horizontal'],
  '对话': ['chat-circle', 'chat-dots', 'chats-circle'],
  '消息': ['chat-circle', 'envelope-simple', 'bell'],
  '铃铛': ['bell', 'bell-ringing'],
  '用户': ['user', 'users', 'user-circle'],
  '点赞': ['thumbs-up', 'heart'],
  '爱心': ['heart'],
  '收藏': ['bookmark', 'star'],
  '分享': ['share-network', 'export'],
  '下载': ['download-simple', 'cloud-arrow-down'],
  '上传': ['upload-simple', 'cloud-arrow-up'],
  '复制': ['copy', 'clipboard'],
  '文件夹': ['folder', 'folder-open'],
  '文件': ['file-text', 'file-code', 'file'],
  '箭头': ['arrow-right', 'arrow-left', 'arrows-left-right', 'arrows-clockwise'],
  '双向': ['arrows-left-right', 'swap', 'repeat'],
  '循环': ['arrows-clockwise', 'repeat', 'recycle'],
  '刷新': ['arrows-clockwise', 'arrow-clockwise'],
  '金钱': ['currency-circle-dollar', 'wallet', 'bank', 'coins'],
  '购物车': ['shopping-cart', 'bag'],
  '天平': ['scales'],
};

// 单值直达别名（用于 get <alias> 时优雅解析到 Phosphor 名称）
const DIRECT_ALIASES = {
  server: 'hard-drives',
  servers: 'hard-drives',
  '服务器': 'hard-drives',
  '浏览器': 'browser',
  '断网': 'wifi-slash',
  offline: 'wifi-slash',
  zap: 'lightning',
  '闪电': 'lightning',
  '温度': 'thermometer',
  '温度计': 'thermometer',
  '烧瓶': 'flask',
  '警告': 'warning',
  '对勾': 'check',
  '叉': 'x',
  '数据库': 'database',
  '时钟': 'clock',
  '灯泡': 'lightbulb',
  '锁': 'lock',
  '盾牌': 'shield',
  stamp: 'seal-check',
  '印章': 'seal-check',
  '避坑': 'warning',
  '必考': 'seal-check',
  '重连': 'arrows-clockwise',
  '推送': 'paper-plane-tilt',
  '分子': 'atom',
  '焦香': 'flame',
};

const CATEGORY_RULES = [
  ['tech', /(hard-drive|desktop|laptop|browser|device|wifi|cloud|code|terminal|git-|bug|cpu|circuit|robot|plugs|webhook|broadcast|radio|rss|network|server|usb|bluetooth|ethernet|sim-card|qr|barcode|keyboard|mouse|monitor|database|stack|brackets|binary|command|wrench|gear|screw|nut|sliders|toggle|cell-signal|router)/i],
  ['science', /(flask|test-tube|beaker|atom|molecule|microscope|thermometer|dna|magnet|planet|meteor|rocket|hexagon|octagon|pentagon|cube|sphere|cylinder|wave|lightning|flame|fire|drop|sun|moon|snowflake|wind|leaf|plant|tree|flower|acorn|cactus|clover|feather|paw|bird|fish|butterfly|bug)/i],
  ['status', /(check|warning|prohibit|info|question|exclamation|x-|seal|shield|lock|key|password|fingerprint|eye|bell|alarm|flag|target|crosshair|trophy|medal|crown|star|sparkle|magic|lightbulb|thumbs-|heart|smiley|confetti|firework|circle-wavy|sticker)/i],
  ['arrows', /(arrow|caret|swap|repeat|shuffle|recycle|return|eject|download|upload|export|import|sign-in|sign-out|trend-|flow-|corner|detour|split|merge|path|compass|navigation)/i],
  ['data', /(chart|graph|gauge|speedometer|table|grid|kanban|list|funnel|filter|sort|calculator|math|percent|currency|coin|wallet|bank|money|credit|receipt|invoice|scales|ruler|timer|clock|stopwatch|hourglass|calendar|pulse|heartbeat)/i],
  ['media', /(camera|video|film|image|photo|music|note|speaker|mic|headphone|play|pause|stop|skip|rewind|fast-forward|record|aperture|frame|crop|palette|paint|brush|pencil|pen|highlighter|marker|eraser|scissors|paperclip|push-pin)/i],
  ['commerce', /(shopping|bag|basket|storefront|tag|ticket|gift|package|truck|shipping|handshake|briefcase|building|factory|office|house|home|map|pin|globe|airplane|train|car|bicycle)/i],
  ['people', /(user|person|people|student|graduation|baby|hand|brain|head|ear|foot|wheelchair|gender|identification|address-book)/i],
  ['food', /(coffee|tea|wine|beer|martini|champagne|bread|cookie|croissant|cake|pizza|hamburger|bowl|cooking|pot|oven|knife|fork|spoon|pepper|carrot|apple|orange|cherries|egg|cheese|ice-cream|popcorn|grain)/i],
  ['ui', /(folder|file|archive|tray|box|clipboard|notebook|book|envelope|mail|chat|comment|message|phone|copy|trash|plus|minus|dots|menu|sidebar|layout|window|columns|rows|align|text|font|link|magnifying|search|bookmark|share|globe|wrench|nut)/i],
];

function classifyIcon(name) {
  for (const [cat, regex] of CATEGORY_RULES) {
    if (regex.test(name)) return cat;
  }
  return 'objects';
}

function getAllIconNames() {
  const ds = loadDataset();
  return Object.keys(ds.icons);
}

function resolveIconName(rawName) {
  const ds = loadDataset();
  let key = String(rawName || '').trim();
  if (!key) return null;
  if (key.startsWith('ph:')) key = key.slice(3);
  if (key.endsWith('-duotone')) key = key.slice(0, -8);

  const lower = key.toLowerCase();
  if (ds.icons[lower]) return lower;
  if (ds.aliases && ds.aliases[lower] && ds.icons[ds.aliases[lower]]) {
    return ds.aliases[lower];
  }
  if (DIRECT_ALIASES[key] && ds.icons[DIRECT_ALIASES[key]]) {
    return DIRECT_ALIASES[key];
  }
  if (DIRECT_ALIASES[lower] && ds.icons[DIRECT_ALIASES[lower]]) {
    return DIRECT_ALIASES[lower];
  }
  return null;
}

function listIcons({ category = '', limit = 0 } = {}) {
  const names = getAllIconNames();
  const catFilter = String(category || '').trim().toLowerCase();
  const counts = {};
  const filtered = [];

  for (const name of names) {
    const cat = classifyIcon(name);
    counts[cat] = (counts[cat] || 0) + 1;
    if (!catFilter || cat === catFilter) {
      filtered.push({ name, category: cat });
    }
  }

  const ds = loadDataset();
  return {
    source: ds.name,
    version: ds.version,
    license: ds.license,
    total: ds.count,
    categories: counts,
    matched: filtered.length,
    icons: limit > 0 ? filtered.slice(0, limit) : filtered,
  };
}

function searchIcons(keyword, { limit = 24 } = {}) {
  const ds = loadDataset();
  const qRaw = String(keyword || '').trim();
  const q = qRaw.toLowerCase();
  if (!q) {
    return { query: qRaw, total: ds.count, results: [] };
  }

  const scores = new Map();
  const addScore = (name, score, reason) => {
    if (!ds.icons[name]) return;
    const prev = scores.get(name);
    if (!prev || score > prev.score) {
      scores.set(name, { name, category: classifyIcon(name), score, reason });
    }
  };

  // 1) 中英文别名精准/包含匹配
  for (const [alias, targets] of Object.entries(KEYWORD_ALIASES)) {
    const aLower = alias.toLowerCase();
    if (aLower === q) {
      targets.forEach((t, idx) => addScore(t, 120 - idx * 5, `alias:${alias}`));
    } else if (aLower.includes(q) || (q.length >= 2 && q.includes(aLower))) {
      targets.forEach((t, idx) => addScore(t, 95 - idx * 4, `alias:${alias}`));
    }
  }

  // 2) 直接英文名称匹配
  for (const name of Object.keys(ds.icons)) {
    if (name === q) {
      addScore(name, 150, 'exact');
    } else if (name.startsWith(q)) {
      addScore(name, 90 - Math.min(20, name.length - q.length), 'prefix');
    } else if (name.includes(q)) {
      addScore(name, 70 - Math.min(20, name.indexOf(q)), 'contains');
    }
  }

  // 3) 多词分词匹配
  const tokens = q.split(/[\s,_-]+/).filter(t => t.length >= 2);
  if (tokens.length > 1) {
    for (const name of Object.keys(ds.icons)) {
      const hits = tokens.filter(t => name.includes(t)).length;
      if (hits > 0) {
        addScore(name, hits * 25, 'token');
      }
    }
  }

  const results = [...scores.values()]
    .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name))
    .slice(0, limit);

  return {
    query: qRaw,
    total: ds.count,
    matched: scores.size,
    results,
  };
}

function escapeAttr(val) {
  return String(val || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function styleIconBody(rawBody, { weight = 'duotone', color = '', soft = '' } = {}) {
  const w = String(weight || 'duotone').toLowerCase();
  const primaryColor = color ? escapeAttr(color) : 'currentColor';
  const softFill = soft ? escapeAttr(soft) : 'var(--icon-soft, currentColor)';

  const elementPattern = /<(path|rect|circle|ellipse|polygon|polyline|line)\b[^>]*\/?>/gi;
  const softParts = [];
  const mainParts = [];

  let match;
  while ((match = elementPattern.exec(rawBody)) !== null) {
    let el = match[0];
    const isSoft = /\bopacity\s*=\s*["']\.?0?\.?2\d*["']/i.test(el);
    if (isSoft) {
      if (w !== 'duotone') continue;
      el = el.replace(/\s*opacity\s*=\s*["'][^"']*["']/gi, '');
      el = el.replace(/\s*fill\s*=\s*["'][^"']*["']/gi, '');
      const insertAt = el.endsWith('/>') ? el.length - 2 : el.length - 1;
      const softStyle = soft ? 'opacity:1' : 'opacity:var(--icon-soft-opacity, 0.2)';
      el = `${el.slice(0, insertAt)} fill="${softFill}" style="${softStyle}"${el.slice(insertAt)}`;
      softParts.push(el);
    } else {
      el = el.replace(/\s*fill\s*=\s*["'][^"']*["']/gi, '');
      const insertAt = el.endsWith('/>') ? el.length - 2 : el.length - 1;
      const boldAttrs = w === 'bold'
        ? ` stroke="${primaryColor}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round" paint-order="stroke"`
        : '';
      el = `${el.slice(0, insertAt)} fill="${primaryColor}"${boldAttrs}${el.slice(insertAt)}`;
      mainParts.push(el);
    }
  }

  if (softParts.length === 0 && mainParts.length === 0) {
    return rawBody;
  }

  // 确保浅色 duotone 底衬永远绘制在主轮廓下方
  return [...softParts, ...mainParts].join('');
}

function renderSvg(rawName, options = {}) {
  const ds = loadDataset();
  const resolved = resolveIconName(rawName);
  if (!resolved) {
    const suggestions = searchIcons(rawName, { limit: 6 }).results.map(r => r.name);
    const hint = suggestions.length > 0 ? `；相近推荐：${suggestions.join(', ')}` : '';
    throw new Error(`未在本地 Phosphor 图标库中找到 "${rawName}"${hint}（也可用 fetch ph:<name> 或 fetch lucide:<name> 从 Iconify 按需拉取）`);
  }

  const weight = String(options.weight || 'duotone').toLowerCase();
  if (!['duotone', 'regular', 'bold'].includes(weight)) {
    throw new Error(`不支持的 --weight: ${options.weight}（可选：duotone | regular | bold）`);
  }

  const size = options.size ? Number(options.size) : 48;
  if (!Number.isFinite(size) || size <= 0) {
    throw new Error(`无效的 --size: ${options.size}`);
  }

  const body = styleIconBody(ds.icons[resolved], {
    weight,
    color: options.color || '',
    soft: options.soft || '',
  });

  const cls = options.className ? ` ${escapeAttr(options.className)}` : '';
  const attrs = [
    'xmlns="http://www.w3.org/2000/svg"',
    `class="svg-icon${cls}"`,
    `data-icon="ph:${resolved}"`,
    `data-weight="${weight}"`,
    `width="${size}"`,
    `height="${size}"`,
    `viewBox="${ds.viewBox}"`,
    'aria-hidden="true"',
  ];

  const svg = `<svg ${attrs.join(' ')}>${body}</svg>`;
  return { name: resolved, weight, size, svg };
}

function httpGetText(url, timeoutMs = DEFAULT_FETCH_TIMEOUT_MS, redirectsLeft = 3) {
  return new Promise((resolve, reject) => {
    const req = https.get(url, { timeout: timeoutMs, headers: { 'User-Agent': 'article-to-pic-icons/0.5.0' } }, res => {
      const code = res.statusCode || 0;
      if (code >= 300 && code < 400 && res.headers.location && redirectsLeft > 0) {
        res.resume();
        const nextUrl = new URL(res.headers.location, url).toString();
        httpGetText(nextUrl, timeoutMs, redirectsLeft - 1).then(resolve, reject);
        return;
      }
      if (code < 200 || code >= 300) {
        res.resume();
        reject(new Error(`HTTP ${code} (${url})`));
        return;
      }
      let data = '';
      res.setEncoding('utf8');
      res.on('data', chunk => {
        data += chunk;
        if (data.length > 512 * 1024) {
          req.destroy(new Error('响应体积过大（> 512KB）'));
        }
      });
      res.on('end', () => resolve(data));
    });
    req.on('timeout', () => {
      req.destroy(new Error(`请求超时（>${timeoutMs}ms）: ${url}`));
    });
    req.on('error', reject);
  });
}

async function fetchIconifyIcon(spec, options = {}) {
  const m = String(spec || '').trim().match(/^([a-z0-9-]+):([a-z0-9-]+)$/i);
  if (!m) {
    throw new Error(`图标标识格式无效: "${spec}"，请使用 <prefix:name>（如 ph:server-duotone、lucide:cpu、tabler:flame）`);
  }
  const prefix = m[1].toLowerCase();
  const name = m[2].toLowerCase();
  const outDir = path.resolve(options.outDir || process.cwd());
  const timeoutMs = options.timeoutMs ? Number(options.timeoutMs) : DEFAULT_FETCH_TIMEOUT_MS;

  const query = options.color ? `?color=${encodeURIComponent(options.color)}` : '';
  const url = `${ICONIFY_BASE}/${prefix}/${name}.svg${query}`;
  const svgText = await httpGetText(url, timeoutMs);
  if (!/<svg\b[\s\S]*<\/svg>/i.test(svgText)) {
    throw new Error(`Iconify 返回内容不是合法 SVG（${prefix}:${name} 可能不存在）`);
  }

  fs.mkdirSync(outDir, { recursive: true });
  const safeFile = options.filename
    ? path.basename(options.filename).replace(/[^a-zA-Z0-9._-]/g, '-')
    : `${prefix}-${name}.svg`;
  const finalFile = safeFile.endsWith('.svg') ? safeFile : `${safeFile}.svg`;
  const outPath = path.join(outDir, finalFile);
  fs.writeFileSync(outPath, `${svgText.trim()}\n`, 'utf-8');

  return {
    ok: true,
    spec: `${prefix}:${name}`,
    url,
    outPath,
    bytes: Buffer.byteLength(svgText, 'utf-8'),
  };
}

function printHelp() {
  const ds = loadDataset();
  console.log(`article-to-pic 开源图标库 CLI（v0.5.0，零依赖）
内置：${ds.name} v${ds.version}（${ds.license}，${ds.count} 枚 ${ds.weight} 双色图标，离线可用）
扩展：支持从 Iconify API 按需拉取 ph / lucide / tabler / mdi 等 200,000+ 开源图标

用法：
  node scripts/icons.js list [--category <cat>] [--limit <n>] [--json]
  node scripts/icons.js search <keyword> [--limit <n>] [--json]
  node scripts/icons.js get <name> [--color <css>] [--soft <css>] [--size <px>] [--weight duotone|regular|bold] [--class <cls>] [--inline] [--json]
  node scripts/icons.js fetch <prefix:name> --out <dir> [--name <file.svg>] [--color <hex>] [--timeout <ms>] [--json]
  node scripts/icons.js --help

示例：
  node scripts/icons.js list --category tech
  node scripts/icons.js search 服务器
  node scripts/icons.js search 断网
  node scripts/icons.js get hard-drives --size 56 --inline
  node scripts/icons.js get thermometer-hot --color "var(--accent)" --soft "var(--accent-soft)" --size 48
  node scripts/icons.js get check-circle --weight bold --color "#2FA084"
  node scripts/icons.js fetch lucide:flame --out ./html/assets/icons

主题换肤说明：
  默认输出的双色 SVG 使用 fill="currentColor"（主层）与 fill="var(--icon-soft, currentColor)" opacity="var(--icon-soft-opacity, 0.2)"（浅色底衬）。
  直接放入任意 data-theme（coral / ocean / forest / amber / plum / slate）卡片即可随主题色自动换肤。
  注：离线内置完整 duotone 权重；--weight regular 去除底衬，--weight bold 为基于轮廓的加粗渲染（如需官方独立 bold 字形可 fetch ph:<name>-bold）。`);
}

function parseCliArgs(argv) {
  const positionals = [];
  const flags = {};
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === '-h' || token === '--help') {
      flags.help = true;
    } else if (token === '--inline' || token === '--json') {
      flags[token.slice(2)] = true;
    } else if (token.startsWith('--') && token.includes('=')) {
      const idx = token.indexOf('=');
      flags[token.slice(2, idx)] = token.slice(idx + 1);
    } else if (token.startsWith('--') && i + 1 < argv.length) {
      flags[token.slice(2)] = argv[i + 1];
      i += 1;
    } else if (token.startsWith('--')) {
      throw new Error(`选项 ${token} 缺少参数值`);
    } else {
      positionals.push(token);
    }
  }
  return { command: positionals[0] || '', args: positionals.slice(1), flags };
}

async function main() {
  const { command, args, flags } = parseCliArgs(process.argv.slice(2));
  if (flags.help || !command) {
    printHelp();
    return;
  }

  if (command === 'list') {
    const limit = flags.limit ? Number(flags.limit) : 0;
    const res = listIcons({ category: flags.category || '', limit });
    if (flags.json) {
      console.log(JSON.stringify(res, null, 2));
      return;
    }
    console.log(`${res.source} v${res.version} (${res.license}) — 总计 ${res.total} 枚${flags.category ? `，分类 "${flags.category}" 命中 ${res.matched} 枚` : ''}`);
    console.log('分类分布:', Object.entries(res.categories).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k}(${v})`).join(' · '));
    const displayLimit = limit > 0 ? limit : (flags.category ? res.icons.length : 80);
    const shown = res.icons.slice(0, displayLimit).map(i => i.name);
    console.log(shown.join('  '));
    if (res.icons.length > shown.length) {
      console.log(`... 仅显示前 ${shown.length} 枚，可用 --category <cat> 或 --limit ${res.icons.length} 或 --json 查看全部`);
    }
    return;
  }

  if (command === 'search') {
    const kw = args.join(' ').trim();
    if (!kw) throw new Error('请提供搜索关键词，例如：node scripts/icons.js search 服务器');
    const limit = flags.limit ? Number(flags.limit) : 24;
    const res = searchIcons(kw, { limit });
    if (flags.json) {
      console.log(JSON.stringify(res, null, 2));
      return;
    }
    if (res.results.length === 0) {
      console.log(`未找到与 "${kw}" 匹配的本地图标（共 ${res.total} 枚）。可尝试英文关键词或使用 fetch <prefix:name> 从 Iconify 拉取。`);
      return;
    }
    console.log(`搜索 "${kw}" — 命中 ${res.matched} 枚（展示前 ${res.results.length} 枚）：`);
    for (const r of res.results) {
      console.log(`  ${r.name.padEnd(28)} [${r.category}]  (${r.reason})`);
    }
    return;
  }

  if (command === 'get') {
    const name = args[0];
    if (!name) throw new Error('请提供图标名称，例如：node scripts/icons.js get hard-drives --inline');
    const res = renderSvg(name, {
      color: flags.color || '',
      soft: flags.soft || '',
      size: flags.size || 48,
      weight: flags.weight || 'duotone',
      className: flags.class || '',
    });
    if (flags.json) {
      console.log(JSON.stringify(res, null, 2));
    } else {
      console.log(res.svg);
    }
    return;
  }

  if (command === 'fetch') {
    const spec = args[0];
    if (!spec) throw new Error('请提供 Iconify 标识，例如：node scripts/icons.js fetch lucide:flame --out ./html/assets/icons');
    const res = await fetchIconifyIcon(spec, {
      outDir: flags.out || '',
      filename: flags.name || '',
      color: flags.color || '',
      timeoutMs: flags.timeout || DEFAULT_FETCH_TIMEOUT_MS,
    });
    console.log(JSON.stringify(res, null, 2));
    return;
  }

  throw new Error(`未知子命令: ${command}（支持：list | search | get | fetch | --help）`);
}

module.exports = {
  KEYWORD_ALIASES,
  DIRECT_ALIASES,
  loadDataset,
  classifyIcon,
  resolveIconName,
  listIcons,
  searchIcons,
  renderSvg,
  fetchIconifyIcon,
};

if (require.main === module) {
  main().catch(err => {
    console.error(`错误: ${err.message}`);
    process.exit(1);
  });
}