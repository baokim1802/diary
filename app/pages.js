// The screens. Each function returns HTML for the part of the address after '#'.
import * as data from './data.js';
import { SHORT_DAY, addDays, addMonths, daysInMonth, isDay, monthKey, monthName, newYearOf, showDay, today, weekdayOf, yearOf } from './dates.js';
import { MIN_WORD, MOOD_LABEL, WEATHER_LABEL, YEAR, isSecret, isSound } from './rules.js';
import { bare, countWords, esc, filesIn, find, snippet, toHtml, toWriting } from './text.js';
import { arrow, choice, empty, field, flowerOf, plural, signs, wordField } from './ui.js';

const MAX_FOUND = 100;
const MAX_MEMORIES = 12;
const LATEST = 3;
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const NO_DATE = 'none'; // in place of a month, for old pages whose day is not known
export const ONLY_FAVORITES = 'favorites';

const pageLink = (page) => `#/${isSecret(page) ? 'new-year' : 'page'}/${page.id}`;
const nameOf = (page) => page.title || (page.date ? '' : page.origin.name);
const firstPhoto = (page) => page.files.find((file) => !isSound(file.type));

/** A photo that app.js opens and puts in after the page is drawn. */
const photo = (file, cls = '') => `<span class="photo ${cls}" data-file="${file.id}" ${file.width ? `style="aspect-ratio: ${file.width} / ${file.height}; --wide: ${file.width}px"` : ''}></span>`;

// ---------- home ----------

function memory(page, day) {
  const years = yearOf(day) - yearOf(page.date);
  const picture = firstPhoto(page);
  return `<a class="memory ${flowerOf(page.id)}" href="${pageLink(page)}"><small class="ago">${plural(years, 'year')} ago</small>
    <strong>${showDay(page.date)}</strong><span class="line">${signs(page)} ${esc(page.title)}</span>
    ${picture ? photo(picture, 'small') : ''}<p>${snippet(page.text)}</p></a>`;
}

export function home(params, drafts) {
  const day = isDay(params.get('day')) ? params.get('day') : today();
  const { isExact, list } = data.onThisDay(day);
  const go = (count) => `#/?day=${addDays(day, count)}`;
  const isToday = day === today();
  const pages = data.past();
  const unknown = data.undated().length;
  const written = pages.filter((page) => page.date === today());
  const title = isToday ? 'On this day' : showDay(day, { day: 'numeric', month: 'long' });
  return `<div class="page home">
    <div class="hello"><div><small>${isToday ? 'Today is' : 'Looking back at'}</small><h1>${showDay(day)}</h1></div>
      ${written.length ? `<a class="btn" href="${pageLink(written.at(-1))}">Read today's page</a>` : ''}<a class="btn primary" href="#/write">Write today</a></div>
    ${drafts.length ? `<p class="notice">You have ${plural(drafts.length, 'page')} that ${drafts.length === 1 ? 'is' : 'are'} not saved yet. ${drafts.map((d) => `<a href="#/write/${d.page.id}">${d.page.date ? showDay(d.page.date, SHORT_DAY) : 'Go on writing'}</a>`).join(', ')}</p>` : ''}
    ${unknown ? `<p class="notice">${plural(unknown, 'old page')} ${unknown === 1 ? 'needs' : 'need'} a date. <a href="#/check">Choose ${unknown === 1 ? 'it' : 'them'}</a></p>` : ''}
    <section class="past"><header><h2>${title}</h2><span>${isExact || !list.length ? '' : 'Nothing on this very day, so here are the days around it'}</span>
      ${arrow('back', go(-1), 'The day before')}${isToday ? '' : '<a class="link" href="#/">Today</a>'}${arrow('next', go(1), 'The day after')}</header>
      ${list.length ? `<div class="memories">${list.slice(0, MAX_MEMORIES).map((page) => memory(page, day)).join('')}</div>` : empty(pages.length ? 'No pages from this time of the year yet.' : 'Your diary is empty. Write the first page, or import your old diary in Settings.')}</section>
    ${pages.length ? `<section class="lately"><header><h2>Latest pages</h2><button class="link" data-do="random">Open a random page</button></header>
      <div class="rows">${pages.slice(-LATEST).toReversed().map((page) => row(page, { full: true })).join('')}</div>
      <p class="totals"><b class="n">${pages.length.toLocaleString('en-US')}</b> pages <b class="n">${new Set(pages.map((page) => yearOf(page.date))).size}</b> years <b class="n">${pages.reduce((n, page) => n + page.files.length, 0).toLocaleString('en-US')}</b> photos</p></section>` : ''}
  </div>`;
}

// ---------- the diary: years, months, pages ----------

/** One page in a list. `query` marks what was searched, and `full` shows the month and the year too. */
function row(page, { query = '', chosen = false, full = false } = {}) {
  const picture = firstPhoto(page);
  return `<a class="row-page" href="${pageLink(page)}" ${chosen ? 'aria-current="page"' : ''}>
    <span class="date ${flowerOf(page.id)}">${page.date ? `<b>${Number(page.date.slice(8))}</b><small>${showDay(page.date, { weekday: 'short' })}</small>` : '<b>?</b>'}</span>
    <span class="about"><strong>${full && page.date ? `${showDay(page.date, SHORT_DAY)} ` : ''}${esc(nameOf(page))} ${signs(page)}</strong><small>${snippet(page.text, query)}</small></span>${picture ? photo(picture, 'tiny') : ''}</a>`;
}

const TO_NEW_YEAR = '<a class="to-new-year" href="#/new-year">New Year</a>';

function years(chosen) {
  const count = new Map();
  for (const page of data.dated()) count.set(monthKey(page.date), (count.get(monthKey(page.date)) ?? 0) + 1);
  const list = [...new Set([...count.keys()].map((month) => month.slice(0, 4)))].toReversed();
  const unknown = data.undated().length;
  const item = (key, label, n) => `<a href="#/diary/${key}" ${key === chosen ? 'aria-current="true"' : ''}><span>${label}</span><small>${n}</small></a>`;
  return `<nav class="years" aria-label="Years and months">${list.map((year) => `<details ${chosen?.startsWith(year) ? 'open' : ''} name="year"><summary class="${flowerOf(year)}">${year}</summary>
    ${[...count.keys()].filter((month) => month.startsWith(year)).map((month) => item(month, monthName(Number(month.slice(5))), count.get(month))).join('')}</details>`).join('')}
    ${unknown ? item(NO_DATE, 'No date yet', unknown) : ''}${TO_NEW_YEAR}</nav>`;
}

const pagesOf = (month) => (month === NO_DATE ? data.undated() : data.inMonth(month));
const titleOf = (month) => (month === NO_DATE ? 'No date yet' : `${monthName(Number(month.slice(5)))} ${month.slice(0, 4)}`);

/** The text of a page with its photos. Photos without a place in the text come last. */
function wordsOf(page) {
  const files = new Map(page.files.map((file) => [file.id, file]));
  const show = (id) => (files.has(id) ? photo(files.get(id)) : '');
  const placed = new Set(filesIn(page.text));
  const others = page.files.filter((file) => !placed.has(file.id));
  return `<div class="words">${toHtml(page.text, show)}${others.length ? `<div class="photos">${others.map((file) => photo(file)).join('')}</div>` : ''}</div>`;
}

function paper(page) {
  const order = page.date ? data.dated() : data.undated();
  const at = order.findIndex((other) => other.id === page.id);
  return `<article class="paper"><header><div class="turn">${order[at - 1] ? arrow('back', pageLink(order[at - 1]), 'The page before') : ''}${order[at + 1] ? arrow('next', pageLink(order[at + 1]), 'The next page') : ''}</div>
    <h1>${page.date ? showDay(page.date) : esc(page.origin.name)}</h1><p class="line">${signs(page)} ${esc(page.date ? page.title : page.origin.folder)}</p></header>
    ${page.date ? '' : '<p class="notice">The day of this page is not known. <a href="#/check">Choose it</a></p>'}
    ${wordsOf(page)}
    <footer><small>${plural(countWords(page.text), 'word')}</small><button class="btn" data-do="favorite" data-id="${page.id}" aria-pressed="${page.favorite}">${page.favorite ? 'A favorite' : 'Add to favorites'}</button>
      <button class="btn" data-do="delete-page" data-id="${page.id}">Delete</button><a class="btn primary" href="#/write/${page.id}">Edit</a><button class="link move" data-do="to-new-year" data-id="${page.id}">Move to New Year</button></footer></article>`;
}

/** Three columns on a computer. On a phone only the last one that was chosen is on the screen. */
export function diary(month, page) {
  const latest = data.past().at(-1) ?? data.dated().at(-1);
  if (!latest && !data.undated().length) return `<div class="page">${empty('Your diary is empty. Write the first page, or import your old diary in Settings.')}<p class="alone">${TO_NEW_YEAR}</p></div>`;
  const shown = month ?? (latest ? monthKey(latest.date) : NO_DATE);
  const list = pagesOf(shown);
  const level = page ? 'page' : month ? 'month' : 'years';
  const open = page ?? (month ? null : list.at(-1));
  return `<div class="page book" data-level="${level}">
    ${years(shown)}
    <section class="month"><header><a class="link up" href="#/diary">All months</a><h2>${titleOf(shown)}</h2></header><div class="rows">${list.map((one) => row(one, { chosen: one.id === open?.id })).join('') || empty('No pages in this month.')}</div></section>
    <section class="reading"><a class="link up" href="#/diary/${shown}">${titleOf(shown)}</a>${open ? paper(open) : empty('Choose a page to read.')}</section></div>`;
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
    ${wordField('Secret word', 'word', `At least ${MIN_WORD} letters, and not your short code. A few words together are harder to guess`)}${wordField('The same word again', 'again')}
    ${field('Your diary code', 'code', { required: true, attrs: 'autocomplete="off" autocapitalize="characters" spellcheck="false" class="code"', hint: 'It shows that it is you. If you forget the word, the diary code lets you choose a new one' })}
    <button class="btn primary">Save the word</button>${isFirst ? '' : '<a class="link" href="#/new-year">Back</a>'}</form></div>`;
}

export function newYears(drafts) {
  const list = data.newYears();
  const next = newYearOf(today());
  const envelope = (page) => `<a class="envelope ${flowerOf(String(page.year))}" href="${pageLink(page)}"><b>${page.year}</b></a>`;
  return `<div class="page new-years"><div class="top"><h1>New Year</h1><a class="link" href="#/new-year?word=new">Change the word</a><button class="btn" data-do="close-new-year">Close</button></div>
    ${drafts.length ? `<p class="notice">Not saved yet: ${drafts.map(({ page }) => `<a href="#/write/${page.id}">${page.year}</a>`).join(', ')}</p>` : ''}
    <div class="envelopes">${[...list, ...drafts.map((draft) => draft.page)].some((page) => page.year === next) ? '' : `<a class="envelope next" href="#/write?new-year=${next}"><b>${next}</b><span>Write this year's page</span></a>`}${list.map(envelope).join('')}</div>
    ${list.length ? '' : '<p class="tip">To bring an old New Year page here, open it in the diary and choose <b>Move to New Year</b>.</p>'}</div>`;
}

export function newYearPage(page) {
  const list = data.newYears();
  const at = list.findIndex((other) => other.id === page.id);
  return `<div class="page new-year-page"><a class="link back" href="#/new-year">All years</a><article class="paper"><header><div class="turn">${list[at + 1] ? arrow('back', pageLink(list[at + 1]), 'The year before') : ''}${list[at - 1] ? arrow('next', pageLink(list[at - 1]), 'The next year') : ''}</div>
    <h1>${page.year}</h1><p class="line">${signs(page)} ${esc(page.title)}</p>${page.date ? `<small>Written on ${showDay(page.date)}</small>` : ''}</header>
    ${wordsOf(page)}
    <footer><small>${plural(countWords(page.text), 'word')}</small><button class="btn" data-do="delete-page" data-id="${page.id}">Delete</button><a class="btn primary" href="#/write/${page.id}">Edit</a><button class="link move" data-do="to-diary" data-id="${page.id}">Move to the diary</button></footer></article></div>`;
}

const yearField = (value) => field('Year', 'year', { type: 'number', value, required: true, attrs: `min="${YEAR.MIN}" max="${YEAR.MAX}" inputmode="numeric"` });

/** The question before a page moves to New Year. The year comes from its day, or from the name of an old page. */
export function moveForm(page) {
  const year = page.date ? newYearOf(page.date) : `${page.origin.folder} ${page.origin.name}`.match(/\b(19|20)\d\d\b/g)?.at(-1) ?? '';
  return `<p>The page and its photos get the lock of New Year. They are no longer in the calendar, the search or your other lists.</p>
    <form data-form="move" data-id="${page.id}">${yearField(year)}<footer><button class="btn primary">Move it</button></footer></form>`;
}

// ---------- calendar ----------

export function calendar(params) {
  const wanted = params.get('month') ?? '';
  const month = isDay(`${wanted}-01`) ? wanted : monthKey(today());
  const [year, number] = month.split('-').map(Number);
  const list = data.inMonth(month);
  const cells = Array.from({ length: weekdayOf(`${month}-01`) }, () => '<i></i>');
  for (let n = 1; n <= daysInMonth(year, number); n++) {
    const day = `${month}-${String(n).padStart(2, '0')}`;
    const here = list.filter((page) => page.date === day);
    const picture = here.map(firstPhoto).find(Boolean);
    const inner = `<b>${n}</b>${here.map(signs).join('')}${picture ? photo(picture, 'fill') : ''}${here.map((page) => `<span>${esc(page.title || bare(page.text).slice(0, 90))}</span>`).join('')}`;
    const cls = `day ${flowerOf(day)} ${here.length ? 'busy' : ''} ${picture ? 'pictured' : ''} ${day === today() ? 'today' : ''} ${day > today() ? 'future' : ''}`;
    const label = `${showDay(day)}, ${here.length ? plural(here.length, 'page') : 'write a page'}`;
    cells.push(`<a class="${cls}" href="${here.length ? pageLink(here[0]) : `#/write?date=${day}`}" aria-label="${label}">${inner}</a>`);
  }
  const all = data.dated();
  const from = all.length ? Math.min(yearOf(all[0].date), year) : year;
  const to = Math.max(yearOf(today()), year, all.length ? yearOf(all.at(-1).date) : year);
  const option = (value, label, chosen) => `<option value="${value}" ${chosen ? 'selected' : ''}>${label}</option>`;
  return `<div class="page dates"><div class="top"><h1>${monthName(number)} ${year}</h1>
    <select data-change="month" aria-label="Month">${Array.from({ length: 12 }, (_, i) => option(String(i + 1).padStart(2, '0'), monthName(i + 1), i + 1 === number)).join('')}</select>
    <select data-change="year" aria-label="Year">${Array.from({ length: to - from + 1 }, (_, i) => option(to - i, to - i, to - i === year)).join('')}</select>
    ${arrow('back', `#/calendar?month=${addMonths(month, -1)}`, 'The month before')}${arrow('next', `#/calendar?month=${addMonths(month, 1)}`, 'The month after')}</div>
    <div class="weekdays">${WEEKDAYS.map((name) => `<small>${name}</small>`).join('')}</div><div class="calendar">${cells.join('')}</div></div>`;
}

// ---------- search ----------

export function results(query, only) {
  const pages = [...data.dated().toReversed(), ...data.undated()].filter((page) => only !== ONLY_FAVORITES || page.favorite);
  const q = query.trim();
  if (!q && only !== ONLY_FAVORITES) return empty('What are you looking for?');
  const found = q ? pages.filter((page) => find(`${nameOf(page)} ${page.date ? showDay(page.date) : ''}`, q) || find(bare(page.text), q)) : pages;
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

export function write({ page, version }) {
  const secret = isSecret(page);
  return `<form class="page writing" data-form="write"><header><h1>${secret ? 'New Year' : version ? 'Edit' : 'Write'}</h1><p id="saved" role="status"></p><button type="button" class="btn" data-do="discard">${version ? 'Undo changes' : 'Throw away'}</button><button class="btn primary">Save</button></header>
    <div class="facts ${secret ? 'with-year' : ''}">${secret ? yearField(page.year) : ''}${field(secret ? 'Written on' : 'Day', 'date', { type: 'date', value: page.date ?? '', required: !secret })}${field('Title or place', 'title', { value: page.title, attrs: 'maxlength="120" autocomplete="off"' })}
      ${secret ? '' : choice('Weather', 'weather', WEATHER_LABEL, page.weather)}${choice('Mood', 'mood', MOOD_LABEL, page.mood)}</div>
    <textarea name="text" aria-label="Text" placeholder="${secret ? 'Năm mới…' : 'Hôm nay…'}">${esc(toWriting(page.text, page.files))}</textarea>
    <div id="strip">${strip(page.files)}</div>
    <div class="tools"><label class="btn">Add photos<input type="file" id="add-files" accept="image/*,audio/mpeg" multiple hidden></label><button type="button" class="btn" data-do="fix">Fix dictation</button><button type="button" class="btn" data-do="undo-fix" hidden>Undo the fix</button><a class="link" href="#/words">My words</a></div></form>`;
}

