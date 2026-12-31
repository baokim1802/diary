// The plain view while you type the text of a page on a phone: only the text and Save, in the space above the keyboard.

const TYPING = 'typing'; // the class of the body in the plain view
const SMALL_SCREEN = '(max-width: 800px), (max-height: 500px)';
const MIN_KEYBOARD = 150; // pixels: anything lower is only the bar that a real keyboard shows
const view = window.visualViewport; // the part of the page that the keyboard leaves free

const textBox = () => document.querySelector('.writing textarea');
export const isTyping = () => document.body.classList.contains(TYPING);
const isKeyboardOpen = () => document.documentElement.clientHeight - view.height * view.scale > MIN_KEYBOARD;

/** Scrolls the text so that the line you are on is in view. A copy of the box with the text up to there tells how far down that line is. */
function showLine(box) {
  const copy = box.cloneNode();
  copy.value = box.value.slice(0, box.selectionEnd);
  box.after(copy);
  const style = getComputedStyle(copy);
  copy.style.cssText = 'flex: none; height: 0; min-height: 0';
  const bottom = copy.scrollHeight - parseFloat(style.paddingBottom);
  copy.remove();
  const top = bottom - parseFloat(getComputedStyle(box).lineHeight);
  if (top < box.scrollTop || bottom > box.scrollTop + box.clientHeight) box.scrollTop = top - box.clientHeight / 2;
}

/** Goes back to the whole page, with the same lines of the text on the screen. */
function stopTyping(grow) {
  const box = textBox();
  const read = box?.scrollTop;
  document.body.classList.remove(TYPING);
  if (!box) return;
  grow();
  const main = document.querySelector('main');
  const covered = main.getBoundingClientRect().top + document.querySelector('.writing > header').offsetHeight;
  main.scrollTop = read ? main.scrollTop + box.getBoundingClientRect().top - covered + read : 0;
}

/** Turns the plain view on and off with the keyboard. `grow` makes the text box as high as its text again. */
export function followKeyboard(grow) {
  let height;
  const follow = () => {
    const box = textBox();
    if (!box || document.activeElement !== box || !isKeyboardOpen() || !matchMedia(SMALL_SCREEN).matches) {
      height = undefined;
      if (isTyping()) stopTyping(grow);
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
