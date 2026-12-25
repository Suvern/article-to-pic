#!/usr/bin/env node
// article-to-pic 静态 HTML 校验器（v0.5.1，无需浏览器）
// 用法：node scripts/validate-html.js <cards.html> [--config <path> | --use-default-config] [--strict]

const fs = require('fs');
const path = require('path');
const { loadConfig, resolveIdentity, getDefaultConfigPath } = require('./config');

const PLACEHOLDER_TEXT_PATTERN = /(?:\bTODO\b|\bTBD\b|占位|你的\s*ID|示例账号|your[-_\s]*id|placeholder)/i;

const AUXILIARY_SELECTOR_PATTERN = /(?:\.code-frame|\.terminal-frame|\.frame-body|\.frame-header|\bcode\b|\bpre\b|\.page-num|\.card-footer|\.tag\b|\.badge\b|\.pill\b|\.eyebrow\b|\.identity-bar|\.identity-name|\.identity-meta|\.caption\b|\.aigc-caption|\.follow-card-text|\.follow-card-sub|\.follow-card-btn|\.comment-cta-label|\.comment-cta-text|\.path\b|\.arrow\b|\.percent\b|\.index\b|\bsmall\b|\bfigcaption\b|\bsup\b|\bsub\b)/i;

const BODY_SELECTOR_PATTERN = /(?:\.body-text|\.card-body|\.content-text|\.desc\b|\.para\b|\.card\s+p\b|\.card\s+li\b|\.item\s+p\b|\bp\b|\bli\b)/i;

const EMOJI_PATTERN = /[\p{Extended_Pictographic}]/u;

const VISUAL_ANCHOR_CLASS_PATTERN = /\b(?:aigc-slot|code-frame|terminal-frame|diagram-frame|vs-grid|decision-tree|stat-meter|icon-grid|food-grid|icon-matrix|matrix-grid)\b/i;

const ICON_MATRIX_CLASS_PATTERN = /\b(?:icon-grid|food-grid|icon-matrix|matrix-grid)\b/i;

const CODE_CONTAINER_CLASS_PATTERN = /\b(?:code-frame|terminal-frame)\b/i;

function removeElementsByClass(html, className) {
  const matches = extractElementsByClass(html, className);
  if (matches.length === 0) return html;
  let out = '';
  let cursor = 0;
  for (const m of matches) {
    if (m.start < cursor) continue;
    out += html.slice(cursor, m.start);
    cursor = m.end;
  }
  out += html.slice(cursor);
  return out;
}

function countVisibleWords(cardHtml) {
  let cleaned = String(cardHtml || '');
  // 移除不计入正文预算的组件区域
  for (const cls of ['identity-bar', 'card-footer', 'code-frame', 'terminal-frame', 'follow-card', 'comment-cta', 'comment-cta-box']) {
    cleaned = removeElementsByClass(cleaned, cls);
  }
  // 移除 <svg>、<pre>、<code>、<script>、<style> 内容
  cleaned = cleaned
    .replace(/<svg\b[^>]*>[\s\S]*?<\/svg>/gi, ' ')
    .replace(/<pre\b[^>]*>[\s\S]*?<\/pre>/gi, ' ')
    .replace(/<code\b[^>]*>[\s\S]*?<\/code>/gi, ' ')
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ');
  const text = stripTags(cleaned);
  const cjkChars = (text.match(/[\u4e00-\u9fff\u3400-\u4dbf]/g) || []).length;
  const enWords = (text.replace(/[\u4e00-\u9fff\u3400-\u4dbf]/g, ' ').match(/[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*/g) || []).length;
  return {
    cjkChars,
    enWords,
    total: cjkChars + enWords,
    text,
  };
}

function countSvgIcons(cardHtml) {
  const matches = String(cardHtml || '').match(/<svg\b/gi);
  return matches ? matches.length : 0;
}

function hasVisualAnchor(cardHtml) {
  if (/<svg\b/i.test(cardHtml)) return true;
  if (/<img\b[^>]*data-role\s*=\s*["']screenshot["']/i.test(cardHtml)) return true;
  const classAttrs = [...String(cardHtml || '').matchAll(/\bclass\s*=\s*["']([^"']*)["']/gi)].map(m => m[1]);
  return classAttrs.some(c => VISUAL_ANCHOR_CLASS_PATTERN.test(c));
}

function isMatrixCard(cardHtml) {
  const classAttrs = [...String(cardHtml || '').matchAll(/\bclass\s*=\s*["']([^"']*)["']/gi)].map(m => m[1]);
  return classAttrs.some(c => ICON_MATRIX_CLASS_PATTERN.test(c));
}

function hasCodeOrTerminal(cardHtml) {
  const classAttrs = [...String(cardHtml || '').matchAll(/\bclass\s*=\s*["']([^"']*)["']/gi)].map(m => m[1]);
  return classAttrs.some(c => CODE_CONTAINER_CLASS_PATTERN.test(c));
}

function checkEmojiIconContainers(cardHtml, cardLabel) {
  const warnings = [];
  for (const cls of ['icon', 'svg-icon', 'svg-icon-badge', 'card-icon']) {
    const els = extractElementsByClass(cardHtml, cls);
    for (const el of els) {
      if (/<svg\b/i.test(el.html)) continue;
      const text = stripTags(el.html);
      if (EMOJI_PATTERN.test(text)) {
        warnings.push(`${cardLabel} 的 .${cls} 容器内直接使用了 Emoji（"${text}"），建议改用 node scripts/icons.js 获取双色 SVG 图标`);
      }
    }
  }
  return warnings;
}

function stripTags(htmlFragment) {
  return String(htmlFragment || '')
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function extractElementsByClass(html, className) {
  const results = [];
  const tagPattern = /<(\/?)([a-zA-Z][a-zA-Z0-9-]*)\b[^>]*>/g;
  const escapedClass = className.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const classRegex = new RegExp(`\\bclass\\s*=\\s*["'](?:[^"']*\\s)?${escapedClass}(?:\\s[^"']*)?["']`, 'i');
  let match;
  let stack = null;

  while ((match = tagPattern.exec(html)) !== null) {
    const fullTag = match[0];
    const isClose = match[1] === '/';
    const tagName = match[2].toLowerCase();
    const isSelfClose = fullTag.endsWith('/>') || ['img', 'br', 'hr', 'meta', 'link', 'input'].includes(tagName);

    if (!stack) {
      if (!isClose && classRegex.test(fullTag)) {
        stack = { tagName, depth: isSelfClose ? 0 : 1, start: match.index, openTag: fullTag };
        if (stack.depth === 0) {
          results.push({ openTag: fullTag, start: stack.start, end: match.index + fullTag.length, html: fullTag });
          stack = null;
        }
      }
      continue;
    }

    if (tagName === stack.tagName && !isSelfClose) {
      stack.depth += isClose ? -1 : 1;
      if (stack.depth === 0) {
        const end = match.index + fullTag.length;
        results.push({
          openTag: stack.openTag,
          start: stack.start,
          end,
          html: html.slice(stack.start, end),
        });
        stack = null;
      }
    }
  }
  return results;
}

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

function parseCssBodyFontSizes(styleCss) {
  const cleaned = styleCss.replace(/\/\*[\s\S]*?\*\//g, '');
  const hits = [];
  const rulePattern = /([^{}]+)\{([^{}]+)\}/g;
  let match;
  while ((match = rulePattern.exec(cleaned)) !== null) {
    const rawSelector = match[1].trim();
    const declarations = match[2];
    if (rawSelector.startsWith('@')) continue;

    const selectors = rawSelector.split(',').map(s => s.trim()).filter(Boolean);
    const hasBodySelector = selectors.some(sel =>
      BODY_SELECTOR_PATTERN.test(sel) && !AUXILIARY_SELECTOR_PATTERN.test(sel),
    );
    if (!hasBodySelector) continue;

    const fsMatch = declarations.match(/font-size\s*:\s*(\d+(?:\.\d+)?)px/i);
    const shorthandMatch = declarations.match(/\bfont\s*:\s*[^;]*?(\d+(?:\.\d+)?)px(?:\s*\/\s*[^;\s]+)?/i);
    const size = fsMatch ? Number(fsMatch[1]) : (shorthandMatch ? Number(shorthandMatch[1]) : null);
    if (size !== null && size < 32) {
      hits.push({ selector: rawSelector, size });
    }
  }
  return hits;
}

function checkStylesheetLinks(html, baseDir) {
  const errors = [];
  const linkPattern = /<link\b[^>]*>/gi;
  let match;
  while ((match = linkPattern.exec(html)) !== null) {
    const tag = match[0];
    if (!/\brel\s*=\s*["'][^"']*\bstylesheet\b[^"']*["']/i.test(tag)) continue;
    const hrefMatch = tag.match(/\bhref\s*=\s*["']([^"']*)["']/i);
    if (!hrefMatch || !hrefMatch[1].trim()) {
      errors.push(`检测到空 href 的样式表链接: ${tag.slice(0, 80)}`);
      continue;
    }
    const href = hrefMatch[1].trim();
    if (/^(https?:\/\/|\/\/|data:)/i.test(href)) continue;
    const cleanHref = href.split(/[?#]/)[0];
    const absCss = path.resolve(baseDir, cleanHref);
    if (!fs.existsSync(absCss)) {
      errors.push(`外链 CSS 文件不存在: ${href} (解析路径: ${absCss})`);
    }
  }
  return errors;
}

function checkHeadingPunctuation(html) {
  const warnings = [];
  const headingPattern = /<(h1|h2)\b[^>]*>([\s\S]*?)<\/\1>/gi;
  let match;
  while ((match = headingPattern.exec(html)) !== null) {
    const text = stripTags(match[2]);
    if (!/[\u4e00-\u9fff]/.test(text)) continue;
    // 检测紧跟中文或句尾的半角标点（避开时间 12:30 与英文缩写）
    if (/(?:[\u4e00-\u9fffA-Za-z0-9]\s*[?!](?:\s|$)|[\u4e00-\u9fff]\s*:(?:\s|$|[\u4e00-\u9fff]))/.test(text)) {
      warnings.push(`标题混用半角标点，建议统一为全角标点（？/！/：）: "${text}"`);
    }
  }
  return warnings;
}

function validateHtmlString(html, options = {}) {
  const errors = [];
  const warnings = [];
  const baseDir = options.baseDir || process.cwd();
  const cards = extractCards(html);

  if (cards.length === 0) {
    errors.push('未找到任何 .card 卡片元素');
  }

  // 检查外链 CSS 存在性
  errors.push(...checkStylesheetLinks(html, baseDir));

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

  // 检查 <style> 块内的正文字号与底部页码字号规范
  const styleBlocks = [...html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map(m => m[1]).join('\n');
  for (const hit of parseCssBodyFontSizes(styleBlocks)) {
    warnings.push(`正文字号过小 (${hit.selector} font-size: ${hit.size}px)，小红书最低可读线建议 ≥ 32px`);
  }
  const footerRuleMatch = styleBlocks.match(/\.(?:card-footer|tag|page-num)\s*\{[^}]*font-size\s*:\s*(\d+(?:\.\d+)?)px/i);
  if (footerRuleMatch && Number(footerRuleMatch[1]) > 28) {
    warnings.push(`底部页码/签名字号偏大 (${footerRuleMatch[1]}px)，建议 ≤ 28px`);
  }

  // 标题半角标点提醒
  warnings.push(...checkHeadingPunctuation(html));

  // 建议尾卡使用轻量 .comment-cta 替代旧 .comment-cta-box
  if (/class\s*=\s*["'][^"']*\bcomment-cta-box\b/i.test(html)) {
    warnings.push('检测到旧类名 .comment-cta-box；建议使用轻量 .comment-cta 避免尾卡多层实底色块堆叠');
  }

  // 红线：禁止整卡 AI 生图标记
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

  // 可疑整卡铺满检查
  const fullCardImgPattern = /<img\b[^>]*data-role\s*=\s*["']full-card["'][^>]*>/gi;
  if (fullCardImgPattern.test(html)) {
    errors.push('违反制卡硬约束：检测到 data-role="full-card" 的图片；整张卡片必须由 HTML/CSS 渲染');
  }

  // 检查 .identity-bar 与 .follow-card 中的占位词
  const allBars = extractElementsByClass(html, 'identity-bar');
  allBars.forEach((bar, idx) => {
    const text = stripTags(bar.html);
    if (PLACEHOLDER_TEXT_PATTERN.test(text)) {
      errors.push(`第 ${idx + 1} 个 .identity-bar 含疑似占位词: "${text}"`);
    }
  });

  const allFollowCards = extractElementsByClass(html, 'follow-card');
  allFollowCards.forEach((fc, idx) => {
    const text = stripTags(fc.html);
    if (PLACEHOLDER_TEXT_PATTERN.test(text)) {
      errors.push(`第 ${idx + 1} 个 .follow-card 含疑似占位词: "${text}"`);
    }
  });

  // .follow-card 数量与位置校验（多卡时只允许出现在最后一张卡内且最多 1 个）
  if (allFollowCards.length > 1) {
    errors.push(`检测到 ${allFollowCards.length} 个 .follow-card；整套卡片最多只允许在尾卡出现 1 个`);
  }
  if (allFollowCards.length > 0 && cards.length > 0) {
    const lastCard = cards[cards.length - 1];
    allFollowCards.forEach(fc => {
      if (cards.length > 1 && (fc.start < lastCard.start || fc.end > lastCard.end)) {
        errors.push(`.follow-card 必须放在最后一张卡片（${lastCard.name || lastCard.id}）内，不能出现在非尾卡或卡片外`);
      } else if (fc.start < cards[0].start || fc.end > lastCard.end) {
        errors.push('.follow-card 必须放在 .card 元素内');
      }
    });
  }

  // 与用户配置核对头像 / ID / 尾卡一致性
  if (options.config) {
    const identity = resolveIdentity(options.config);
    const expectedId = identity.hasId ? identity.id.replace(/^@+/, '').trim() : '';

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
      if (expectedId) {
        const wrongIdCards = cards.filter(c => {
          const bars = extractElementsByClass(c.html, 'identity-bar');
          if (bars.length === 0) return false;
          const nameEls = extractElementsByClass(bars[0].html, 'identity-name');
          if (nameEls.length > 0) {
            const actualName = stripTags(nameEls[0].html).replace(/^@+/, '').trim();
            return actualName !== expectedId;
          }
          const barText = stripTags(bars[0].html).replace(/^@+/, '').trim();
          return barText !== expectedId;
        });
        if (wrongIdCards.length > 0) {
          errors.push(`以下卡片 .identity-bar 的 ID 与配置「${expectedId}」不精确匹配: ${wrongIdCards.map(c => c.name || c.id).join(', ')}`);
        }

        // .follow-card 若存在且配置了 ID，也必须精确匹配 .follow-card-name
        const wrongFollowCards = allFollowCards.filter(fc => {
          const nameEls = extractElementsByClass(fc.html, 'follow-card-name');
          if (nameEls.length > 0) {
            const actualName = stripTags(nameEls[0].html).replace(/^@+/, '').trim();
            return actualName !== expectedId;
          }
          const fcText = stripTags(fc.html);
          return !fcText.split(/\s+/).some(tok => tok.replace(/^@+/, '') === expectedId);
        });
        if (wrongFollowCards.length > 0) {
          errors.push(`.follow-card 的 ID 与配置「${expectedId}」不精确匹配`);
        }
      }
    } else {
      const strayBar = cards.filter(c => /class\s*=\s*["'][^"']*\bidentity-bar\b/i.test(c.html));
      if (strayBar.length > 0) {
        warnings.push(`未配置头像和 ID，但以下卡片仍含 .identity-bar（可能留空占位）: ${strayBar.map(c => c.name || c.id).join(', ')}`);
      }
    }

    if (options.config.commentCta?.enabled && cards.length > 0) {
      const lastCard = cards[cards.length - 1];
      const hasLightCta = /class\s*=\s*["'][^"']*\bcomment-cta\b/i.test(lastCard.html);
      const hasLegacyCta = /class\s*=\s*["'][^"']*\bcomment-cta-box\b/i.test(lastCard.html);
      if (!hasLightCta && !hasLegacyCta) {
        errors.push(`配置已开启 commentCta.enabled，但尾卡（${lastCard.name || lastCard.id}）缺少 .comment-cta`);
      }
    }

    if (options.config.followCta?.enabled) {
      const hasFollowCard = allFollowCards.length > 0;
      const shouldHaveFollow = identity.identityState !== 'none' || Boolean((options.config.followCta.text || '').trim());
      if (shouldHaveFollow && !hasFollowCard) {
        warnings.push('配置已开启 followCta.enabled，但 HTML 中未找到尾卡 .follow-card');
      }
    } else if (allFollowCards.length > 0) {
      warnings.push('配置已关闭 followCta.enabled，但 HTML 中仍包含 .follow-card');
    }
  }

  // v0.5.1 非阻断提示：黄金字数预算（上下限）、图标过密告警、纯文字卡告警、Emoji 主图标检测
  const cardMetrics = [];
  cards.forEach((card, idx) => {
    const label = card.name || card.id || `第 ${idx + 1} 张卡`;
    const isCover = idx === 0 || /cover/i.test(card.name || '') || /\bcover-title\b/i.test(card.html);
    const isEnding = (cards.length > 1 && idx === cards.length - 1) || /ending/i.test(card.name || '');
    const words = countVisibleWords(card.html);
    const svgCount = countSvgIcons(card.html);
    const visualAnchor = hasVisualAnchor(card.html);
    const matrixCard = isMatrixCard(card.html);
    const hasCodeBlock = hasCodeOrTerminal(card.html);

    cardMetrics.push({
      id: card.id,
      name: card.name,
      role: isCover ? 'cover' : (isEnding ? 'ending' : 'content'),
      wordCount: words.total,
      cjkChars: words.cjkChars,
      enWords: words.enWords,
      svgCount,
      isMatrix: matrixCard,
      hasCodeBlock,
      hasVisualAnchor: visualAnchor,
    });

    if (isCover && words.total > 70) {
      warnings.push(`${label} 封面可见字数偏多（${words.total}，中文字 ${words.cjkChars} + 英文词 ${words.enWords}，建议 35–60 字，上限告警线 70），长解释请移入 publish.md`);
    } else if (!isCover && words.total > 165) {
      warnings.push(`${label} 正文可见字数偏多（${words.total}，中文字 ${words.cjkChars} + 英文词 ${words.enWords}，建议 95–135 字，上限告警线 165），请精简或移入 publish.md`);
    } else if (!isCover && !isEnding && !hasCodeBlock && words.total < 45) {
      warnings.push(`${label} 信息偏少、建议补足原因/做法（当前 ${words.total} 字，不含代码/终端与 SVG 短标签，建议 95–135 字）`);
    }

    if (!matrixCard && svgCount > 5) {
      warnings.push(`${label} 图标偏密，建议删减装饰性图标并留出文字阅读空间（当前 ${svgCount} 个 <svg>，非矩阵卡建议 ≤ 5 个）`);
    }

    if (!isCover && !isEnding && !visualAnchor) {
      warnings.push(`${label} 缺乏视觉锚点（纯文字卡），建议补充 <svg> 图解、图标矩阵、.code-frame/.terminal-frame、.aigc-slot 或 .diagram-frame/.vs-grid/.decision-tree/.stat-meter`);
    }

    warnings.push(...checkEmojiIconContainers(card.html, label));
  });

  return {
    ok: errors.length === 0,
    cardCount: cards.length,
    cards: cards.map(c => ({ id: c.id, name: c.name })),
    cardMetrics,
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
  let help = false;

  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === '-h' || token === '--help') {
      help = true;
    } else if (token === '--config' && i + 1 < argv.length) {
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
  return { htmlPath, configPath, strict, useDefaultConfig, help };
}

function main() {
  const { htmlPath, configPath, strict, useDefaultConfig, help } = parseCli(process.argv.slice(2));
  if (help) {
    console.log('用法：node scripts/validate-html.js <cards.html> [--config <path> | --use-default-config] [--strict]');
    return;
  }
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
  extractElementsByClass,
  parseCssBodyFontSizes,
  countVisibleWords,
  countSvgIcons,
  hasVisualAnchor,
  isMatrixCard,
  hasCodeOrTerminal,
  validateHtmlString,
  validateHtmlFile,
};

if (require.main === module) {
  main();
}
