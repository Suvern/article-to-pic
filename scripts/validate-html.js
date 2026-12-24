#!/usr/bin/env node
// article-to-pic 静态 HTML 校验器（v0.4.0，无需浏览器）
// 用法：node scripts/validate-html.js <cards.html> [--config <path>] [--strict]

const fs = require('fs');
const path = require('path');
const { loadConfig, resolveIdentity, getDefaultConfigPath } = require('./config');

function extractCards(html) {
  const cards = [];
  const tagPattern = /<\/?div\b[^>]*>/gi;
  let match;
  let depth = 0;
  let current = null;

  while ((match = tagPattern.exec(html)) !== null) {
    const tag = match[0];
    const isClose = tag.startsWith('</');
    const isSelfClose = tag.endsWith('/>');

    if (!isClose) {
      if (current) {
        if (!isSelfClose) depth += 1;
      } else {
        const classMatch = tag.match(/\bclass\s*=\s*["']([^"']*)["']/i);
        const classes = classMatch ? classMatch[1].split(/\s+/) : [];
        if (classes.includes('card')) {
          const idMatch = tag.match(/\bid\s*=\s*["']([^"']*)["']/i);
          const nameMatch = tag.match(/\bdata-name\s*=\s*["']([^"']*)["']/i);
          current = {
            openTag: tag,
            id: idMatch ? idMatch[1] : '',
            name: nameMatch ? nameMatch[1] : '',
            start: match.index,
            end: -1,
            html: '',
          };
          depth = isSelfClose ? 0 : 1;
          if (depth === 0) {
            current.end = match.index + tag.length;
            current.html = html.slice(current.start, current.end);
            cards.push(current);
            current = null;
          }
        }
      }
    } else if (current) {
      depth -= 1;
      if (depth === 0) {
        current.end = match.index + tag.length;
        current.html = html.slice(current.start, current.end);
        cards.push(current);
        current = null;
      }
    }
  }
  return cards;
}

function validateHtmlString(html, options = {}) {
  const errors = [];
  const warnings = [];
  const baseDir = options.baseDir || process.cwd();
  const cards = extractCards(html);

  if (cards.length === 0) {
    errors.push('未找到任何 .card 卡片元素');
  }

  // 检查卡片 ID / data-name 唯一性
  const seenIds = new Set();
  const seenNames = new Set();
  cards.forEach((card, idx) => {
    const label = card.id || card.name || `第 ${idx + 1} 张卡`;
    if (!card.id) {
      errors.push(`${label} 缺少 id 属性`);
    } else if (seenIds.has(card.id)) {
      errors.push(`重复的卡片 id: ${card.id}`);
    } else {
      seenIds.add(card.id);
    }

    if (!card.name) {
      errors.push(`${label} 缺少 data-name 属性`);
    } else if (seenNames.has(card.name)) {
      errors.push(`重复的卡片 data-name: ${card.name}`);
    } else {
      seenNames.add(card.name);
    }
  });

  // 尺寸变量或 base-tokens.css 引用
  const hasBaseTokensLink = /base-tokens\.css/i.test(html);
  if (!hasBaseTokensLink) {
    for (const token of ['--card-w', '--card-h', '--pad-bottom']) {
      if (!html.includes(token)) {
        errors.push(`缺少必要 CSS 变量: ${token}`);
      }
    }
  }

  // 禁止 overflow: scroll
  if (/overflow(?:-[xy])?\s*:\s*scroll\b/i.test(html)) {
    errors.push('检测到 overflow: scroll；禁止用滚动条隐藏溢出，请调整字号/间距或拆卡');
  }

  // 检查未替换模板占位符
  const placeholderMatches = html.match(/\{\{[^}\n]{1,60}\}\}/g);
  if (placeholderMatches) {
    const uniq = [...new Set(placeholderMatches)].slice(0, 5);
    errors.push(`存在未替换的占位符: ${uniq.join(', ')}`);
  }

  // 检查中英文混排 justify 风险
  if (/text-align\s*:\s*justify\b/i.test(html)) {
    warnings.push('检测到 text-align: justify；中英文混排易产生大段空白，建议改为 text-align: left');
  }

  // 检查正文字号与底部页码字号规范（仅针对 <style> 块）
  const styleBlocks = [...html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map(m => m[1]).join('\n');
  const bodySizeMatch = styleBlocks.match(/\.body-text\s*\{[^}]*font-size\s*:\s*(\d+)px/i);
  if (bodySizeMatch && Number(bodySizeMatch[1]) < 32) {
    warnings.push(`正文字号过小 (.body-text font-size: ${bodySizeMatch[1]}px)，小红书最低可读线建议 ≥ 32px`);
  }
  const footerRuleMatch = styleBlocks.match(/\.(?:card-footer|tag|page-num)\s*\{[^}]*font-size\s*:\s*(\d+)px/i);
  if (footerRuleMatch && Number(footerRuleMatch[1]) > 28) {
    warnings.push(`底部页码/签名字号偏大 (${footerRuleMatch[1]}px)，建议 ≤ 28px`);
  }

  // 红线：禁止整卡 AI 生图标记与疑似整卡铺满 <img>
  if (/data-full-card-ai\s*=\s*["']?(?:true|1|yes)/i.test(html)) {
    errors.push('违反制卡硬约束：检测到 data-full-card-ai；严禁使用 AI 直接生成整张卡片');
  }

  // 检查所有 <img> 资源
  const imgPattern = /<img\b[^>]*>/gi;
  let imgMatch;
  while ((imgMatch = imgPattern.exec(html)) !== null) {
    const tag = imgMatch[0];
    const srcMatch = tag.match(/\bsrc\s*=\s*["']([^"']*)["']/i);
    if (!srcMatch || !srcMatch[1].trim()) {
      errors.push(`检测到空 src 的 <img> 标签（破图风险）: ${tag.slice(0, 80)}`);
      continue;
    }
    const src = srcMatch[1].trim();
    if (/^(https?:\/\/|data:image\/|#)/i.test(src)) {
      continue;
    }
    if (/^file:\/\//i.test(src)) {
      warnings.push(`检测到 file:// 绝对路径图片，跨环境易失效，建议放 html/assets/ 或 base64 内联: ${src}`);
      continue;
    }
    const cleanSrc = src.split(/[?#]/)[0];
    const absImg = path.resolve(baseDir, cleanSrc);
    if (!fs.existsSync(absImg)) {
      errors.push(`本地图片文件不存在: ${src} (解析路径: ${absImg})`);
    }
  }

  // 可疑整卡铺满检查（含 inset:0 / width:100%+height:100% 且标有 full-card）
  const fullCardImgPattern = /<img\b[^>]*data-role\s*=\s*["']full-card["'][^>]*>/gi;
  if (fullCardImgPattern.test(html)) {
    errors.push('违反制卡硬约束：检测到 data-role="full-card" 的图片；整张卡片必须由 HTML/CSS 渲染');
  }

  // 与用户配置核对头像 / ID / 尾卡一致性
  if (options.config) {
    const identity = resolveIdentity(options.config);
    if (identity.identityState !== 'none') {
      const missingBar = cards.filter(c => !/class\s*=\s*["'][^"']*\bidentity-bar\b/i.test(c.html));
      if (missingBar.length > 0) {
        errors.push(`已配置身份信息（${identity.identityState}），但以下卡片缺少 .identity-bar: ${missingBar.map(c => c.name || c.id).join(', ')}`);
      }
      if (identity.hasAvatar) {
        const missingAvatar = cards.filter(c => !/class\s*=\s*["'][^"']*\bidentity-avatar\b/i.test(c.html));
        if (missingAvatar.length > 0) {
          errors.push(`已配置有效头像，但以下卡片缺少 .identity-avatar: ${missingAvatar.map(c => c.name || c.id).join(', ')}`);
        }
      }
    } else {
      const strayBar = cards.filter(c => /class\s*=\s*["'][^"']*\bidentity-bar\b/i.test(c.html));
      if (strayBar.length > 0) {
        warnings.push(`未配置头像和 ID，但以下卡片仍含 .identity-bar（可能留空占位）: ${strayBar.map(c => c.name || c.id).join(', ')}`);
      }
    }

    if (options.config.followCta?.enabled) {
      const hasFollowCard = /class\s*=\s*["'][^"']*\bfollow-card\b/i.test(html);
      const shouldHaveFollow = identity.identityState !== 'none' || Boolean((options.config.followCta.text || '').trim());
      if (shouldHaveFollow && !hasFollowCard) {
        warnings.push('配置已开启 followCta.enabled，但 HTML 中未找到尾卡 .follow-card');
      }
    } else if (/class\s*=\s*["'][^"']*\bfollow-card\b/i.test(html)) {
      warnings.push('配置已关闭 followCta.enabled，但 HTML 中仍包含 .follow-card');
    }
  }

  return {
    ok: errors.length === 0,
    cardCount: cards.length,
    cards: cards.map(c => ({ id: c.id, name: c.name })),
    errors,
    warnings,
  };
}

function validateHtmlFile(htmlPath, options = {}) {
  const resolved = path.resolve(htmlPath);
  if (!fs.existsSync(resolved)) {
    return {
      ok: false,
      htmlPath: resolved,
      cardCount: 0,
      cards: [],
      errors: [`HTML 文件不存在: ${resolved}`],
      warnings: [],
    };
  }
  const html = fs.readFileSync(resolved, 'utf-8');
  return {
    htmlPath: resolved,
    ...validateHtmlString(html, {
      ...options,
      baseDir: path.dirname(resolved),
    }),
  };
}

function parseCli(argv) {
  let htmlPath = '';
  let configPath = '';
  let strict = false;
  let useDefaultConfig = false;

  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === '--config' && i + 1 < argv.length) {
      configPath = argv[i + 1];
      i += 1;
    } else if (token.startsWith('--config=')) {
      configPath = token.slice('--config='.length);
    } else if (token === '--use-default-config') {
      useDefaultConfig = true;
    } else if (token === '--strict') {
      strict = true;
    } else if (!token.startsWith('--') && !htmlPath) {
      htmlPath = token;
    }
  }
  return { htmlPath, configPath, strict, useDefaultConfig };
}

function main() {
  const { htmlPath, configPath, strict, useDefaultConfig } = parseCli(process.argv.slice(2));
  if (!htmlPath) {
    console.error('用法：node scripts/validate-html.js <cards.html> [--config <path> | --use-default-config] [--strict]');
    process.exit(1);
  }

  let config = null;
  if (configPath) {
    config = loadConfig(configPath).config;
  } else if (useDefaultConfig) {
    config = loadConfig(getDefaultConfigPath()).config;
  }

  const result = validateHtmlFile(htmlPath, { config });
  console.log(JSON.stringify(result, null, 2));
  if (!result.ok || (strict && result.warnings.length > 0)) {
    process.exit(1);
  }
}

module.exports = {
  extractCards,
  validateHtmlString,
  validateHtmlFile,
};

if (require.main === module) {
  main();
}
