// Small building blocks shared by the pages of the diary.
import { esc, field } from './parts.js';
import { hasPlace } from './places.js';
import { STYLE, lettersOn } from './text.js';
import { CALENDAR, MIN_WORD, MOOD_LABEL, TITLE, VIEW, WEATHER_LABEL } from './rules.js';

const VIEW_BUTTON = {
  [VIEW.LISTS]: ['M1.5 2.5h13v11h-13zM5 2.5v11M8.5 2.5v11', 'Show the lists'],
  [VIEW.FULL]: ['M9.5 1.5h5v5M14.5 1.5l-5 5M6.5 14.5h-5v-5M1.5 14.5l5-5', 'Use the whole screen'],
};
/** The button that opens a month in the calendar. */
export const calendarButton = (month) => `<a class="to-calendar" href="#/calendar?month=${month}" aria-label="Show this month in the calendar" title="Show this month in the calendar"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 3.5h12v10.5H2zM2 7h12M5 1.5v3.5M11 1.5v3.5"/></svg></a>`;
const CALENDAR_NAME = { [CALENDAR.DIARY]: 'Diary', [CALENDAR.TODO]: 'To-do' };
/** The buttons that choose what the calendar shows. */
export const calendarSwitch = (chosen, month) => `<div class="periods" role="group" aria-label="What the calendar shows">${Object.entries(CALENDAR_NAME).map(([value, name]) => `<button data-do="calendar-of" data-calendar="${value}" data-month="${month}" aria-pressed="${value === chosen}">${name}</button>`).join('')}</div>`;
/** The buttons that choose how a page is shown. A page without a day has no `month`, so it is not in the calendar. */
export const viewButtons = (id, chosen, month) => `<div class="views" role="group" aria-label="How the page is shown">${Object.values(VIEW).map((view) => { const [icon, label] = VIEW_BUTTON[view]; return `<button data-do="view" data-view="${view}" data-id="${id}" aria-pressed="${view === chosen}" aria-label="${label}" title="${label}"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="${icon}"/></svg></button>`; }).join('')}${month ? calendarButton(month) : ''}</div>`;

/** The weather, the mood and the heart of some pages as small pictures, each one once. */
export const signsOf = (pages) => [...new Set(pages.flatMap(signList))].join('');
export const signs = (page) => signsOf([page]);
const signList = (page) => [...[[page.weather, WEATHER_LABEL[page.weather]], [page.mood, MOOD_LABEL[page.mood]]].filter(([, label]) => label).map(([id, label]) => `<i class="sign ${id}" role="img" aria-label="${label}" title="${label}"></i>`), ...(page.favorite ? ['<i class="heart" role="img" aria-label="Favorite"></i>'] : [])];

/** The title of the diary as HTML. A phone shows the short one. */
export const diaryTitle = (title) => `<span class="not-on-phone">${esc(title)}</span><span class="on-phone">${TITLE.PHONE}</span>`;

/** The title of a page as HTML. A place gets a pin. */
export const titleOf = (page) => (hasPlace(page) ? `<span class="place"><span>${esc(page.title)}</span></span>` : esc(page.title));

// ---------- the buttons for the style of the text ----------

const icon = (path) => `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="${path}"/></svg>`;
const STYLE_BUTTON = {
  [STYLE.BOLD]: ['<b>B</b>', 'Bold (Ctrl+B)'],
  [STYLE.ITALIC]: ['<i>I</i>', 'Italic (Ctrl+I)'],
  [STYLE.UNDERLINE]: ['<u>U</u>', 'Underline (Ctrl+U)'],
  [STYLE.STRIKE]: ['<s>S</s>', 'Strikethrough (Ctrl+Shift+X)'],
  [STYLE.HIGHLIGHT]: ['<mark>A</mark>', 'Highlight (Ctrl+Shift+H)'],
  [STYLE.COLOR]: ['<span>A</span>', 'Text color'],
  [STYLE.HIDDEN]: [icon('M1.5 8s2.4-4.2 6.5-4.2S14.5 8 14.5 8s-2.4 4.2-6.5 4.2S1.5 8 1.5 8zM2.5 14l11-12'), 'Hide until pressed (Ctrl+Shift+P)'],
  [STYLE.CODE]: [icon('M5 4 1.5 8 5 12M11 4l3.5 4L11 12M9.2 2.8 6.8 13.2'), 'Code (Ctrl+Shift+M)'],
};
const COLOR_LABEL = { [STYLE.HIGHLIGHT]: 'Choose the highlight color', [STYLE.COLOR]: 'Choose the text color' };
/** The look of a style button with a color. */
export const chosenStyle = (color) => `--chosen: ${color}; --letters: ${lettersOn(color)}`;
/** `colors` has the color you chose last for highlight and for text. */
export const styleButtons = (colors) => `<div class="styles" role="group" aria-label="Style of the text">${Object.entries(STYLE_BUTTON).map(([style, [sign, label]]) => {
  const button = `<button type="button" class="${style}" data-do="style" data-style="${style}" aria-label="${label}" title="${label}">${sign}</button>`;
  return colors[style] ? `<span class="with-color" style="${chosenStyle(colors[style])}">${button}<input type="color" data-color="${style}" value="${colors[style]}" aria-label="${COLOR_LABEL[style]}" title="${COLOR_LABEL[style]}"></span>` : button;
}).join('')}<button type="button" data-do="add-line" aria-label="Horizontal line" title="Horizontal line">${icon('M1 8q1.75-3 3.5 0T8 8t3.5 0T15 8')}</button></div>`;

// ---------- form fields ----------

/** A field for the secret word or the passcode. It is hidden like a password, but the browser does not offer to save it in place of your real password. */
export const wordField = (label, name, hint = '') => field(label, name, { required: true, attrs: `class="hidden-word" minlength="${MIN_WORD}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false"`, hint });

/** Buttons to choose one of a few signs, or none. */
export const choice = (label, name, labels, value) => `<fieldset class="signs"><legend>${esc(label)}</legend>${Object.entries(labels).map(([id, text]) => `<label title="${text}"><input type="checkbox" name="${name}" value="${id}" ${id === value ? 'checked' : ''} aria-label="${text}"><span aria-hidden="true"><i class="sign ${id}"></i></span></label>`).join('')}</fieldset>`;
