// The text of a page while you write it, as lines of pieces with styles. It is read from the saved text and written back with marks.
//   a line           { runs: [{ text, styles }] }, where `styles` has true or the color for each style
//   a line of code   { fence, runs }: `fence` is the line above the block, such as ```
//   the vine         { isVine: true, runs: [] }
// A spot in the text is { line, at }: the number of the line, and how many letters stand before it.
import { BULLET, FENCE, ITALIC_AFTER, JOIN, LETTER, LINE, LINE_ROW, MARK, STYLE, TABLE_ROW, codeBlocks, runsOf } from './text.js';

export const plainOf = (line) => line.runs.map(({ text }) => text).join('');
const isText = (line) => !line.fence && !line.isVine;
const emptyLine = () => ({ runs: [] });

export function readLines(text) {
  const source = text.split('\n');
  const blocks = new Map(codeBlocks(source).map(({ from, to }) => [from, to]));
  const lines = [];
  for (let i = 0; i < source.length; i++) {
    if (blocks.has(i)) {
      const code = source.slice(i + 1, blocks.get(i));
      for (const row of code.length ? code : ['']) lines.push({ fence: source[i].trim(), runs: [{ text: row, styles: {} }] });
      i = blocks.get(i);
    } else if (LINE_ROW.test(source[i])) lines.push({ isVine: true, runs: [] });
    else lines.push({ runs: runsOf(source[i]) });
  }
  return lines;
}

// ---------- writing the marks ----------

/** The styles from the outside to the inside. */
const ORDER = [STYLE.HIDDEN, STYLE.HIGHLIGHT, STYLE.COLOR, STYLE.BOLD, STYLE.STRIKE, STYLE.UNDERLINE, STYLE.ITALIC, STYLE.CODE];
const STARTS_WITH_LETTER = new RegExp(`^${LETTER}`, 'u');
const ENDS_WITH_LETTER = new RegExp(`${LETTER}$`, 'u');
const ITALIC_FITS = new RegExp(`${ITALIC_AFTER}$`, 'u');

/** Puts runs next to each other that have the same value of a style together: [{ value, runs }]. */
function groupBy(runs, style) {
  const groups = [];
  for (const run of runs) {
    const value = run.styles[style];
    if (groups.length && groups.at(-1).value === value) groups.at(-1).runs.push(run); else groups.push({ value, runs: [run] });
  }
  return groups;
}
/** Runs as nested styles. `wrap(style, value, inner)` and `show(text)` make the result, such as HTML. */
export function nest(runs, wrap, show, order = ORDER) {
  const [style, ...inside] = order;
  if (!style) return runs.map(({ text }) => show(text)).join('');
  return groupBy(runs, style).map(({ value, runs: same }) => { const inner = nest(same, wrap, show, inside); return value ? wrap(style, value, inner) : inner; }).join('');
}

/** The part of some runs between two places. */
function cut(runs, from, to = Infinity) {
  let at = 0;
  return runs.flatMap((run) => {
    const text = run.text.slice(Math.max(0, from - at), Math.max(0, to - at));
    at += run.text.length;
    return text ? [{ ...run, text }] : [];
  });
}

/** Writes one line with marks. A mark never stands beside a space inside the style, and JOIN goes where a mark would touch a letter. */
function writeRuns(runs) {
  const used = ORDER.filter((style) => MARK[style].length > 1 && runs.some((run) => run.styles[style]));
  let out = '';
  let isClosed = false; // the last thing written is the end of a style
  const writeText = (text) => {
    let safe = text;
    // The same signs as a part of the text are kept apart, so they are not read as the end or the start of a style.
    for (const style of used) safe = style === STYLE.HIDDEN ? safe.replaceAll('|', `${JOIN}|${JOIN}`) : safe.replaceAll(MARK[style], [...MARK[style]].join(JOIN));
    out += isClosed && STARTS_WITH_LETTER.test(safe) ? JOIN + safe : safe;
    isClosed = false;
  };
  const write = (part, order) => {
    const [style, ...inside] = order;
    if (!style) { for (const { text } of part) writeText(text); return; }
    for (const { value, runs: same } of groupBy(part, style)) {
      const words = plainOf({ runs: same });
      const from = words.length - words.trimStart().length;
      const to = words.trimEnd().length;
      if (!value || from >= to) { write(same, inside); continue; }
      write(cut(same, 0, from), inside);
      const mark = MARK[style];
      if (style === STYLE.ITALIC ? !ITALIC_FITS.test(out) : ENDS_WITH_LETTER.test(out)) out += JOIN;
      out += mark + (value === true ? '' : `{${value}}`);
      const start = out.length;
      isClosed = false;
      write(cut(same, from, to), inside);
      if (out[start] === mark.at(-1)) out = `${out.slice(0, start)}${JOIN}${out.slice(start)}`;
      out += (out.at(-1) === mark.at(-1) ? JOIN : '') + mark;
      isClosed = true;
      write(cut(same, to), inside);
    }
  };
  write(runs.map((run) => ({ ...run, text: run.text.replaceAll(JOIN, '') })).filter(({ text }) => text), ORDER);
  return out;
}

export function writeLines(lines) {
  const out = [];
  lines.forEach((line, i) => {
    if (line.fence && lines[i - 1]?.fence !== line.fence) out.push(line.fence);
    out.push(line.isVine ? LINE : line.fence ? plainOf(line).replaceAll(JOIN, '') : writeRuns(line.runs));
    if (line.fence && lines[i + 1]?.fence !== line.fence) out.push(FENCE);
  });
  return out.join('\n');
}

// ---------- changing the text ----------

const IS_LETTER = new RegExp(LETTER, 'u');
const NOT_TEXT = /\[photo \d+\]/g;
const NOT_TEXT_IN_ROW = /\[photo \d+\]|\|/g;

/** The parts between two places of a line that can have a style: without the sign of a list, the photos and the borders of a table. */
function freeParts(line, from, to) {
  const text = plainOf(line);
  const item = text.match(BULLET);
  const parts = [];
  let start = item ? text.length - item[1].length : 0;
  for (const { index, 0: { length } } of [...text.matchAll(TABLE_ROW.test(text) ? NOT_TEXT_IN_ROW : NOT_TEXT), { index: text.length, 0: '' }]) {
    const part = { from: Math.max(from, start), to: Math.min(to, index) };
    if (part.from < part.to) parts.push(part);
    start = index + length;
  }
  return parts;
}
const withStyle = (styles, style, value) => { const { [style]: old, ...others } = styles; return value ? { ...others, [style]: value } : others; };
const restyle = (runs, { from, to }, style, value) => [...cut(runs, 0, from), ...cut(runs, from, to).map((run) => ({ ...run, styles: withStyle(run.styles, style, value) })), ...cut(runs, to)];

/** The styles of what you type at a spot: those of the letter before it, or of the first one in the line. */
export function stylesAt(lines, { line, at }) {
  const { runs } = lines[line];
  return (cut(runs, Math.max(0, at - 1), Math.max(1, at))[0] ?? { styles: {} }).styles;
}

/** Makes blocks of code of the lines, or normal lines again when there is one already. */
function toggleBlock(lines, from, to) {
  if (!lines.slice(from, to + 1).some((line) => line.fence)) return lines.map((line, i) => (i < from || i > to || line.isVine ? line : { fence: FENCE, runs: [{ text: plainOf(line), styles: {} }] }));
  let [first, last] = [from, to];
  while (lines[first].fence && lines[first - 1]?.fence) first--;
  while (lines[last].fence && lines[last + 1]?.fence) last++;
  return lines.map((line, i) => (i >= first && i <= last && line.fence ? { runs: line.runs } : line));
}

/**
 * Gives the words between two spots a style, or takes it away when all of them have it. Without a selection it is the word
 * around the cursor, or what you type next. `value` is true or a color, and with `isNew` the words always get it.
 * Returns the new { lines, start, end }.
 */
export function toggleStyle(lines, start, end, style, { value = true, isNew = false } = {}) {
  const isCursor = start.line === end.line && start.at === end.at;
  if (style === STYLE.CODE && (start.line !== end.line || lines[start.line].fence)) return { lines: toggleBlock(lines, start.line, end.line), start, end };
  let [from, to] = [start.at, end.at];
  if (isCursor) {
    const line = lines[start.line];
    if (!isText(line)) return { lines, start, end };
    const text = plainOf(line);
    const isLetter = (at) => IS_LETTER.test(text[at] ?? '');
    if (!isLetter(from - 1) || !isLetter(from)) {
      const styles = stylesAt(lines, start);
      const run = { text: JOIN, styles: withStyle(styles, style, styles[style] && !isNew ? false : value) };
      const spot = { line: start.line, at: from + 1 };
      return { lines: lines.with(start.line, { runs: [...cut(line.runs, 0, from), run, ...cut(line.runs, from)] }), start: spot, end: spot };
    }
    while (isLetter(from - 1)) from--;
    while (isLetter(to)) to++;
  }
  const partsIn = (line, i) => (i < start.line || i > end.line || !isText(line) ? [] : freeParts(line, i === start.line ? from : 0, i === end.line ? to : Infinity));
  const hasStyle = lines.every((line, i) => partsIn(line, i).every((part) => cut(line.runs, part.from, part.to).every((run) => run.styles[style] || !run.text.trim())));
  const next = hasStyle && !isNew ? false : value;
  return { lines: lines.map((line, i) => partsIn(line, i).reduce((done, part) => ({ runs: restyle(done.runs, part, style, next) }), line)), start, end };
}

const upTo = (lines, { line, at }) => [...lines.slice(0, line), { ...lines[line], runs: cut(lines[line].runs, 0, at) }];
const after = (lines, { line, at }) => [{ ...lines[line], runs: cut(lines[line].runs, at) }, ...lines.slice(line + 1)];
/** The lines before, between and after two spots. */
export function split(lines, start, end) {
  const rest = after(lines, start);
  return { before: upTo(lines, start), chosen: upTo(rest, { line: end.line - start.line, at: end.line === start.line ? end.at - start.at : end.at }), after: after(lines, end) };
}

/** Puts lines in the place of what is between two spots. The first and the last one become a part of the lines around them. */
export function insert(lines, start, end, added) {
  const { before, after: rest } = split(lines, start, end);
  const first = before.pop();
  const [last, ...others] = rest;
  const middle = added.map((line) => (first.fence ? { ...first, runs: [{ text: line.isVine ? LINE : plainOf(line), styles: {} }] } : line));
  const isJoined = (line) => !line.isVine && (first.fence || !line.fence);
  if (isJoined(middle[0])) middle[0] = { ...middle[0], runs: [...first.runs, ...middle[0].runs] }; else if (first.runs.length) middle.unshift(first);
  if (!isJoined(middle.at(-1))) middle.push({ ...last, runs: [] });
  const spot = { line: before.length + middle.length - 1, at: plainOf(middle.at(-1)).length };
  middle[middle.length - 1] = { ...middle.at(-1), runs: [...middle.at(-1).runs, ...last.runs] };
  return { lines: [...before, ...middle, ...others], start: spot, end: spot };
}

/** Puts lines below the line of a spot, or in its place when that is empty. The cursor goes on below them. */
export function addBelow(lines, { line }, added) {
  const isEmpty = isText(lines[line]) && !plainOf(lines[line]).replaceAll(JOIN, '').trim();
  const before = lines.slice(0, isEmpty ? line : line + 1);
  const rest = lines.slice(line + 1);
  const spot = { line: before.length + added.length, at: 0 };
  return { lines: [...before, ...added, ...(rest.length && isText(rest[0]) ? rest : [emptyLine(), ...rest])], start: spot, end: spot };
}
export const vine = () => ({ isVine: true, runs: [] });
