// Small building blocks shared by all pages.
import { hasPlace } from './places.js';
import { MIN_WORD, MOOD_LABEL, TITLE, VIEW, WEATHER_LABEL } from './rules.js';
import { esc } from './text.js';

export const plural = (n, word) => `${n.toLocaleString('en-US')} ${word}${n === 1 ? '' : 's'}`;

const TOAST_MS = 4500;
let toastTimer;
export function toast(message, isError = false) {
  const el = document.getElementById('toast');
  el.textContent = message;
  el.className = isError ? 'show err' : 'show';
  el.hidePopover?.();
  el.showPopover?.(); // puts it above a pop-up that is open
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.className = ''; }, TOAST_MS);
}

export const hideToast = () => { document.getElementById('toast').className = ''; };

const sheet = () => document.getElementById('sheet');
export function openSheet(title, body) {
  sheet().innerHTML = `<header><h2>${esc(title)}</h2><button class="icon" data-do="close" aria-label="Close">✕</button></header>${body}`;
  if (!sheet().open) sheet().showModal();
  sheet().scrollTop = 0;
}
export const closeSheet = () => sheet().close();

/** Asks before something important. Resolves to true or false. */
export function ask(question, yes, no = 'Cancel') {
  const box = document.getElementById('ask');
  box.innerHTML = `<form method="dialog"><p>${esc(question)}</p><footer><button class="btn" value="">${esc(no)}</button><button class="btn primary" value="yes">${esc(yes)}</button></footer></form>`;
  box.returnValue = '';
  box.showModal();
  return new Promise((resolve) => box.addEventListener('close', () => resolve(box.returnValue === 'yes'), { once: true }));
}

const FLOWERS = 12; // the classes flower0 to flower11 in style.css
/** One of the small flowers, always the same one for the same text. */
export const flowerOf = (text) => `flower${[...text].reduce((n, c) => (n * 31 + c.codePointAt(0)) % 9973, 7) % FLOWERS}`;

const ARROW = { back: 'M10 2 4 8l6 6', next: 'm6 2 6 6-6 6' };
/** A round < or > link. */
export const arrow = (way, href, label) => `<a class="arrow ${flowerOf(label)}" href="${esc(href)}" aria-label="${esc(label)}" title="${esc(label)}"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="${ARROW[way]}"/></svg></a>`;

const VIEW_BUTTON = {
  [VIEW.LISTS]: ['M1.5 2.5h13v11h-13zM5 2.5v11M8.5 2.5v11', 'Show the lists'],
  [VIEW.FULL]: ['M9.5 1.5h5v5M14.5 1.5l-5 5M6.5 14.5h-5v-5M1.5 14.5l5-5', 'Use the whole screen'],
};
/** The button that opens a month in the calendar. */
export const calendarButton = (month) => `<a class="to-calendar" href="#/calendar?month=${month}" aria-label="Show this month in the calendar" title="Show this month in the calendar"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 3.5h12v10.5H2zM2 7h12M5 1.5v3.5M11 1.5v3.5"/></svg></a>`;
/** The buttons that choose how a page is shown. A page without a day has no `month`, so it is not in the calendar. */
export const viewButtons = (id, chosen, month) => `<div class="views" role="group" aria-label="How the page is shown">${Object.values(VIEW).map((view) => { const [icon, label] = VIEW_BUTTON[view]; return `<button data-do="view" data-view="${view}" data-id="${id}" aria-pressed="${view === chosen}" aria-label="${label}" title="${label}"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="${icon}"/></svg></button>`; }).join('')}${month ? calendarButton(month) : ''}</div>`;

export const empty = (text) => `<p class="empty">${text}</p>`;

/** The weather, the mood and the heart of some pages as small pictures, each one once. */
export const signsOf = (pages) => [...new Set(pages.flatMap(signList))].join('');
export const signs = (page) => signsOf([page]);
const signList = (page) => [...[[page.weather, WEATHER_LABEL[page.weather]], [page.mood, MOOD_LABEL[page.mood]]].filter(([, label]) => label).map(([id, label]) => `<i class="sign ${id}" role="img" aria-label="${label}" title="${label}"></i>`), ...(page.favorite ? ['<i class="heart" role="img" aria-label="Favorite"></i>'] : [])];

/** The title of the diary as HTML. A phone shows the short one. */
export const diaryTitle = (title) => `<span class="not-on-phone">${esc(title)}</span><span class="on-phone">${TITLE.PHONE}</span>`;

/** The title of a page as HTML. A place gets a pin. */
export const titleOf = (page) => (hasPlace(page) ? `<span class="place"><span>${esc(page.title)}</span></span>` : esc(page.title));

// ---------- form fields ----------

/** A labelled field. Required ones get a red star after the title. */
export function field(label, name, { value = '', type = 'text', required = false, attrs = '', hint = '' } = {}) {
  const star = required ? ' <span class="star" aria-hidden="true">*</span>' : '';
  return `<div class="field"><label for="f-${name}">${esc(label)}${star}</label><input type="${type}" id="f-${name}" name="${name}" ${required ? 'required' : ''} ${attrs} value="${esc(value)}">${hint ? `<small>${hint}</small>` : ''}</div>`;
}

/** A field for the secret word or the passcode. It is hidden like a password, but the browser does not offer to save it in place of your real password. */
export const wordField = (label, name, hint = '') => field(label, name, { required: true, attrs: `class="hidden-word" minlength="${MIN_WORD}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false"`, hint });

/** Buttons to choose one of a few signs, or none. */
export const choice = (label, name, labels, value) => `<fieldset class="signs"><legend>${esc(label)}</legend>${Object.entries(labels).map(([id, text]) => `<label title="${text}"><input type="checkbox" name="${name}" value="${id}" ${id === value ? 'checked' : ''} aria-label="${text}"><span aria-hidden="true"><i class="sign ${id}"></i></span></label>`).join('')}</fieldset>`;
