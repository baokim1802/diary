// The plain view while you type the text of a page on a phone: only the text and Save, in the space above the keyboard.

const TYPING = 'typing'; // the class of the body in the plain view
const SMALL_SCREEN = '(max-width: 800px), (max-height: 500px)';
const MIN_KEYBOARD = 150; // pixels: anything lower is only the bar that a real keyboard shows
const view = window.visualViewport; // the part of the page that the keyboard leaves free

const textBox = () => document.querySelector('.writing .text');
const isTyping = () => document.body.classList.contains(TYPING);
const isKeyboardOpen = () => document.documentElement.clientHeight - view.height * view.scale > MIN_KEYBOARD;

/** Scrolls the text so that the line you are on is in view. */
function showLine(box) {
  const { focusNode } = getSelection();
  if (!box.contains(focusNode)) return;
  const range = document.createRange();
  range.setStart(focusNode, getSelection().focusOffset);
  const element = focusNode.nodeType === Node.TEXT_NODE ? focusNode.parentElement : focusNode;
  const line = range.getClientRects()[0] ?? element.getBoundingClientRect(); // an empty line has no letters to measure
  const seen = box.getBoundingClientRect();
  if (line.top < seen.top || line.bottom > seen.bottom) box.scrollTop += line.top - seen.top - box.clientHeight / 2;
}

/** Goes back to the whole page, with the same lines of the text on the screen. */
function stopTyping() {
  const box = textBox();
  const read = box?.scrollTop;
  document.body.classList.remove(TYPING);
  if (!box) return;
  const main = document.querySelector('main');
  const covered = main.getBoundingClientRect().top + document.querySelector('.writing > header').offsetHeight;
  main.scrollTop = read ? main.scrollTop + box.getBoundingClientRect().top - covered + read : 0;
}

/** Turns the plain view on and off with the keyboard. */
export function followKeyboard() {
  let height;
  const follow = () => {
    const box = textBox();
    if (!box || document.activeElement !== box || !isKeyboardOpen() || !matchMedia(SMALL_SCREEN).matches) {
      height = undefined;
      if (isTyping()) stopTyping();
      return;
    }
    document.body.style.setProperty('--seen-top', `${view.offsetTop}px`);
    document.body.style.setProperty('--seen-height', `${view.height}px`);
    document.body.classList.add(TYPING);
    if (height !== view.height) showLine(box);
    height = view.height;
  };
  view.addEventListener('resize', follow);
  view.addEventListener('scroll', follow);
  // Another field can take over while the keyboard stays open. Save is left out: the page must not move under your finger.
  document.addEventListener('focusin', (e) => { if (!e.target.closest('.writing > header')) follow(); });
}
