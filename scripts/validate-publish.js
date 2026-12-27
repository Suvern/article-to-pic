#!/usr/bin/env node
// article-to-pic publish.md 静态校验器（v0.5.2，零外部依赖）
// 用法：node scripts/validate-publish.js <publish.md> [--json] [--strict]

const fs = require('fs');
const path = require('path');

const BODY_HEADING_PATTERN = /^#{1,3}\s*(?:正文|正文文案|文案正文|发布正文)(?:[\s（(：:].*)?$/;
const TAG_HEADING_PATTERN = /^#{1,3}\s*(?:话题|话题\s*tags?|tags?|标签)(?:[\s（(：:].*)?$/i;
const ANY_SECTION_HEADING_PATTERN = /^#{1,3}\s+/;

const MARKDOWN_RESIDUE_RULES = [
  {
    code: 'md-bold',
    label: 'Markdown 加粗标记 (**)',
    regex: /\*\*[^*\n]*\*\*|\*\*/,
    message: '请删掉 **，小红书不会渲染加粗语法',
  },
  {
    code: 'md-underline',
    label: 'Markdown 强调标记 (__)',
    regex: /__[^_\n]*__|__/,
    message: '请删掉 __，小红书不会渲染该语法',
  },
  {
    code: 'md-code',
    label: 'Markdown 行内反引号 (`)',
    regex: /`/,
    message: '请删掉反引号，改为纯文本直贴',
  },
  {
    code: 'md-list',
    label: 'Markdown 列表符号 (- / *)',
    regex: /^\s*[-*]\s+/,
    message: '请改为纯文本换行、空行分段或数字序号',
  },
  {
    code: 'md-link',
    label: 'Markdown 链接 ([文字](URL))',
    regex: /\[[^\]]+\]\([^)]+\)/,
    message: '请删掉 Markdown 链接语法，小红书正文不支持可点击外链格式',
  },
];

const AI_PHRASE_RULES = [
  {
    code: 'ai-not-but',
    label: '根本不是…而是',
    regex: /根本不是.{0,20}而是/,
  },
  {
    code: 'ai-not-only',
    label: '不仅是…更是',
    regex: /不仅是.{0,20}更是/,
  },
  {
    code: 'ai-thorough',
    label: '彻底通透',
    regex: /彻底通透/,
  },
  {
    code: 'ai-dive-in',
    label: '让我们深入',
    regex: /让我们深入/,
  },
  {
    code: 'ai-interview-bonus',
    label: '面试加分',
    regex: /面试加分/,
  },
  {
    code: 'ai-remember-boundary',
    label: '记住边界',
    regex: /记住边界/,
  },
  {
    code: 'ai-forced-mantra',
    label: '连续「管…管…」强凑口诀',
    regex: /管[^。！？\n]{1,15}[，,；;、]\s*[^。！？\n]{0,16}管[^。！？\n]{1,15}/,
  },
  {
    code: 'ai-em-dash',
    label: '重复破折号 (——)',
    regex: /——/,
  },
];

const LONG_ENGLISH_TAG_MIN_LEN = 10;
const TAG_MIN_COUNT = 4;
const TAG_MAX_COUNT = 7;

function makeSnippet(line, maxLen = 48) {
  const trimmed = String(line || '').trim();
  if (trimmed.length <= maxLen) return trimmed;
  return `${trimmed.slice(0, maxLen)}…`;
}

function parseSections(markdown) {
  const lines = String(markdown || '').split(/\r?\n/);
  const bodyLines = [];
  const tagLines = [];
  let hasBodySection = false;
  let hasTagSection = false;
  let current = null;

  for (let i = 0; i < lines.length; i += 1) {
    const raw = lines[i];
    const lineNo = i + 1;
    const trimmed = raw.trim();

    if (BODY_HEADING_PATTERN.test(trimmed)) {
      current = 'body';
      hasBodySection = true;
      continue;
    }
    if (TAG_HEADING_PATTERN.test(trimmed)) {
      current = 'tag';
      hasTagSection = true;
      continue;
    }
    if (ANY_SECTION_HEADING_PATTERN.test(trimmed)) {
      current = null;
      continue;
    }

    if (current === 'body') {
      bodyLines.push({ line: lineNo, text: raw });
    } else if (current === 'tag') {
      tagLines.push({ line: lineNo, text: raw });
    }
  }

  return {
    hasBodySection,
    hasTagSection,
    bodyLines,
    tagLines,
  };
}

function checkMarkdownResidues(lines, sectionLabel) {
  const errors = [];
  for (const item of lines) {
    if (!item.text.trim()) continue;
    for (const rule of MARKDOWN_RESIDUE_RULES) {
      if (rule.regex.test(item.text)) {
        errors.push({
          level: 'error',
          code: rule.code,
          section: sectionLabel,
          line: item.line,
          message: `第 ${item.line} 行（${sectionLabel}）检测到 ${rule.label}：${rule.message}`,
          snippet: makeSnippet(item.text),
        });
      }
    }
  }
  return errors;
}

function checkCornerQuotes(bodyLines) {
  const warnings = [];
  for (const item of bodyLines) {
    if (!item.text.trim()) continue;
    if (/[「」]/.test(item.text)) {
      warnings.push({
        level: 'warning',
        code: 'corner-quotes',
        section: '正文',
        line: item.line,
        message: `第 ${item.line} 行（正文）使用了直角引号「」，小红书中文直贴建议改用“”或（）`,
        snippet: makeSnippet(item.text),
      });
    }
  }
  return warnings;
}

function checkAiPhrases(bodyLines) {
  const warnings = [];
  for (const item of bodyLines) {
    if (!item.text.trim()) continue;
    for (const rule of AI_PHRASE_RULES) {
      if (rule.regex.test(item.text)) {
        warnings.push({
          level: 'warning',
          code: rule.code,
          section: '正文',
          line: item.line,
          message: `第 ${item.line} 行（正文）检测到疑似 AI 模板口癖「${rule.label}」，建议交由 /humanizer-zh 润色（保留事实、术语、边界与调用关系）`,
          snippet: makeSnippet(item.text),
        });
      }
    }
  }
  return warnings;
}

function extractTags(tagLines) {
  const tags = [];
  const gluedLines = [];

  for (const item of tagLines) {
    const trimmed = item.text.trim();
    if (!trimmed) continue;

    // 剥离反引号便于统计 Tag，但反引号本身仍会由 Markdown 残留检查报 error
    const cleaned = trimmed.replace(/`/g, '');
    if (/#[^\s#]+#[^\s#]+/.test(cleaned)) {
      gluedLines.push(item);
    }

    const matches = cleaned.match(/#[^\s#`]+/g);
    if (matches) {
      for (const raw of matches) {
        const word = raw.slice(1).replace(/[，。！？、；：,.!?;:)]+$/, '');
        if (!word) continue;
        tags.push({
          tag: `#${word}`,
          word,
          line: item.line,
          hasCjk: /[\u4e00-\u9fff\u3400-\u4dbf]/.test(word),
          isPureEnglish: /^[A-Za-z0-9]+$/.test(word),
          alphaLen: (word.match(/[A-Za-z]/g) || []).length,
        });
      }
    }
  }

  return { tags, gluedLines };
}

function checkTags(tagLines) {
  const warnings = [];
  const { tags, gluedLines } = extractTags(tagLines);

  for (const item of gluedLines) {
    warnings.push({
      level: 'warning',
      code: 'tag-spacing',
      section: '话题 Tag',
      line: item.line,
      message: `第 ${item.line} 行（话题 Tag）存在未用空格分隔的相邻 #Tag，请改为纯「#词」空格分隔`,
      snippet: makeSnippet(item.text),
    });
  }

  const firstLine = tags.length > 0 ? tags[0].line : (tagLines.find(l => l.text.trim()) || {}).line || null;

  if (tags.length < TAG_MIN_COUNT || tags.length > TAG_MAX_COUNT) {
    warnings.push({
      level: 'warning',
      code: 'tag-count',
      section: '话题 Tag',
      line: firstLine,
      message: `话题 Tag 共 ${tags.length} 个，建议控制在 ${TAG_MIN_COUNT}–${TAG_MAX_COUNT} 个（推荐 5–6 个：2 个中文大流量泛词 + 2 个主题核心词 + 1–2 个场景/属性词）`,
      snippet: tags.map(t => t.tag).join(' '),
    });
  }

  const cjkTags = tags.filter(t => t.hasCjk);
  const longEnglishTags = tags.filter(
    t => t.isPureEnglish && t.alphaLen >= LONG_ENGLISH_TAG_MIN_LEN,
  );

  if (longEnglishTags.length > 0) {
    warnings.push({
      level: 'warning',
      code: 'tag-long-english',
      section: '话题 Tag',
      line: longEnglishTags[0].line,
      message: `检测到纯长英文无空格 Tag（字母数 ≥ ${LONG_ENGLISH_TAG_MIN_LEN}）：${longEnglishTags.map(t => t.tag).join(' ')}，小红书搜索建议优先替换为中文大词或高频短词`,
      snippet: longEnglishTags.map(t => t.tag).join(' '),
    });
  }

  if (tags.length > 0 && (cjkTags.length < 2 || cjkTags.length / tags.length < 0.5)) {
    warnings.push({
      level: 'warning',
      code: 'tag-low-cjk',
      section: '话题 Tag',
      line: firstLine,
      message: `中文 Tag 占比偏低（${cjkTags.length}/${tags.length}，${Math.round((cjkTags.length / tags.length) * 100)}%），建议至少保留 2 个中文大流量泛词且占比 ≥ 50%（如 #面经、#大模型、#技术干货）`,
      snippet: tags.map(t => t.tag).join(' '),
    });
  }

  return {
    warnings,
    stats: {
      tagCount: tags.length,
      cjkTagCount: cjkTags.length,
      cjkTagRatio: tags.length > 0 ? Number((cjkTags.length / tags.length).toFixed(2)) : 0,
      longEnglishTags: longEnglishTags.map(t => t.tag),
      tags: tags.map(t => t.tag),
    },
  };
}

function validatePublishString(content) {
  const { hasBodySection, hasTagSection, bodyLines, tagLines } = parseSections(content);
  const errors = [];
  const warnings = [];

  if (!hasBodySection) {
    errors.push({
      level: 'error',
      code: 'missing-body-section',
      section: '结构',
      line: null,
      message: '未找到「## 正文」或「## 正文文案」段落',
      snippet: '',
    });
  }

  if (!hasTagSection) {
    warnings.push({
      level: 'warning',
      code: 'missing-tag-section',
      section: '结构',
      line: null,
      message: '未找到「## 话题」或「## 话题 Tag」段落',
      snippet: '',
    });
  }

  if (hasBodySection) {
    errors.push(...checkMarkdownResidues(bodyLines, '正文'));
    warnings.push(...checkCornerQuotes(bodyLines));
    warnings.push(...checkAiPhrases(bodyLines));
  }

  let tagStats = {
    tagCount: 0,
    cjkTagCount: 0,
    cjkTagRatio: 0,
    longEnglishTags: [],
    tags: [],
  };

  if (hasTagSection) {
    errors.push(...checkMarkdownResidues(tagLines, '话题 Tag'));
    const tagCheck = checkTags(tagLines);
    warnings.push(...tagCheck.warnings);
    tagStats = tagCheck.stats;
  }

  return {
    ok: errors.length === 0,
    hasBodySection,
    hasTagSection,
    tagStats,
    errors,
    warnings,
  };
}

function validatePublishFile(filePath) {
  const resolved = path.resolve(filePath);
  if (!fs.existsSync(resolved)) {
    return {
      ok: false,
      filePath: resolved,
      hasBodySection: false,
      hasTagSection: false,
      tagStats: {
        tagCount: 0,
        cjkTagCount: 0,
        cjkTagRatio: 0,
        longEnglishTags: [],
        tags: [],
      },
      errors: [{
        level: 'error',
        code: 'file-not-found',
        section: '文件',
        line: null,
        message: `文件不存在: ${resolved}`,
        snippet: '',
      }],
      warnings: [],
    };
  }
  const content = fs.readFileSync(resolved, 'utf-8');
  return {
    filePath: resolved,
    ...validatePublishString(content),
  };
}

function formatReport(result) {
  const out = [];
  const target = result.filePath ? path.basename(result.filePath) : 'publish.md';
  const status = result.ok ? (result.warnings.length > 0 ? 'PASS (有告警)' : 'PASS') : 'FAIL';
  out.push(`publish.md 校验结果: ${status} — ${target}`);
  out.push(`Errors: ${result.errors.length} | Warnings: ${result.warnings.length} | Tags: ${result.tagStats.tagCount}（中文 ${result.tagStats.cjkTagCount}）`);

  if (result.errors.length > 0) {
    out.push('');
    out.push('Errors:');
    for (const err of result.errors) {
      out.push(`  [ERROR][${err.code}] ${err.message}`);
      if (err.snippet) out.push(`    片段: ${err.snippet}`);
    }
  }

  if (result.warnings.length > 0) {
    out.push('');
    out.push('Warnings:');
    for (const warn of result.warnings) {
      out.push(`  [WARN][${warn.code}] ${warn.message}`);
      if (warn.snippet) out.push(`    片段: ${warn.snippet}`);
    }
  }

  return out.join('\n');
}

function printHelp() {
  console.log(`校验 publish.md 是否符合小红书纯文本直贴规范（v0.5.2，零外部依赖）。

用法：
  node scripts/validate-publish.js <publish.md> [选项]

选项：
  --json     以结构化 JSON 输出校验结果
  --strict   存在 warning 时也返回非零退出码
  -h, --help 显示帮助信息

校验内容：
  ERROR   正文与话题 Tag 区的 Markdown 残留（**、__、反引号、- / * 列表、[x](y) 链接）
  WARNING 正文直角引号「」
  WARNING 典型 AI 模板口癖（建议交由 /humanizer-zh 润色，并严守专业性红线）
  WARNING 话题 Tag 数量（4–7 个，推荐 5–6 个）、空格分隔、纯长英文无空格词（≥ 10 字母）与中文占比`);
}

function parseCli(argv) {
  let filePath = '';
  let json = false;
  let strict = false;
  let help = false;

  for (const token of argv) {
    if (token === '-h' || token === '--help') {
      help = true;
    } else if (token === '--json') {
      json = true;
    } else if (token === '--strict') {
      strict = true;
    } else if (token.startsWith('--')) {
      throw new Error(`未知选项: ${token}（使用 --help 查看用法）`);
    } else if (!filePath) {
      filePath = token;
    }
  }

  return { filePath, json, strict, help };
}

function main() {
  let args;
  try {
    args = parseCli(process.argv.slice(2));
  } catch (err) {
    console.error(`错误: ${err.message}`);
    process.exit(1);
  }

  if (args.help) {
    printHelp();
    return;
  }

  if (!args.filePath) {
    console.error('用法：node scripts/validate-publish.js <publish.md> [--json] [--strict]');
    process.exit(1);
  }

  const result = validatePublishFile(args.filePath);
  if (args.json) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    console.log(formatReport(result));
  }

  if (!result.ok || (args.strict && result.warnings.length > 0)) {
    process.exit(1);
  }
}

module.exports = {
  parseSections,
  extractTags,
  validatePublishString,
  validatePublishFile,
  formatReport,
};

if (require.main === module) {
  main();
}
