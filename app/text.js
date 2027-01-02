// Turns the text of a page into HTML, and searches in it.

import { esc } from './parts.js';
import { readTime, timeHtml } from './times.js';

// ---------- showing a page ----------

// Where a photo stands in the text: ![](file:the-id)
const FILE_MARK = /!\[\]\(file:([\w-]+)\)/g;
export const fileMark = (id) => `![](file:${id})`;
export const filesIn = (text) => [...text.matchAll(FILE_MARK)].map((m) => m[1]);

export const STYLE = { BOLD: 'bold', ITALIC: 'italic', UNDERLINE: 'underline', STRIKE: 'strike', HIGHLIGHT: 'highlight', COLOR: 'color', HIDDEN: 'hidden', CODE: 'code' };
/** What stands before and after the words of a style. Highlight and color have the color after the first mark: =={#ffe08f}words== */
export const MARK = { [STYLE.BOLD]: '**', [STYLE.ITALIC]: '_', [STYLE.UNDERLINE]: '++', [STYLE.STRIKE]: '~~', [STYLE.HIGHLIGHT]: '==', [STYLE.COLOR]: '%%', [STYLE.HIDDEN]: '||', [STYLE.CODE]: '`' };

export const LETTER = '[\\p{L}\\p{M}\\p{N}]';
const safe = (mark) => mark.replace(/[*+|]/g, '\\$&');
const LONG_MARKS = Object.values(MARK).filter((mark) => mark.length > 1);
/** An invisible sign that the app puts between a mark and a letter, so a part of a word can have a style. */
export const JOIN = '\u2060';
export const ITALIC_AFTER = `(?:^|[\\s(“‘"\\0}${JOIN}]|${LONG_MARKS.map(safe).join('|')})`;
const COLOR_CODE = '\\{(?<color>#[\\da-fA-F]{6})\\}';
// A mark closes after a letter and starts before one. Most marks don't start inside a word. The short _ starts only after a space, a bracket or another mark, so faces like ^_^ and T_T stay as they are.
function patternOf(style, { before = `(?<!${LETTER})`, color = '', words = '.+?' } = {}) {
  const mark = safe(MARK[style]);
  const edge = `[^\\s${mark[mark.length - 1]}]`;
  return new RegExp(`${before}(?<open>${mark}${color})(?=${edge})(?<words>${words})(?<=${edge})${mark}(?!${LETTER})`, 'gmu');
}
export const PATTERN = {
  [STYLE.CODE]: patternOf(STYLE.CODE, { words: '[^`\\n]+?' }),
  [STYLE.HIDDEN]: patternOf(STYLE.HIDDEN, { words: `(?:[^|\\n]|(?<=[\\s${JOIN}])\\|(?=[\\s${JOIN}]))+?` }), // || can also be an empty cell of a table
  [STYLE.BOLD]: patternOf(STYLE.BOLD),
  [STYLE.HIGHLIGHT]: patternOf(STYLE.HIGHLIGHT, { color: `(?:${COLOR_CODE})?` }),
  [STYLE.COLOR]: patternOf(STYLE.COLOR, { color: COLOR_CODE }),
  [STYLE.STRIKE]: patternOf(STYLE.STRIKE),
  [STYLE.UNDERLINE]: patternOf(STYLE.UNDERLINE),
  [STYLE.ITALIC]: patternOf(STYLE.ITALIC, { before: `(?<=${ITALIC_AFTER})` }),
};

const [ON_LIGHT, ON_DARK] = ['#2a1b11', '#ffffff'];
const MIDDLE = 140; // of 255: a brighter color gets dark letters
/** The letters that are easy to read on a color, in the day and in the evening. */
export function lettersOn(color) {
  const [red, green, blue] = [1, 3, 5].map((at) => parseInt(color.slice(at, at + 2), 16));
  return red * 0.299 + green * 0.587 + blue * 0.114 > MIDDLE ? ON_LIGHT : ON_DARK;
}
const around = (tag) => (words) => `<${tag}>${words}</${tag}>`;
/** The HTML of each style. `words` is HTML too. */
export const HTML = {
  [STYLE.CODE]: around('code'),
  [STYLE.HIDDEN]: (words) => `<span class="veiled" role="button" tabindex="0" aria-label="${VEIL_LABEL}"><span>${words}</span></span>`,
  [STYLE.BOLD]: around('b'),
  [STYLE.HIGHLIGHT]: (words, color) => `<mark${color ? ` data-color="${color}" style="background: ${color}; color: ${lettersOn(color)}"` : ''}>${words}</mark>`,
  [STYLE.COLOR]: (words, color) => `<span class="colored" data-color="${color}" style="--color: ${color}">${words}</span>`,
  [STYLE.STRIKE]: around('s'),
  [STYLE.UNDERLINE]: around('u'),
  [STYLE.ITALIC]: around('i'),
};
export const VEIL_LABEL = 'Hidden words. Press to read them';
const LINK = /\[([^\]]+)\]\((https?:\/\/[^\s)\0]+)\)/g;
const ADDRESS = new RegExp(`(^|[\\s(${JOIN}]|${LONG_MARKS.map(safe).join('|')}|\\})(https?:\\/\\/[^\\s<\\0${JOIN}]+)`, 'g');
const INLINE = [STYLE.HIDDEN, STYLE.BOLD, STYLE.HIGHLIGHT, STYLE.COLOR, STYLE.STRIKE, STYLE.UNDERLINE, STYLE.ITALIC];

/**
 * Finds the styles in a line. What is found waits in `kept`, with its number between two \0 in the line. So no mark is looked for
 * in it again, and styles never cross each other. `nodesOf` gives the result: texts, { style, value, nodes } and { href, start, nodes, end }.
 */
function createReader() {
  const kept = [];
  const keep = (node) => `\0${kept.push(node) - 1}\0`;
  const keepStyle = (line, style) => line.replace(PATTERN[style], (...found) => {
    const { words, color } = found.at(-1);
    return keep({ style, value: color ?? true, inside: style === STYLE.CODE ? words : keepStyles(words) });
  });
  const keepStyles = (line) => INLINE.reduce(keepStyle, line);
  const keepLinks = (line) => line
    .replace(LINK, (all, words, href) => keep({ href, start: '[', inside: keepStyles(words), end: `](${href})` }))
    .replace(ADDRESS, (all, before, found, at) => {
      // A mark at the end belongs to the address, unless it closes a style that started before it.
      const start = line.slice(0, at) + before;
      let href = found;
      for (let mark = true; mark;) { mark = Object.values(MARK).find((one) => href.endsWith(one) && start.includes(one)); if (mark) href = href.slice(0, -mark.length); }
      return `${before}${keep({ href, start: '', inside: href, end: '' })}${found.slice(href.length)}`;
    });
  const nodesOf = (line) => line.split(/\0(\d+)\0/).flatMap((piece, i) => {
    if (i % 2) { const { inside, ...node } = kept[piece]; return [{ ...node, nodes: nodesOf(inside) }]; }
    return piece ? [piece.replaceAll(JOIN, '')] : [];
  });
  return {
    /** Code and hidden words can have a | that is not a cell of a table, so they are found first. */
    first: (line) => [STYLE.CODE, STYLE.HIDDEN].reduce(keepStyle, line),
    rest: (line) => nodesOf(keepStyles(keepLinks(line))),
  };
}

/** A line as pieces with the same styles: [{ text, styles }]. `styles` has true or the color for each style. */
export function runsOf(line) {
  const { first, rest } = createReader();
  const flat = (nodes, styles) => nodes.flatMap((node) => {
    if (typeof node === 'string') return [{ text: node, styles }];
    if (node.style) return flat(node.nodes, { ...styles, [node.style]: node.value });
    return flat([node.start, ...node.nodes, node.end].filter(Boolean), styles);
  });
  return flat(rest(first(line)), {});
}

export const BULLET = /^\s*[-*+]\s+(.*)$/;
export const TABLE_ROW = new RegExp(`^[\\s${JOIN}]*\\|(.*)\\|[\\s${JOIN}]*$`);
export const TABLE_RULE = /^[\s|:-]+$/;
export const LINE = '---';
export const LINE_ROW = /^\s*-{3,}\s*$/;
export const FENCE = '```';
const FENCE_START = /^\s*```[\w+#-]*\s*$/;
const FENCE_END = /^\s*```\s*$/;

/** The blocks of code: the numbers of their first and last line, which have only ```. Without a last one it is not a block. */
export function codeBlocks(lines) {
  const blocks = [];
  for (let from = 0; from < lines.length; from++) {
    if (!FENCE_START.test(lines[from])) continue;
    const to = lines.findIndex((line, i) => i > from && FENCE_END.test(line));
    if (to < 0) break;
    blocks.push({ from, to });
    from = to;
  }
  return blocks;
}

/** The letters of a line. Links, code and hidden words count as one sign, so a time in them is not found. */
const lettersOf = (nodes) => nodes.map((node) => (typeof node === 'string' ? node : node.href || [STYLE.CODE, STYLE.HIDDEN].includes(node.style) ? '\0' : lettersOf(node.nodes))).join('');
/** The nodes of a line without its first letters. */
function dropLetters(nodes, count) {
  let left = count;
  return nodes.flatMap((node) => {
    if (!left) return [node];
    const length = lettersOf([node]).length;
    const drop = Math.min(left, length);
    left -= drop;
    if (drop === length) return [];
    return [typeof node === 'string' ? node.slice(drop) : { ...node, nodes: dropLetters(node.nodes, drop) }];
  });
}

/** `showFile(id)` gives the HTML of a photo. */
export function toHtml(text, showFile) {
  const { first, rest } = createReader();
  const toTags = (nodes) => nodes.map((node) => {
    if (typeof node === 'string') return esc(node);
    const inner = toTags(node.nodes);
    return node.style ? HTML[node.style](inner, node.value === true ? '' : node.value) : `<a href="${esc(node.href)}" target="_blank" rel="noopener noreferrer">${inner}</a>`;
  }).join('');
  const inline = (line) => toTags(rest(line));
  const withTime = (line) => {
    const nodes = rest(line);
    const time = readTime(lettersOf(nodes));
    return time ? timeHtml(time) + toTags(dropLetters(nodes, time.length)) : toTags(nodes);
  };

  const html = [];
  const photos = (files) => { if (files.length) html.push(`<div class="photos">${files.map(showFile).join('')}</div>`); };
  let open = null; // the block the lines are in now
  const go = (tag) => { if (open !== tag) { if (open) html.push(`</${open}>`); if (tag) html.push(`<${tag}>`); open = tag; } };
  const lines = text.split('\n');
  const blocks = new Map(codeBlocks(lines).map(({ from, to }) => [from, to]));
  for (let i = 0; i < lines.length; i++) {
    if (blocks.has(i)) {
      const code = lines.slice(i + 1, blocks.get(i)).join('\n');
      go(null);
      html.push(`<pre><code>${esc(code.replace(FILE_MARK, ''))}</code></pre>`);
      photos(filesIn(code));
      i = blocks.get(i);
      continue;
    }
    const files = filesIn(lines[i]);
    const line = first(lines[i].replace(FILE_MARK, ''));
    if (files.length) {
      go(null);
      photos(files);
      if (line.trim()) html.push(`<p>${withTime(line.trim())}</p>`);
    } else if (!line.trim()) go(null);
    else if (LINE_ROW.test(line)) { go(null); html.push('<hr>'); }
    else if (BULLET.test(line)) { go('ul'); html.push(`<li>${withTime(line.match(BULLET)[1])}</li>`); }
    else if (TABLE_ROW.test(line)) { go('table'); if (!TABLE_RULE.test(line)) html.push(`<tr>${line.match(TABLE_ROW)[1].split('|').map((cell) => `<td>${inline(cell.trim())}</td>`).join('')}</tr>`); }
    else { if (open === 'p') html.push('<br>'); else go('p'); html.push(withTime(line)); }
  }
  go(null);
  return html.join('');
}

const NOT_WORDS = /^\s*(?:```[\w+#-]*|-{3,})\s*$/gm;
/** The text without marks and photos. */
export const bare = (text) => Object.values(PATTERN).reduce((rest, pattern) => rest.replace(pattern, '$<words>'), text.replace(FILE_MARK, ' ').replace(NOT_WORDS, ''))
  .replaceAll(JOIN, '').replace(/\*\*|==|~~/g, '').replace(/\[([^\]]+)\]\(https?:[^)]+\)/g, '$1').replace(/\s+/g, ' ').trim();
export const countWords = (text) => bare(text).split(' ').filter(Boolean).length;
const COVER = '•••';
/** The text for previews. Hidden words stay hidden there. */
export const preview = (text) => bare(text.replace(PATTERN[STYLE.HIDDEN], COVER));

// ---------- photos while you write ----------

/** While you write, a photo is shown as [photo 1] in the text. */
export const toWriting = (text, files) => text.replace(FILE_MARK, (mark, id) => { const at = files.findIndex((f) => f.id === id); return at < 0 ? '' : `[photo ${at + 1}]`; });
export const fromWriting = (text, files) => text.replace(/\[photo (\d+)\]/g, (mark, n) => (files[n - 1] ? fileMark(files[n - 1].id) : ''));

// ---------- search ----------

const NO_ACCENTS = /^[\x00-\x7f]*$/;
/** Small letters without accents. */
export const plain = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
const exact = (s) => s.normalize('NFC').toLowerCase();

/** "mua" finds mưa, mùa and mua. "mưa" finds only mưa. Returns { at, length } in the text, or null. */
export function find(text, query) {
  const fold = NO_ACCENTS.test(query) ? plain : exact;
  const wanted = fold(query);
  const at = fold(text).indexOf(wanted);
  return at < 0 ? null : { at, length: wanted.length };
}

const BEFORE = 28;
const AFTER = 160;
/** The start of a text, up to the end of a word. */
const cut = (text, length) => (text.length <= length ? text : `${text.slice(0, length).replace(/\s+\S*$/, '')}…`);
/** The part of a text around what was found, with it marked. Hidden words are found, but not shown. */
export function snippet(text, query) {
  const whole = preview(text).normalize('NFC');
  const hit = query ? find(whole, query) : null;
  if (!hit) return esc(cut(whole, BEFORE + AFTER));
  const from = Math.max(0, hit.at - BEFORE);
  const end = hit.at + hit.length;
  return `${from ? '…' : ''}${esc(whole.slice(from, hit.at))}<mark>${esc(whole.slice(hit.at, end))}</mark>${esc(cut(whole.slice(end), AFTER))}`;
}
