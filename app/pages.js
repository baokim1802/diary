// The screens. Each function returns HTML for the part of the address after '#'.
import * as data from './data.js';
import { SHORT_DAY, addDays, addMonths, daysInMonth, isDay, monthKey, monthName, newYearOf, showDay, sinceMonday, today, weekOf, yearOf } from './dates.js';
import { CALENDAR, MIN_WORD, MOOD_LABEL, VIEW, WEATHER_LABEL, YEAR, isSecret, isSound } from './rules.js';
import { MAX_ADDRESS, MAX_PLACE, hasPlace, isPlaceName, isSamePlace, tidy } from './places.js';
import { arrow, empty, esc, field, flowerOf, plural } from './parts.js';
import { VIEW as TODO } from './todo-rules.js';
import { bare, countWords, filesIn, find, preview, snippet, toHtml } from './text.js';
import { calendarButton, calendarSwitch, choice, signs, signsOf, styleButtons, titleOf, viewButtons, wordField } from './ui.js';

const MAX_FOUND = 100;
const MAX_TITLE = 120; // letters, for a New Year page and for old pages with a sentence as their title
const MAX_MEMORIES = 12;
const LATEST = 20; // more than fit on a normal screen: app.js hides the ones without room
const NO_DATE = 'none'; // in place of a month, for old pages whose day is not known
export const ONLY_FAVORITES = 'favorites';

const pageLink = (page) => `#/${isSecret(page) ? 'new-year' : 'page'}/${page.id}`;
const dayLink = (page) => `#/day/${page.date}`;
const nameOf = (page) => page.title || (page.date ? '' : page.origin.name);
const firstPhoto = (page) => page.files.find((file) => !isSound(file.type));

/** A photo that app.js opens and puts in after the page is drawn. */
const photo = (file, cls = '') => `<span class="photo ${cls} ${file.shown ? 'sized' : ''}" data-file="${file.id}" style="${file.width ? `aspect-ratio: ${file.width} / ${file.height}; --wide: ${file.width}px;` : ''}${file.shown ? `--shown: ${file.shown}px` : ''}"></span>`;

// ---------- home ----------

function memory(page, day) {
  const years = yearOf(day) - yearOf(page.date);
  const picture = firstPhoto(page);
  return `<a class="memory ${flowerOf(page.id)}" href="${pageLink(page)}"><small class="ago">${years ? `${plural(years, 'year')} ago` : 'Today'}</small>
    <strong>${showDay(page.date)}</strong><span class="line">${signs(page)} ${titleOf(page)}</span>
    ${picture ? photo(picture) : ''}<p>${snippet(page.text)}</p></a>`;
}

const inFull = new Intl.NumberFormat('en-US');
const inShort = new Intl.NumberFormat('en-US', { notation: 'compact' });

/** The whole diary as a garden: one flower for each year. The stem is longer when the year has more pages. */
function garden(pages) {
  const years = new Map(); // year -> { count, month }: its pages, and its first month
  for (const page of pages) {
    const year = yearOf(page.date);
    years.set(year, { count: (years.get(year)?.count ?? 0) + 1, month: years.get(year)?.month ?? monthKey(page.date) });
  }
  const most = Math.max(...[...years.values()].map(({ count }) => count));
  const flower = ([year, { count, month }]) => {
    const label = `${year}: ${plural(count, 'page')}`;
    return `<a class="${flowerOf(String(year))}" href="#/diary/${month}" style="--tall: ${count / most}" aria-label="${label}" title="${label}"><i></i><small>${String(year).slice(2)}</small></a>`;
  };
  const number = (n, name, format = inFull) => `<span><b class="n">${format.format(n)}</b> ${n === 1 ? name : `${name}s`}</span>`;
  const photos = pages.reduce((n, page) => n + page.files.filter((file) => !isSound(file.type)).length, 0);
  return `<section class="garden"><h3>Your garden of ${plural(years.size, 'year')}</h3><nav aria-label="Pages of each year">${[...years].map(flower).join('')}</nav>
    <p>${number(pages.length, 'page')}${number(pages.reduce((n, page) => n + countWords(page.text), 0), 'word', inShort)}${number(photos, 'photo')}</p></section>`;
}

export function home(params, drafts) {
  const day = isDay(params.get('day')) ? params.get('day') : today();
  const { isExact, list: others } = data.onThisDay(day);
  const go = (count) => `#/?day=${addDays(day, count)}`;
  const isToday = day === today();
  const pages = data.past();
  const unknown = data.undated().length;
  const written = pages.filter((page) => page.date === today()).toReversed();
  const begun = written[0] ?? drafts.find((draft) => draft.page.date === today())?.page; // a page for today that is not saved yet counts too
  const list = isToday ? [...written, ...others] : others;
  const title = isToday ? 'On this day' : showDay(day, { day: 'numeric', month: 'long' });
  return `<div class="page home">
    <div class="hello"><div><small>${isToday ? 'Today is' : 'Looking back at'}</small><h1>${showDay(day)}</h1></div>
      <a class="btn primary" href="#/write${begun ? `/${begun.id}` : ''}">Write today</a></div>
    ${drafts.length ? `<p class="notice">You have ${plural(drafts.length, 'page')} that ${drafts.length === 1 ? 'is' : 'are'} not saved yet. ${drafts.map((d) => `<a href="#/write/${d.page.id}">${d.page.date ? showDay(d.page.date, SHORT_DAY) : 'Go on writing'}</a>`).join(', ')}</p>` : ''}
    ${unknown ? `<p class="notice">${plural(unknown, 'old page')} ${unknown === 1 ? 'needs' : 'need'} a date. <a href="#/check">Choose ${unknown === 1 ? 'it' : 'them'}</a></p>` : ''}
    <div class="parts"><section class="past"><header><h2>${title}</h2><span>${isExact || !others.length ? '' : 'Nothing on this day in other years, so here are the days around it'}</span>
      <button class="link" data-do="more-memories" hidden>More</button>${arrow('back', go(-1), 'The day before')}${isToday ? '' : '<a class="link" href="#/">Today</a>'}${arrow('next', go(1), 'The day after')}</header>
      ${list.length ? `<div class="memories">${list.slice(0, MAX_MEMORIES).map((page) => memory(page, day)).join('')}</div>` : empty(pages.length ? 'No pages from this time of the year yet.' : 'Your diary is empty. Write the first page, or import your old diary in Settings.')}</section>
    ${pages.length ? `<section class="lately"><header><h2>Latest pages</h2><button class="link" data-do="random">Open a random page</button></header>
      <div class="rows">${pages.slice(-LATEST).toReversed().map((page) => row(page, { full: true })).join('')}</div>
      ${garden(pages)}</section>` : ''}</div>
  </div>`;
}

// ---------- the diary: years, months, pages ----------

/** One page in a list. `query` marks what was searched, and `full` shows the month and the year too. */
export function row(page, { query = '', chosen = false, full = false } = {}) {
  const picture = firstPhoto(page);
  return `<a class="row-page" href="${pageLink(page)}" ${chosen ? 'aria-current="page"' : ''}>
    <span class="date ${flowerOf(page.id)}">${page.date ? `<b>${Number(page.date.slice(8))}</b><small>${showDay(page.date, { weekday: 'short' })}</small>` : '<b>?</b>'}</span>
    <span class="about"><strong>${full && page.date ? `${showDay(page.date, SHORT_DAY)} ${signs(page)} ` : ''}${page.title ? titleOf(page) : esc(nameOf(page))}${full && page.date ? '' : ` ${signs(page)}`}</strong><small>${snippet(page.text, query)}</small></span>${picture ? photo(picture, 'tiny') : ''}</a>`;
}

const TO_NEW_YEAR = '<a class="to-new-year" href="#/new-year" title="New Year"><span>New Year</span></a>';

const decadeOf = (year) => `${year.slice(0, 3)}0s`;
const SHORT_MONTH = 3; // letters of a month that stay when the lists are narrow

/** Decades, the years in them, and their months. `openPage` is the page that is shown alone, while the lists are narrow. */
function years(chosen, openPage) {
  const count = new Map();
  for (const page of data.dated()) count.set(monthKey(page.date), (count.get(monthKey(page.date)) ?? 0) + 1);
  const months = [...count.keys()];
  const list = [...new Set(months.map((month) => month.slice(0, 4)))].toReversed();
  const unknown = data.undated().length;
  const item = (key, label, n) => `<a href="#/diary/${key}" ${key === chosen ? 'aria-current="true"' : ''}><span>${label}</span><small>${n}</small></a>`;
  const monthItem = (month) => { const name = monthName(Number(month.slice(5))); return item(month, `${name.slice(0, SHORT_MONTH)}<span class="rest">${name.slice(SHORT_MONTH)}</span>`, count.get(month)); };
  const yearItem = (year) => `<details class="year" ${chosen?.startsWith(year) ? 'open' : ''} name="year"><summary class="${flowerOf(year)}">${year}</summary>${months.filter((month) => month.startsWith(year)).map(monthItem).join('')}</details>`;
  const decadeItem = (decade) => {
    const inside = list.filter((year) => decadeOf(year) === decade);
    const total = months.filter((month) => decadeOf(month) === decade).reduce((n, month) => n + count.get(month), 0);
    return `<details class="decade" ${chosen && decadeOf(chosen) === decade ? 'open' : ''} name="decade"><summary><span>${decade}</span><small>${total}</small></summary>${inside.map(yearItem).join('')}</details>`;
  };
  return `<nav class="years" aria-label="Years and months">${openPage ? `<button class="icon" data-do="view" data-view="${VIEW.LISTS}" data-id="${openPage.id}" aria-label="Show the lists" title="Show the lists">»</button>` : ''}
    ${[...new Set(list.map(decadeOf))].map(decadeItem).join('')}
    ${unknown ? item(NO_DATE, 'No date<span class="rest"> yet</span>', unknown) : ''}${TO_NEW_YEAR}</nav>`;
}

const pagesOf = (month) => (month === NO_DATE ? data.undated() : data.inMonth(month));
const monthTitle = (month) => (month === NO_DATE ? 'No date yet' : `${monthName(Number(month.slice(5)))} ${month.slice(0, 4)}`);

/** The text of a page with its photos. Photos without a place in the text come last. */
function wordsOf(page) {
  const files = new Map(page.files.map((file) => [file.id, file]));
  const show = (id) => (files.has(id) ? photo(files.get(id)) : '');
  const placed = new Set(filesIn(page.text));
  const others = page.files.filter((file) => !placed.has(file.id));
  return `<div class="words">${toHtml(page.text, show)}${others.length ? `<div class="photos">${others.map((file) => photo(file)).join('')}</div>` : ''}</div>`;
}

/** The place of the open page: a link to the map. Its address shows when you point at it or tap it. */
function placeLink(page) {
  const address = data.book().ofPage(page);
  if (!hasPlace(page)) return `${titleOf(page)}${address ? `<span class="address">${esc(address)}</span>` : ''}`;
  return `<span class="pinned"><a class="place" href="#/map?place=${encodeURIComponent(page.title)}"><span>${esc(page.title)}</span></a>${address ? `<span class="its-address">${esc(address)}<small>Tap the place again to see it on the map</small></span>` : ''}</span>`;
}

/** What you can do with the open page. A New Year page cannot be a favorite. */
const pageButtons = (page) => `<div class="page-buttons">${isSecret(page) ? '' : `<button class="btn" data-do="favorite" data-id="${page.id}" aria-pressed="${page.favorite}">${page.favorite ? 'A favorite' : 'Add to favorites'}</button>`}<button class="btn" data-do="delete-page" data-id="${page.id}">Delete</button><a class="btn primary" href="#/write/${page.id}">Edit</a></div>`;

/** The < beside the date. `from` is the screen where you opened the page. */
const returnLink = (from) => (from ? `<a class="return" href="${esc(from.hash)}" aria-label="Back to ${from.name}" title="Back to ${from.name}"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10 2 4 8l6 6"/></svg></a>` : '');

/** An open page. `before` and `after` are the pages for its arrows, and `linkTo` makes their addresses. */
function paper(page, { view, from, before, after, linkTo = pageLink }) {
  return `<article class="paper" data-id="${page.id}"><header><div class="turn">${viewButtons(page.id, view, page.date && monthKey(page.date))}${before ? arrow('back', linkTo(before), 'The page before') : ''}${after ? arrow('next', linkTo(after), 'The next page') : ''}</div>
    <h1>${returnLink(from)}${page.date ? showDay(page.date) : esc(page.origin.name)}</h1><p class="line">${signs(page)} ${page.date ? placeLink(page) : esc(page.origin.folder)}</p>${pageButtons(page)}${page.date ? `<p class="page-events" data-events="${page.date}"></p>` : ''}</header>
    ${page.date ? '' : '<p class="notice">The day of this page is not known. <a href="#/check">Choose it</a></p>'}
    ${wordsOf(page)}
    <footer><small>${plural(countWords(page.text), 'word')}</small></footer></article>`;
}

/** Three columns on a computer. The page takes all the room beside the lists, and `view` can make the lists narrow. On a phone only the last one that was chosen is on the screen. */
export function diary(month, page, view, from = null) {
  const latest = data.past().at(-1) ?? data.dated().at(-1);
  if (!latest && !data.undated().length) return `<div class="page">${empty('Your diary is empty. Write the first page, or import your old diary in Settings.')}<p class="alone">${TO_NEW_YEAR}</p></div>`;
  const shown = month ?? (latest ? monthKey(latest.date) : NO_DATE);
  const list = pagesOf(shown);
  const level = page ? 'page' : month ? 'month' : 'years';
  const open = page ?? (month ? data.lastRead(list) : list.at(-1));
  const shownAs = open ? view : VIEW.LISTS;
  const order = open?.date ? data.dated() : data.undated();
  const at = order.findIndex((other) => other.id === open?.id);
  return `<div class="page book" data-level="${level}" data-view="${shownAs}">
    ${years(shown, shownAs === VIEW.LISTS ? null : open)}
    <section class="month"><header><a class="link up" href="#/diary">All months</a><h2>${monthTitle(shown)}</h2>${shown === NO_DATE ? '' : calendarButton(shown)}</header><div class="rows">${list.map((one) => row(one, { chosen: one.id === open?.id })).join('') || empty('No pages in this month.')}</div></section>
    <section class="reading"><a class="link up" href="#/diary/${shown}">${monthTitle(shown)}</a>${open ? paper(open, { view: shownAs, from, before: order[at - 1], after: order[at + 1] }) : empty('Choose a page to read.')}</section></div>`;
}

/** The three notes with to-dos: the day before, the day, and the day after. todo-ui.js fills them. */
const notes = (day) => `<div data-todo="${TODO.THREE}" data-day="${day}"></div>`;

/** The pages of one day, with the to-dos beside them. */
export function dayPage(day, from) {
  const order = data.dated();
  const here = order.filter((page) => page.date === day);
  const around = { from, before: order.findLast((page) => page.date < day), after: order.find((page) => page.date > day), linkTo: dayLink };
  return `<div class="page day-page"><section class="reading">${here.map((page) => paper(page, around)).join('') || `${empty('No page on this day.')}<p class="alone"><a class="btn primary" href="#/write?date=${day}">Write a page</a></p>`}</section>${notes(day)}</div>`;
}
export const monthOfPage = (page) => (page.date ? monthKey(page.date) : NO_DATE);

// ---------- New Year ----------

/** The closed envelope: asks for the secret word. */
export function closedNewYear() {
  return `<div class="page gate"><form class="letter" data-form="open-new-year"><h1>New Year</h1><p>This letter is only for you.</p>
    ${wordField('Secret word', 'word')}<button class="btn primary">Open</button><a class="link" href="#/new-year?word=new">I forgot the word</a></form></div>`;
}

/** Chooses the secret word, the first time or a new one. */
export function secretWord(isFirst) {
  return `<div class="page gate"><form class="letter" data-form="secret-word"><h1>${isFirst ? 'New Year' : 'A new secret word'}</h1>
    <p>${isFirst ? 'A place for the page you write once a year. It opens only with a secret word, also on a device where the diary is open.' : 'The new word opens your New Year pages on all your devices. The old one stops working.'}</p>
    ${wordField('Secret word', 'word', `At least ${MIN_WORD} letters, and not your passcode. A few words together are harder to guess`)}${wordField('The same word again', 'again')}
    ${field('Your diary code', 'code', { required: true, attrs: 'autocomplete="off" autocapitalize="characters" spellcheck="false" class="code"', hint: 'It shows that it is you. If you forget the word, the diary code lets you choose a new one' })}
    <button class="btn primary">Save the word</button>${isFirst ? '' : '<a class="link" href="#/new-year">Back</a>'}</form></div>`;
}

export function newYears(drafts) {
  const list = data.newYears();
  const next = newYearOf(today());
  const envelope = (page) => `<a class="envelope ${flowerOf(String(page.year))}" href="${pageLink(page)}"><b>${page.year}</b></a>`;
  return `<div class="page new-years"><div class="top"><h1>New Year</h1><a class="link" href="#/new-year?word=new">Change the word</a><button class="btn" data-do="close-new-year">Close</button></div>
    ${drafts.length ? `<p class="notice">Not saved yet: ${drafts.map(({ page }) => `<a href="#/write/${page.id}">${page.year}</a>`).join(', ')}</p>` : ''}
    <div class="envelopes">${[...list, ...drafts.map((draft) => draft.page)].some((page) => page.year === next) ? '' : `<a class="envelope next" href="#/write?new-year=${next}"><b>${next}</b><span>Write this year's page</span></a>`}${list.map(envelope).join('')}</div></div>`;
}

export function newYearPage(page) {
  const list = data.newYears();
  const at = list.findIndex((other) => other.id === page.id);
  return `<div class="page new-year-page"><a class="link back" href="#/new-year">All years</a><article class="paper" data-id="${page.id}"><header><div class="turn">${list[at + 1] ? arrow('back', pageLink(list[at + 1]), 'The year before') : ''}${list[at - 1] ? arrow('next', pageLink(list[at - 1]), 'The next year') : ''}</div>
    <h1>${page.year}</h1><p class="line">${signs(page)} ${esc(page.title)}</p>${page.date ? `<small>Written on ${showDay(page.date)}</small>` : ''}${pageButtons(page)}</header>
    ${wordsOf(page)}
    <footer><small>${plural(countWords(page.text), 'word')}</small></footer></article></div>`;
}

const yearField = (value) => field('Year', 'year', { type: 'number', value, required: true, attrs: `min="${YEAR.MIN}" max="${YEAR.MAX}" inputmode="numeric"` });

// ---------- calendar ----------

const FIRST_WORDS = 160; // letters of a page on its day, more than fit
const MAX_NAMES = 2; // places or titles on one day

/** The places of the pages of a day, each one once. An old page can have a title that is not a place. */
function namesOf(here) {
  const all = here.filter((page) => page.title).filter((page, i, titled) => titled.findIndex((other) => isSamePlace(other.title, page.title)) === i);
  const names = all.slice(0, MAX_NAMES).map((page) => (hasPlace(page) ? titleOf(page) : `<span class="title"><span>${titleOf(page)}</span></span>`)).join('');
  return names && `<span class="names">${names}${all.length > MAX_NAMES ? `<small>+${all.length - MAX_NAMES}</small>` : ''}</span>`;
}

/** What stands beside the number on a day with pages: a photo or the first words, and the places in the corner. */
function dayCard(here, picture) {
  const text = here.map((page) => preview(page.text)).find(Boolean) ?? '';
  return `${picture ? photo(picture, 'fill') : `<span class="first-words">${esc(text.slice(0, FIRST_WORDS))}</span>`}${namesOf(here)}`;
}

export function calendar(params) {
  const wanted = params.get('month') ?? '';
  const month = isDay(`${wanted}-01`) ? wanted : monthKey(today());
  const [year, number] = month.split('-').map(Number);
  const list = data.inMonth(month);
  const cells = Array.from({ length: sinceMonday(`${month}-01`) }, () => '<i></i>');
  for (let n = 1; n <= daysInMonth(year, number); n++) {
    const day = `${month}-${String(n).padStart(2, '0')}`;
    const here = list.filter((page) => page.date === day);
    const picture = here.map(firstPhoto).find(Boolean);
    const inner = `<span class="side"><b>${n}</b><span>${signsOf(here)}</span></span><span class="day-events" data-events="${day}"></span>${here.length ? dayCard(here, picture) : ''}`;
    const cls = `day ${flowerOf(day)} ${here.length ? 'busy' : ''} ${picture ? 'pictured' : ''} ${day === today() ? 'today' : ''} ${day > today() ? 'future' : ''}`;
    const label = `${showDay(day)}, ${here.length ? plural(here.length, 'page') : 'write a page'}`;
    cells.push(`<a class="${cls}" href="${here.length ? dayLink(here[0]) : `#/write?date=${day}`}" aria-label="${label}">${inner}</a>`);
  }
  const all = data.dated();
  const from = all.length ? Math.min(yearOf(all[0].date), year) : year;
  const to = Math.max(yearOf(today()), year, all.length ? yearOf(all.at(-1).date) : year);
  const option = (value, label, chosen) => `<option value="${value}" ${chosen ? 'selected' : ''}>${label}</option>`;
  return `<div class="page dates"><div class="top"><h1>${monthName(number)} ${year}</h1>${calendarSwitch(CALENDAR.DIARY, month)}
    <select data-change="month" aria-label="Month">${Array.from({ length: 12 }, (_, i) => option(String(i + 1).padStart(2, '0'), monthName(i + 1), i + 1 === number)).join('')}</select>
    <select data-change="year" aria-label="Year">${Array.from({ length: to - from + 1 }, (_, i) => option(to - i, to - i, to - i === year)).join('')}</select>
    ${arrow('back', `#/calendar?month=${addMonths(month, -1)}`, 'The month before')}${arrow('next', `#/calendar?month=${addMonths(month, 1)}`, 'The month after')}</div>
    <div class="weekdays">${weekOf(today()).map((day) => `<small>${showDay(day, { weekday: 'short' })}</small>`).join('')}</div><div class="calendar">${cells.join('')}</div></div>`;
}

// ---------- search ----------

export function results(query, only) {
  const pages = [...data.dated().toReversed(), ...data.undated()].filter((page) => only !== ONLY_FAVORITES || page.favorite);
  const q = query.trim();
  if (!q && only !== ONLY_FAVORITES) return empty('What are you looking for?');
  const { ofPage } = data.book();
  const found = q ? pages.filter((page) => find(`${nameOf(page)} ${ofPage(page)} ${page.date ? showDay(page.date) : ''}`, q) || find(bare(page.text), q)) : pages;
  if (!found.length) return empty(q ? `Nothing found for “${esc(q)}”.` : 'No favorites yet. Open a page and choose Add to favorites.');
  return `<p class="count">${plural(found.length, 'page')}${found.length > MAX_FOUND ? `, the newest ${MAX_FOUND} are shown` : ''}</p><div class="rows">${found.slice(0, MAX_FOUND).map((page) => row(page, { query: q, full: true })).join('')}</div>`;
}

export function search(params) {
  const query = params.get('q') ?? '';
  const only = params.get('only') ?? '';
  return `<div class="page search"><div class="top"><h1>Search</h1></div><form class="ask-for" data-form="search"><input type="search" name="q" value="${esc(query)}" placeholder="troi mua, or trời mưa" aria-label="Search" autocomplete="off">
    <label class="chip"><input type="checkbox" name="only" value="${ONLY_FAVORITES}" ${only === ONLY_FAVORITES ? 'checked' : ''}>Favorites only</label></form>
    <small>Without accents you find every spelling: “mua” finds mưa, mùa and mua. With accents you find only that word.</small>
    <div id="results">${results(query, only)}</div></div>`;
}

// ---------- old pages without a day ----------

export function check() {
  const list = data.undated();
  if (!list.length) return `<div class="page">${empty('Every page has a date.')}</div>`;
  return `<div class="page check-dates"><div class="top"><h1>Pages without a date</h1></div><p>The name and the folder of these old pages don't agree, or there is no date in the name. Choose the right day.</p>
    <div class="unknown">${list.map((page) => `<section class="${flowerOf(page.id)}"><h3><a href="${pageLink(page)}">${esc(page.origin.name)}</a></h3><small>${esc(page.origin.folder)}</small><p>${snippet(page.text)}</p>
      <form data-form="choose-day" data-id="${page.id}">${page.origin.choices.map((day) => `<button class="chip" name="day" value="${day}">${showDay(day, SHORT_DAY)}</button>`).join('')}
        <label class="other">Another day <input type="date" name="other" aria-label="Another day"></label><button class="chip">Use it</button></form></section>`).join('')}</div></div>`;
}

// ---------- my words ----------

export function words() {
  return `<div class="page words-list"><div class="top"><h1>My words</h1></div>
    <p>Names of people and places, and English words that dictation gets wrong. <b>Fix dictation</b> uses this list to write them the right way.</p>
    <form class="add-word" data-form="add-word">${field('Write it like this', 'word', { required: true, attrs: 'maxlength="80" placeholder="Redlands" autocomplete="off"' })}${field('Dictation writes', 'heard', { attrs: 'maxlength="160" placeholder="rét len, ret lần" autocomplete="off"' })}<button class="btn primary">Add</button></form>
    ${data.settings.words.length ? `<ul class="my-words">${data.settings.words.map(({ word, heard }) => `<li class="${flowerOf(word)}"><strong>${esc(word)}</strong><small>${heard ? `heard as ${esc(heard)}` : ''}</small><button class="icon" data-do="delete-word" data-word="${esc(word)}" aria-label="Delete ${esc(word)}">✕</button></li>`).join('')}</ul>` : empty('No words yet.')}</div>`;
}

// ---------- writing ----------

export const strip = (files) => files.map((file, i) => `<figure>${photo(file, 'tiny')}<figcaption>photo ${i + 1}</figcaption><button type="button" class="icon" data-do="remove-file" data-id="${file.id}" aria-label="Remove photo ${i + 1}">✕</button></figure>`).join('');

/** Says what a page without an address shows, when its place has an address for such pages. */
export function addressNote(title, typed) {
  const known = !typed && isPlaceName(title) && data.book().ofPlace(title);
  return known ? `Without an address, the page shows this one of ${tidy(title)}: ${known}` : '';
}

/** A field with a list that opens below it. `what` says what is in the list. */
const combo = (label, name, { value, max, what }) => `<div class="field"><label for="f-${name}">${label}</label><div class="combo"><input id="f-${name}" name="${name}" role="combobox" aria-expanded="false" aria-controls="${name}-list" aria-autocomplete="list" autocomplete="off" maxlength="${max}" value="${esc(value)}"><button type="button" data-do="toggle-list" data-for="f-${name}" tabindex="-1" aria-label="Show ${what}" title="Show ${what}"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="m3 6 5 5 5-5"/></svg></button><div id="${name}-list" role="listbox" aria-label="${what}" hidden></div></div></div>`;
/** Where you were: the place, and its address on that day. */
const whereFields = (title, address) => `<div class="where">${combo('Location', 'title', { value: title, max: title.length > MAX_PLACE ? MAX_TITLE : MAX_PLACE, what: 'your places' })}
  <button type="button" class="btn" data-do="find-me">Use my location</button><small id="where-note" role="status"></small>
  ${combo('Address', 'address', { value: address, max: MAX_ADDRESS, what: 'the addresses you used here' })}<small id="address-note" role="status">${esc(addressNote(title, address))}</small></div>`;

/** `colors` has the colors for the style buttons. */
export function write({ page, version }, colors) {
  const secret = isSecret(page);
  const form = `<form class="${secret ? 'page ' : ''}writing" data-form="write"><header><h1>${secret ? 'New Year' : version ? 'Edit' : 'Write'}</h1><p id="saved" role="status"></p><button type="button" class="btn" data-do="discard">${version ? 'Undo changes' : 'Throw away'}</button><button class="btn primary">Save</button>${styleButtons(colors)}</header>
    <div class="facts ${secret ? 'with-year' : ''}">${secret ? yearField(page.year) : ''}${field(secret ? 'Written on' : 'Day', 'date', { type: 'date', value: page.date ?? '', required: !secret })}${secret ? field('Title', 'title', { value: page.title, attrs: `maxlength="${MAX_TITLE}" autocomplete="off"` }) : whereFields(page.title, data.book().ofPage(page))}
      ${secret ? choice('Mood', 'mood', MOOD_LABEL, page.mood) : `<div class="all-signs">${choice('Weather', 'weather', WEATHER_LABEL, page.weather)}${choice('Mood', 'mood', MOOD_LABEL, page.mood)}</div>`}</div>
    <div class="text" contenteditable="true" role="textbox" aria-multiline="true" aria-label="Text" data-placeholder="${secret ? 'Năm mới…' : 'Hôm nay…'}"></div>
    <div id="strip">${strip(page.files)}</div>
    <div class="tools"><label class="btn">Add photos<input type="file" id="add-files" accept="image/*,audio/mpeg" multiple hidden></label><button type="button" class="btn" data-do="fix">Fix dictation</button><button type="button" class="btn" data-do="undo-fix" hidden>Undo the fix</button><a class="link" href="#/words">My words</a></div></form>`;
  return secret ? form : `<div class="page write-page">${form}${notes(page.date ?? today())}</div>`;
}

