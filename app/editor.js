// The text box of Write. It shows the styles while you type, and gives the text with marks to save. What the browser does
// with each letter is left to the browser, so dictation and Vietnamese keyboards work as everywhere else. Only the buttons, Undo and Paste draw the text again.
import { addBelow, insert, nest, plainOf, readLines, split, stylesAt, toggleStyle, vine, writeLines } from './marks.js';
import { esc } from './parts.js';
import { HTML, JOIN, STYLE } from './text.js';

const MARKED = 'text/x-diary'; // copied text with its marks, for pasting here again
const TOGETHER_MS = 800; // letters typed without a longer pause are one step of Undo
const MAX_STEPS = 200;
const SPACE = /\u00a0/g; // browsers write some spaces like this
const CODE_LINE = 'code-line';
const INPUT = { LINE: 'insertLineBreak', PARAGRAPH: 'insertParagraph', DROP: 'insertFromDrop', BACK: 'deleteContentBackward', FORWARD: 'deleteContentForward', UNDO: 'historyUndo', REDO: 'historyRedo' };
/** What the browser calls the styles in its own menus. Others that start with FORMAT do nothing here. */
const FORMAT = 'format';
const FORMATS = { formatBold: STYLE.BOLD, formatItalic: STYLE.ITALIC, formatUnderline: STYLE.UNDERLINE, formatStrikeThrough: STYLE.STRIKE };
const TAGS = { B: STYLE.BOLD, STRONG: STYLE.BOLD, I: STYLE.ITALIC, EM: STYLE.ITALIC, U: STYLE.UNDERLINE, S: STYLE.STRIKE, STRIKE: STYLE.STRIKE, MARK: STYLE.HIGHLIGHT, CODE: STYLE.CODE };
const CLASSES = { colored: STYLE.COLOR, secret: STYLE.HIDDEN };

let box = null; // the element you type in
let tellChange = null;
let selected = null; // the last selection in the box. It stays when you press a button
let steps = []; // for Undo: { lines, start, end }
let now = 0; // the step that is shown
let typedAt = 0;

// ---------- between the page and the lines ----------

const wrap = (style, value, words) => (style === STYLE.HIDDEN ? `<span class="secret">${words}</span>` : HTML[style](words, value === true ? '' : value));
function lineHtml(line) {
  if (line.isVine) return '<div class="vine-line" contenteditable="false"><hr></div>';
  if (line.fence) return `<div class="${CODE_LINE}" data-fence="${esc(line.fence)}">${esc(plainOf(line)) || '<br>'}</div>`;
  return `<div>${nest(line.runs, wrap, esc) || '<br>'}</div>`;
}

const styleOf = (el) => TAGS[el.tagName] ?? Object.entries(CLASSES).find(([name]) => el.classList.contains(name))?.[1];
const isBlock = (el) => ['DIV', 'P', 'PRE', 'LI', 'UL', 'OL', 'BLOCKQUOTE'].includes(el.tagName);
function isLastIn(node, block) {
  for (let el = node; el !== block; el = el.parentNode) if (el.nextSibling) return false;
  return true;
}

/** Takes over the selection of the browser while it is in the box. */
function keepSelection() {
  const selection = getSelection();
  if (!selection.rangeCount || !box.contains(selection.anchorNode) || !box.contains(selection.focusNode)) return false;
  selected = selection.getRangeAt(0).cloneRange();
  return true;
}

/** Reads the lines from the box, and where the selection is: { lines, start, end }. */
function read() {
  if (document.activeElement === box) keepSelection();
  const lines = [];
  let line = null;
  let length = 0;
  const begin = (el) => { line = { runs: [], ...(el?.dataset.fence ? { fence: el.dataset.fence } : {}) }; length = 0; lines.push(line); };
  const ends = selected ? [[selected.startContainer, selected.startOffset], [selected.endContainer, selected.endOffset]] : [];
  const spots = [];
  const note = (node, offset, extra = 0) => ends.forEach(([container, at], i) => { if (container === node && at === offset) spots[i] = line ? { line: lines.length - 1, at: length + extra } : { line: lines.length, at: 0 }; });
  const visitText = (node, styles) => {
    if (!line) begin();
    node.data.replace(SPACE, ' ').split('\n').forEach((text, i) => {
      if (i) begin();
      if (!i) for (const at of new Set(ends.map(([, offset]) => offset))) note(node, at, at);
      if (text) { line.runs.push({ text, styles: line.fence ? {} : styles }); length += text.length; }
    });
  };
  const visit = (parent, styles, block) => {
    [...parent.childNodes].forEach((node, i) => {
      note(parent, i);
      if (node.nodeType === Node.TEXT_NODE) visitText(node, styles);
      else if (node.nodeType !== Node.ELEMENT_NODE) return;
      else if (node.classList.contains('vine-line') || node.tagName === 'HR') { lines.push(vine()); line = null; }
      else if (node.tagName === 'BR') { if (!line) begin(); else if (!isLastIn(node, block)) begin(block === box ? null : block); }
      else if (isBlock(node)) {
        begin(node);
        visit(node, {}, node);
        line = null;
      } else {
        const style = styleOf(node);
        visit(node, style ? { ...styles, [style]: node.dataset.color ?? true } : styles, block);
      }
    });
    note(parent, parent.childNodes.length);
  };
  visit(box, {}, box);
  if (!lines.length) begin();
  const last = { line: lines.length - 1, at: plainOf(lines.at(-1)).length };
  const [start = last, end = start] = spots.map((spot) => (spot.line < lines.length ? spot : last));
  return { lines, start, end };
}

/** The place in the page of a spot in the text. */
function placeOf({ line, at }) {
  const el = box.children[line];
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  let rest = at;
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (rest <= node.data.length) return [node, rest];
    rest -= node.data.length;
  }
  return [el, 0];
}
function select(start, end) {
  const range = document.createRange();
  range.setStart(...placeOf(start));
  range.setEnd(...placeOf(end));
  selected = range;
  if (document.activeElement !== box) return;
  const selection = getSelection();
  selection.removeAllRanges();
  selection.addRange(range);
}
const showEmpty = () => box.classList.toggle('is-empty', box.children.length < 2 && !box.querySelector('hr') && !box.textContent.replaceAll(JOIN, ''));
function draw({ lines, start, end }) {
  const at = box.scrollTop;
  box.innerHTML = lines.map(lineHtml).join('');
  box.scrollTop = at;
  select(start, end);
  showEmpty();
  showPressed();
}

// ---------- steps for Undo ----------

function keepStep(step) {
  steps = [...steps.slice(0, now + 1), step].slice(-MAX_STEPS);
  now = steps.length - 1;
}
function change(step) {
  typedAt = 0;
  keepStep(step);
  draw(step);
  tellChange();
}
function goTo(step) {
  if (!steps[step]) return;
  now = step;
  typedAt = 0;
  draw(steps[now]);
  tellChange();
}

// ---------- what app.js uses ----------

/** Starts the text box. `changed` is called after each change. */
export function openEditor(el, text, changed) {
  box = el;
  tellChange = changed;
  selected = null;
  const lines = readLines(text);
  const last = { line: lines.length - 1, at: plainOf(lines.at(-1)).length };
  steps = [{ lines, start: last, end: last }];
  now = 0;
  typedAt = 0;
  draw(steps[0]);
  box.addEventListener('beforeinput', beforeInput);
  box.addEventListener('input', onInput);
  box.addEventListener('keydown', onKey);
  box.addEventListener('copy', copy);
  box.addEventListener('cut', (e) => { copy(e); const { lines: all, start, end } = read(); change(insert(all, start, end, [{ runs: [] }])); });
  box.addEventListener('paste', paste);
}
export const isOpen = () => Boolean(box?.isConnected);
/** The text with its marks. */
export const textNow = () => writeLines(read().lines);
export function setText(text) {
  const lines = readLines(text);
  const last = { line: lines.length - 1, at: plainOf(lines.at(-1)).length };
  change({ lines, start: last, end: last });
}
export function focus() {
  if (document.activeElement === box) return;
  const wanted = selected;
  box.focus({ preventScroll: true });
  selected = wanted;
  if (!selected) return;
  const selection = getSelection();
  selection.removeAllRanges();
  selection.addRange(selected);
}
export function hasSelection() {
  const { start, end } = read();
  return start.line !== end.line || start.at !== end.at;
}
/** Gives the selection a style or takes it away. See toggleStyle. */
export function setStyle(style, options) {
  focus();
  const { lines, start, end } = read();
  change(toggleStyle(lines, start, end, style, options));
}
export function addVine() {
  focus();
  const { lines, end } = read();
  change(addBelow(lines, end, [vine()]));
}
/** Puts a line of text below the cursor, such as the place of a photo. */
export function addText(text) {
  const { lines, end } = read();
  change(addBelow(lines, end, [{ runs: [{ text, styles: {} }] }]));
}
/** The text with marks, in three parts: before, in and after the selection. */
export function partsNow() {
  const { lines, start, end } = read();
  return Object.fromEntries(Object.entries(split(lines, start, end)).map(([name, part]) => [name, writeLines(part)]));
}

/** Shows on the buttons which styles the words at the cursor have. */
function showPressed() {
  const { lines, start, end } = read();
  const isCursor = start.line === end.line && start.at === end.at;
  const styles = isCursor ? stylesAt(lines, start) : stylesAt(lines, { ...start, at: start.at + 1 });
  for (const button of document.querySelectorAll('.styles [data-style]')) button.setAttribute('aria-pressed', Boolean(styles[button.dataset.style] || (button.dataset.style === STYLE.CODE && lines[start.line].fence)));
}
export function followSelection() {
  document.addEventListener('selectionchange', () => {
    if (isOpen() && keepSelection()) showPressed();
  });
}

// ---------- what happens in the box ----------

const lineAt = (node) => { let el = node; while (el && el.parentNode !== box) el = el.parentNode; return el; };

function beforeInput(e) {
  const { inputType } = e;
  if (inputType.startsWith(FORMAT)) { e.preventDefault(); if (FORMATS[inputType]) setStyle(FORMATS[inputType]); }
  if (inputType === INPUT.UNDO) { e.preventDefault(); goTo(now - 1); }
  if (inputType === INPUT.REDO) { e.preventDefault(); goTo(now + 1); }
  if (inputType === INPUT.DROP) e.preventDefault();
  if (inputType === INPUT.LINE) { e.preventDefault(); document.execCommand(INPUT.PARAGRAPH); } // every new line is one of its own
  const { anchorNode, anchorOffset, isCollapsed } = getSelection();
  if (inputType === INPUT.PARAGRAPH) { // Enter on the empty last line of code goes on below the block
    const line = lineAt(anchorNode);
    if (line?.classList.contains(CODE_LINE) && !line.textContent && !line.nextElementSibling?.classList.contains(CODE_LINE)) {
      e.preventDefault();
      line.classList.remove(CODE_LINE);
      delete line.dataset.fence;
      onInput();
      tellChange();
    }
  }
  if (isCollapsed && [INPUT.BACK, INPUT.FORWARD].includes(inputType)) { // beside the vine only the vine is deleted
    const { lines, start } = read();
    const beside = inputType === INPUT.BACK ? start.at === 0 && start.line - 1 : start.at === plainOf(lines[start.line]).length && start.line + 1;
    if (beside !== false && lines[beside]?.isVine) {
      e.preventDefault();
      const line = start.line - (beside < start.line ? 1 : 0);
      change({ lines: lines.toSpliced(beside, 1), start: { ...start, line }, end: { ...start, line } });
      return;
    }
  }
  if (inputType === INPUT.BACK && isCollapsed && anchorNode.nodeType === Node.TEXT_NODE && anchorNode.data[anchorOffset - 1] === JOIN) anchorNode.deleteData(anchorOffset - 1, 1); // the invisible sign goes together with the letter before it
}

function onInput(e) {
  if (!e?.isComposing) {
    if (!box.textContent && box.children.length < 2 && !box.querySelector('hr')) { // everything was deleted, and the styles with it
      box.innerHTML = lineHtml({ runs: [] });
      select({ line: 0, at: 0 }, { line: 0, at: 0 });
    }
    // Some browsers write the look of a deleted line on the words that are joined to another line.
    for (const el of box.querySelectorAll('[style]:not(mark, .colored)')) el.removeAttribute('style');
  }
  showEmpty();
  const step = read();
  if (now > 0 && Date.now() - typedAt < TOGETHER_MS) { steps = [...steps.slice(0, now), step]; } else keepStep(step);
  typedAt = Date.now();
}

function onKey(e) {
  if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
  const key = e.key.toLowerCase();
  if (key !== 'z' && key !== 'y') return;
  e.preventDefault();
  goTo(key === 'y' || e.shiftKey ? now + 1 : now - 1);
}

function copy(e) {
  if (!hasSelection()) return;
  e.preventDefault();
  const { lines, start, end } = read();
  const { chosen } = split(lines, start, end);
  e.clipboardData.setData('text/plain', chosen.map((line) => plainOf(line).replaceAll(JOIN, '')).join('\n'));
  e.clipboardData.setData(MARKED, writeLines(chosen));
}
function paste(e) {
  e.preventDefault();
  const text = (e.clipboardData.getData(MARKED) || e.clipboardData.getData('text/plain')).replace(/\r\n?/g, '\n');
  if (!text) return;
  const { lines, start, end } = read();
  change(insert(lines, start, end, readLines(text)));
}
