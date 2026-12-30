// Small building blocks shared by all pages.
import { MIN_WORD, MOOD_LABEL, WEATHER_LABEL } from './rules.js';
import { esc } from './text.js';

export const plural = (n, word) => `${n.toLocaleString('en-US')} ${word}${n === 1 ? '' : 's'}`;

const TOAST_MS = 4500;
let toastTimer;
export function toast(message, isError = false) {
  const el = document.getElementById('toast');
  el.textContent = message;
  el.className = isError ? 'show err' : 'show';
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

export const empty = (text) => `<p class="empty">${text}</p>`;

/** The weather and the mood of a page as small pictures. */
export const signs = (page) => [WEATHER_LABEL[page.weather], MOOD_LABEL[page.mood]].filter(Boolean).map(([sign, label]) => `<span class="sign" role="img" aria-label="${label}" title="${label}">${sign}</span>`).join('') + (page.favorite ? '<i class="heart" role="img" aria-label="Favorite"></i>' : '');

// ---------- form fields ----------

/** A labelled field. Required ones get a red star after the title. */
export function field(label, name, { value = '', type = 'text', required = false, attrs = '', hint = '' } = {}) {
  const star = required ? ' <span class="star" aria-hidden="true">*</span>' : '';
  return `<div class="field"><label for="f-${name}">${esc(label)}${star}</label><input type="${type}" id="f-${name}" name="${name}" ${required ? 'required' : ''} ${attrs} value="${esc(value)}">${hint ? `<small>${hint}</small>` : ''}</div>`;
}

/** A field for the secret word or the short code. It is hidden like a password, but the browser does not offer to save it in place of your real password. */
export const wordField = (label, name, hint = '') => field(label, name, { required: true, attrs: `class="hidden-word" minlength="${MIN_WORD}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false"`, hint });

/** Buttons to choose one of a few signs, or none. */
export const choice = (label, name, labels, value) => `<fieldset class="signs"><legend>${esc(label)}</legend>${Object.entries(labels).map(([id, [sign, text]]) => `<label title="${text}"><input type="checkbox" name="${name}" value="${id}" ${id === value ? 'checked' : ''} aria-label="${text}"><span aria-hidden="true">${sign}</span></label>`).join('')}</fieldset>`;
