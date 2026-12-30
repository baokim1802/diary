// Turns the text of a page into HTML, and searches in it.

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ESCAPES[c]);

// ---------- showing a page ----------

// Where a photo stands in the text: ![](file:the-id)
const FILE_MARK = /!\[\]\(file:([\w-]+)\)/g;
export const fileMark = (id) => `![](file:${id})`;
export const filesIn = (text) => [...text.matchAll(FILE_MARK)].map((m) => m[1]);

// A mark starts after a space or a bracket and closes after a letter, so faces like ^_^ and T_T stay as they are.
const around = (mark, tag) => [new RegExp(`(^|[\\s(“‘]|&quot;|>)${mark}(?=\\S)(.+?)(?<=\\S)${mark}(?![\\p{L}\\p{N}])`, 'gu'), `$1<${tag}>$2</${tag}>`];
const INLINE = [
  [/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>'],
  [/(^|[\s(])(https?:\/\/[^\s<]+)/g, '$1<a href="$2" target="_blank" rel="noopener noreferrer">$2</a>'],
  around('\\*\\*', 'b'), around('==', 'mark'), around('~~', 's'), around('_', 'i'),
];
const inline = (line) => INLINE.reduce((html, [pattern, to]) => html.replace(pattern, to), esc(line));

const BULLET = /^\s*[-*+]\s+(.*)$/;
const TABLE_ROW = /^\s*\|(.*)\|\s*$/;
const TABLE_RULE = /^[\s|:-]+$/;

/** `showFile(id)` gives the HTML of a photo. */
export function toHtml(text, showFile) {
  const html = [];
  let open = null; // the block the lines are in now
  const go = (tag) => { if (open !== tag) { if (open) html.push(`</${open}>`); if (tag) html.push(`<${tag}>`); open = tag; } };
  for (const line of text.split('\n')) {
    const files = filesIn(line);
    if (files.length) {
      go(null);
      html.push(`<div class="photos">${files.map(showFile).join('')}</div>`);
      const rest = line.replace(FILE_MARK, '').trim();
      if (rest) html.push(`<p>${inline(rest)}</p>`);
    } else if (!line.trim()) go(null);
    else if (BULLET.test(line)) { go('ul'); html.push(`<li>${inline(line.match(BULLET)[1])}</li>`); }
    else if (TABLE_ROW.test(line)) { go('table'); if (!TABLE_RULE.test(line)) html.push(`<tr>${line.match(TABLE_ROW)[1].split('|').map((cell) => `<td>${inline(cell.trim())}</td>`).join('')}</tr>`); }
    else { if (open === 'p') html.push('<br>'); else go('p'); html.push(inline(line)); }
  }
  go(null);
  return html.join('');
}

/** The text without marks and photos, for short previews. */
export const bare = (text) => text.replace(FILE_MARK, ' ').replace(/\*\*|==|~~/g, '').replace(/\[([^\]]+)\]\(https?:[^)]+\)/g, '$1').replace(/\s+/g, ' ').trim();
export const countWords = (text) => bare(text).split(' ').filter(Boolean).length;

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
/** The part of a text around what was found, with it marked. */
export function snippet(text, query) {
  const whole = bare(text).normalize('NFC');
  const hit = query ? find(whole, query) : null;
  if (!hit) return esc(cut(whole, BEFORE + AFTER));
  const from = Math.max(0, hit.at - BEFORE);
  const end = hit.at + hit.length;
  return `${from ? '…' : ''}${esc(whole.slice(from, hit.at))}<mark>${esc(whole.slice(hit.at, end))}</mark>${esc(cut(whole.slice(end), AFTER))}`;
}
