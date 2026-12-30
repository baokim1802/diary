// Starts the app, shows the right page for the address, and does what the buttons say.
import * as data from './data.js';
import { importFolder, saveBackup } from './move.js';
import { compare, CHANGE, fixDictation } from './fix.js';
import { isDay, today } from './dates.js';
import { codeFrom, newPasscodeFields, openDevice, passcodeFrom, setupLink } from './login.js';
import { makeCode, showCode } from './lock.js';
import * as map from './map.js';
import * as pages from './pages.js';
import { hasPlace, isRough, isSamePlace, placeNear, tidy, withAddress, withHere } from './places.js';
import { FONT, LOOK, TITLE, VIEW, emptyPage, isSecret, isSound } from './rules.js';
import { HTTP, isOffline } from './supa.js';
import { esc, fromWriting, toWriting } from './text.js';
import { ask, closeSheet, diaryTitle, field, hideToast, openSheet, plural, toast } from './ui.js';
import * as where from './where.js';

const DRAFT_MS = 400; // how long after the last letter the draft is kept
const SEARCH_MS = 200;
const SYNC_AFTER_MS = 60_000; // look for changes when you come back after this time
const CLOSE_AFTER_MS = 5 * 60_000; // New Year closes by itself when nothing is touched for this time
const LOCK_AFTER_MS = 15 * 60_000; // the whole diary closes after this time and asks for the passcode
const CHECK_MS = 10_000; // how often the app looks if it is time to close
const THEME_KEY = 'diary:theme';
const THEMES = [['', 'Like my device'], ['light', 'Day'], ['dark', 'Evening']];
const LOOK_KEY = 'diary:look';
const LOOKS = [[LOOK.ROSE, 'Roses', 'rose-mini.webp'], [LOOK.CAPYBARA, 'Capy', 'capybara-face.svg'], [LOOK.RACCOON, 'Roony', 'raccoon-face.svg'], [LOOK.RED_PANDA, 'Red', 'red-panda-face.svg']];
const FONT_KEY = 'diary:font';
const FONTS = [[FONT.GARAMOND, 'Garamond'], [FONT.LORA, 'Lora'], [FONT.PLAYFAIR, 'Playfair'], [FONT.NUNITO, 'Nunito'], [FONT.QUICKSAND, 'Quicksand'], [FONT.PATRICK_HAND, 'Patrick'], [FONT.MALI, 'Mali'], [FONT.DANCING_SCRIPT, 'Dancing']];
const VIEW_KEY = 'diary:view';
// The pictures in the corner: <theme>-scene-<name>.svg
const SCENES = {
  [LOOK.ROSE]: ['prince', 'watching', 'moon', 'reading', 'glass', 'vase', 'planet', 'letter'],
  [LOOK.CAPYBARA]: ['garden', 'apple', 'stack', 'boba', 'hotpot', 'bbq', 'diary', 'strawberry', 'reading', 'moon', 'letter'],
  [LOOK.RACCOON]: ['garden', 'pear', 'nap', 'sweets', 'boba', 'hotpot', 'bbq', 'diary', 'moon', 'letter'],
  [LOOK.RED_PANDA]: ['garden', 'peach', 'nap', 'bamboo', 'boba', 'hotpot', 'bbq', 'diary', 'moon', 'letter'],
};
const NAV = [['', 'Home'], ['diary', 'Diary'], ['calendar', 'Calendar'], ['map', 'Map'], ['search', 'Search'], ['words', 'Words']];
const PLACE = { HOME: '', DIARY: 'diary', PAGE: 'page', CALENDAR: 'calendar', MAP: 'map', SEARCH: 'search', CHECK: 'check', WORDS: 'words', WRITE: 'write', NEW_YEAR: 'new-year' };

const $ = (selector) => document.querySelector(selector);
const main = () => $('#main');
const isVisible = (el) => el.offsetParent !== null; // on a phone only one column is on the screen

// ---------- addresses ----------

function address() {
  const [path, query] = location.hash.replace(/^#\/?/, '').split('?');
  const [place, id] = path.split('/');
  return { place, id, params: new URLSearchParams(query) };
}
const pathOf = (page) => `${isSecret(page) ? PLACE.NEW_YEAR : PLACE.PAGE}/${page.id}`;
const chosenView = () => (localStorage.getItem(VIEW_KEY) === VIEW.FULL ? VIEW.FULL : VIEW.LISTS);
const go = (path) => { if (location.hash === `#/${path}`) show(); else location.hash = `#/${path}`; };

// The page that is being written: { page, version, beforeFix, usual, here }. `usual` is the place that the app filled in by itself, and `here` is your position after you pressed Use my location.
let writing = null;

// The screens where you open a page, with their names for the < beside its date. It brings you back to the last one.
const OPENERS = { [PLACE.HOME]: 'Home', [PLACE.CALENDAR]: 'the calendar', [PLACE.MAP]: 'the map', [PLACE.SEARCH]: 'the search', [PLACE.CHECK]: 'the pages without a date' };
const SCROLLED = ['#main', '.memories', '.places']; // the parts of these screens that scroll
let screen = null; // what is on the screen: { place, hash }
let from = null; // the last of these screens: { name, hash, scrolled, opened }

/** Remembers how a screen looks before another one takes its place. */
function rememberScreen() {
  if (!screen || !OPENERS[screen.place]) return;
  from = { name: OPENERS[screen.place], hash: screen.hash, scrolled: SCROLLED.map((part) => $(part)?.scrollTop ?? 0), opened: [...document.querySelectorAll('.places details')].map((years) => years.open) };
}
/** Puts the years and the scrolling back as they were. */
function restoreScreen({ scrolled, opened }) {
  document.querySelectorAll('.places details').forEach((years, i) => { years.open = opened[i] ?? years.open; });
  SCROLLED.forEach((part, i) => { if ($(part)) $(part).scrollTop = scrolled[i]; });
}

async function show() {
  rememberScreen();
  const { place, id, params } = address();
  if (writing && !(place === PLACE.WRITE && id === writing.page.id)) await leaveWriting();
  const drafts = (await Promise.all((await data.draftIds()).map(data.getDraft))).filter((draft) => draft && !draft.sealed);
  const [secret, usual] = [true, false].map((wanted) => drafts.filter((draft) => isSecret(draft.page) === wanted));
  const html = {
    [PLACE.HOME]: () => pages.home(params, usual),
    [PLACE.DIARY]: () => pages.diary(id, null, chosenView()),
    [PLACE.PAGE]: () => { const page = data.pages.get(id); return page ? pages.diary(pages.monthOfPage(page), page, chosenView(), from) : pages.diary(null, null, chosenView()); },
    [PLACE.CALENDAR]: () => pages.calendar(params),
    [PLACE.MAP]: map.screen,
    [PLACE.SEARCH]: () => pages.search(params),
    [PLACE.CHECK]: pages.check,
    [PLACE.WORDS]: pages.words,
    [PLACE.NEW_YEAR]: () => newYear(id, params, secret),
  }[place];
  if (place === PLACE.WRITE) { if (!await startWriting(id, params)) return; } else main().innerHTML = (html ?? (() => pages.home(params, usual)))();
  document.body.classList.toggle('night', Boolean($('.gate, .new-years, .new-year-page')) || Boolean(writing && isSecret(writing.page)));
  main().scrollTop = 0;
  const current = [PLACE.PAGE, PLACE.NEW_YEAR].includes(place) ? PLACE.DIARY : place;
  $('#nav').innerHTML = NAV.map(([path, name]) => `<a href="#/${path}" ${path === current ? 'aria-current="page"' : ''}>${name}</a>`).join('');
  showScene();
  $('#offline').hidden = data.isOnline;
  document.querySelectorAll('.row-page[aria-current], .years [aria-current]').forEach((el) => el.scrollIntoView({ block: 'nearest' }));
  showFiles();
  offerMore();
  fitLatest();
  const read = $('.book .paper');
  if (id && read && isVisible(read)) await data.rememberRead(data.pages.get(read.dataset.id));
  if (place === PLACE.MAP) await map.start(showFiles, params.get('place'));
  if (place === PLACE.MAP && params.has('place')) {
    history.replaceState(null, '', `#/${PLACE.MAP}`); // the map remembers the place itself, also when you open another one there
    from = null;
  }
  screen = { place, hash: location.hash };
  if ([PLACE.PAGE, PLACE.WRITE].includes(place)) return;
  if (from?.hash === location.hash) restoreScreen(from);
  from = null;
}

function showTitle() {
  document.title = data.title();
  $('#name').innerHTML = diaryTitle(data.title());
}

const chosenLook = () => { const saved = localStorage.getItem(LOOK_KEY); return Object.values(LOOK).includes(saved) ? saved : LOOK.ROSE; };
const chosenFont = () => { const saved = localStorage.getItem(FONT_KEY); return Object.values(FONT).includes(saved) ? saved : FONT.GARAMOND; };

/** Puts one of the pictures of the theme in the corner. */
function showScene() {
  const look = chosenLook();
  const names = SCENES[look];
  document.documentElement.style.setProperty('--scene', `url(${look}-scene-${names[Math.floor(Math.random() * names.length)]}.svg)`);
}

// ---------- New Year ----------

function newYear(id, params, drafts) {
  if (!data.settings.newYear) return pages.secretWord(true);
  if (params.get('word') === 'new') return pages.secretWord(false);
  if (!data.isNewYearOpen()) return pages.closedNewYear();
  const page = data.newYear.get(id);
  return page ? pages.newYearPage(page) : pages.newYears(drafts);
}

async function closeNewYear() {
  if (!data.isNewYearOpen()) return;
  if (busy) return stayOpen();
  document.querySelectorAll('dialog[open]').forEach((box) => box.close());
  if (writing && isSecret(writing.page)) await leaveWriting();
  data.closeNewYear();
  dropPhotos();
  fixed = null;
  if (document.body.classList.contains('night')) await show();
}

// ---------- closing by itself ----------

let touched = Date.now();
const stayOpen = () => { touched = Date.now(); };

/** Closes the diary. The page loads again, so nothing stays open in memory, and asks for the passcode. */
async function lockDiary() {
  if (busy) return stayOpen();
  document.body.hidden = true; // at once, so nothing can be read while the draft is kept
  try {
    if (writing?.isChanged) await keepDraft();
  } catch (err) {
    document.body.hidden = false;
    throw err;
  }
  if (address().place === PLACE.SEARCH) history.replaceState(null, '', '#/'); // the address shows what you searched for
  location.reload();
}
/** Compares with the clock, because a long timer stands still while the device sleeps. */
async function closeIdle() {
  const idle = Date.now() - touched;
  try {
    if (idle > LOCK_AFTER_MS) await lockDiary();
    else if (idle > CLOSE_AFTER_MS) await closeNewYear();
  } catch (err) {
    stayOpen(); // try again later, not at every check
    throw err;
  }
}

// ---------- home ----------

/** Shows the button More when not all cards fit on the screen. */
function offerMore() {
  const box = $('.memories');
  if (box) $('[data-do=more-memories]').hidden = box.scrollHeight <= box.clientHeight + 1;
}

/** Shows as many of the latest pages as fit on the screen, and hides the others. */
function fitLatest() {
  const box = $('.lately .rows');
  if (!box) return;
  const rows = [...box.children];
  for (const el of rows) el.hidden = false;
  const { bottom } = box.getBoundingClientRect();
  const isCut = rows.map((el) => el.getBoundingClientRect().bottom > bottom + 1);
  rows.forEach((el, i) => { el.hidden = isCut[i]; });
}

/** Fits the page again after the window or the letters changed their size. */
function refit() {
  offerMore();
  fitLatest();
  if ($('textarea')) grow();
}

// ---------- photos ----------

const urls = new Map(); // id -> the address of an opened photo
const MAX_OPEN = 80; // opened photos to keep in memory
const GRIP = '<span class="grip" title="Drag to change the size"></span>';
const MIN_SHOWN = 80; // pixels: a smaller photo is hard to grab again

async function openFile(el) {
  const file = [...(writing?.page.files ?? []), ...[...data.pages.values(), ...data.newYear.values()].flatMap((page) => page.files)].find((f) => f.id === el.dataset.file);
  if (!file) return;
  try {
    if (!urls.has(file.id)) urls.set(file.id, URL.createObjectURL(await data.openFile(file)));
    el.innerHTML = isSound(file.type) ? `<audio controls src="${urls.get(file.id)}"></audio>` : `<img src="${urls.get(file.id)}" alt="">${el.matches('.photos .photo') ? GRIP : ''}`;
    el.classList.add(isSound(file.type) ? 'sound' : 'here');
  } catch {
    el.classList.add('missing');
    el.textContent = data.isOnline ? 'This photo could not be opened' : 'You need internet for this photo';
  }
}
const seen = new IntersectionObserver((entries) => entries.filter((e) => e.isIntersecting).forEach(({ target }) => { seen.unobserve(target); openFile(target); }), { rootMargin: '300px' });
function dropPhotos() { urls.forEach((url) => URL.revokeObjectURL(url)); urls.clear(); $('#photo').innerHTML = ''; }
function showFiles() {
  if (urls.size > MAX_OPEN) dropPhotos();
  document.querySelectorAll('[data-file]:empty').forEach((el) => seen.observe(el));
}

let sizing = null; // the photo that gets another size: { el, from, wide, before, shown }

function startSizing(e) {
  const el = e.target.closest('.photo');
  sizing = { el, from: e.clientX, wide: el.offsetWidth, before: el.style.getPropertyValue('--shown') };
  document.body.classList.add('sizing');
}
function changeSize(e) {
  const { el, from, wide } = sizing;
  sizing.shown = Math.round(Math.max(MIN_SHOWN, Math.min(el.parentElement.clientWidth, wide + e.clientX - from)));
  setSize(el, `${sizing.shown}px`);
}
function setSize(el, shown) {
  el.classList.toggle('sized', Boolean(shown));
  el.style.setProperty('--shown', shown);
}
/** Saves the new size with the page. The photo goes back to its old size when that fails or when `isKept` is false. */
async function stopSizing(isKept) {
  const { el, wide, shown, before } = sizing;
  sizing = null;
  document.body.classList.remove('sizing');
  if (!shown || shown === wide) return;
  if (!isKept) return setSize(el, before);
  const { id } = el.closest('.paper').dataset;
  try {
    if (await data.getDraft(id)) throw new Error('This page has text that you did not save yet. Choose Edit, then save it or undo the changes.');
    await sizesSaved?.catch(() => {}); // its own problem is shown already
    const page = data.pageOf(id);
    sizesSaved = data.savePage({ ...page, files: page.files.map((file) => (file.id === el.dataset.file ? { ...file, shown } : file)) }, page.version);
    await sizesSaved;
  } catch (err) {
    setSize(el, before);
    throw err;
  }
}
let sizesSaved = null; // the last save, so a second photo waits for it

// ---------- writing ----------

const editor = () => $('.writing');
/** Takes what is in the form into the page that is being written. */
function readForm() {
  const values = new FormData(editor());
  if (isSecret(writing.page)) writing.page.year = Number(values.get('year')) || writing.page.year;
  else Object.assign(writing.page, { weather: values.get('weather'), address: typedAddress() });
  Object.assign(writing.page, {
    date: values.get('date') || null, title: values.get('title').trim(), mood: values.get('mood'),
    text: fromWriting(values.get('text').normalize('NFC'), writing.page.files).trim(),
  });
  // The address of the place is not kept a second time, so the page follows when you correct it in the Map.
  if (hasPlace(writing.page) && writing.page.address === data.book().ofPlace(writing.page.title)) writing.page.address = '';
}
const typedAddress = () => $('#f-address').value.normalize('NFC').trim();
let placeBefore = ''; // the title before the last change
/** Puts the address of the place in the form when the title changes. An address that you typed yourself stays, except when you chose the place from the list. */
function followPlace(isChosen) {
  if (!$('#f-address')) return; // a New Year page has no address
  const { ofPlace } = data.book();
  const title = $('#f-title').value.trim();
  const known = ofPlace(title);
  if (typedAddress() === ofPlace(placeBefore) || (isChosen && known)) $('#f-address').value = known;
  placeBefore = title;
  noteAddress();
}
const noteAddress = () => { $('#address-note').textContent = pages.addressNote(writing.page, $('#f-title').value.trim(), typedAddress()); };
/** Puts a place in the form, with its address. */
function putPlace(name) {
  $('#f-title').value = name;
  followPlace(true);
}
const noteWhere = (text) => { $('#where-note').textContent = text; };
/**
 * Puts the place where you are in the form. When you did not ask for it, it only replaces the place that the app filled in.
 * At a new spot you choose the name, and the spot is kept with it when you save.
 */
async function findWhere(isAsked) {
  const { page } = writing;
  const here = await where.locate();
  if (writing?.page !== page || !editor()) return; // you went on in the meantime
  const isUsual = $('#f-title').value.trim() === writing.usual;
  if (isRough(here)) {
    if (isAsked) throw new Error('Your device knows only roughly where you are. Choose the location from the list.');
    return;
  }
  if (!isAsked && !isUsual) return;
  const near = placeNear(data.places(), here);
  const isExact = (name) => data.settings.places.some((spot) => spot.isExact && isSamePlace(spot.name, name));
  if (near) putPlace(near.name);
  // You choose the name of a new spot yourself. The last place also goes when it is known exactly, because you are not there.
  else if (isUsual && (isAsked || isExact(writing.usual))) putPlace('');
  if (!isAsked) {
    if (near) writing.usual = near.name;
    return;
  }
  const name = $('#f-title').value.trim();
  const isElsewhere = !near && isExact(name);
  writing.here = near || isElsewhere ? null : { lat: here.lat, lon: here.lon };
  changed();
  const found = near ? `You are at ${near.name}.` : isElsewhere ? `The diary knows another spot for ${name}. To give it this one, take ${name} off the map in Map first.`
    : 'This is a new spot. Choose the location or type a new one. After you save, the diary knows it when you are here again.';
  noteWhere(found);
  if (!typedAddress()) await fillAddress(here, found);
}
/** Puts the address of your position in the form, for you to check. `note` is the text that stands there already. */
async function fillAddress(here, note) {
  const { page } = writing;
  let address = '';
  try { address = await where.addressAt(here); } catch (err) { console.error(err); }
  if (writing?.page !== page || !editor() || typedAddress()) return; // you went on, or typed it yourself
  if (!address) return noteWhere(`${note} The address could not be found, so type it yourself.`);
  $('#f-address').value = address;
  noteAddress();
  noteWhere(`${note} The address is from © OpenStreetMap: check it, and correct it if it is wrong.`);
  changed();
}
/** Keeps with the place what is new: the first address that you write for it, and where it is. */
async function keepPlace({ page, here }) {
  if (isSecret(page)) return;
  const isNew = page.address && hasPlace(page) && !data.book().ofPlace(page.title);
  const addresses = isNew ? withAddress(data.addresses(), page.title, page.address) : data.addresses();
  const places = here && hasPlace(page) ? withHere(data.settings.places, tidy(page.title), here) : data.settings.places;
  if (addresses !== data.settings.addresses || places !== data.settings.places) await data.saveSettings({ addresses, places });
  if (isNew) page.address = '';
}
/** True when you wrote nothing yourself. */
const isEmpty = ({ page, usual }) => !page.text && (!page.title || page.title === usual) && !page.address && !page.files.length;

async function startWriting(id, params) {
  const year = Number(params.get('new-year')) || null;
  if ((year && !data.isNewYearOpen()) || (id && (data.isClosed(id) || (await data.getDraft(id))?.sealed))) {
    main().innerHTML = newYear(null, params, []);
    return true;
  }
  if (!id) { // a new page gets its id now, so a draft can be found again
    const asked = params.get('date');
    const day = isDay(asked) ? asked : today();
    const usual = year ? '' : data.lastPlace(day);
    const page = { id: crypto.randomUUID(), ...emptyPage(day), title: usual, year };
    writing = { page, version: 0, usual };
    history.replaceState(null, '', `#/${PLACE.WRITE}/${page.id}`);
  } else if (writing?.page.id !== id) {
    const saved = data.pageOf(id);
    const draft = await data.getDraft(id);
    if (!draft && !saved) { go(PLACE.HOME); return false; }
    writing = draft ?? { page: structuredClone(saved), version: saved.version };
    if (draft) toast('This is the text you did not save yet.');
  }
  main().innerHTML = pages.write(writing);
  placeBefore = writing.page.title;
  grow();
  if (!id) {
    $('textarea').focus();
    // A page for another day was not written here. When finding you fails, the last place stays.
    if (!year && writing.page.date === today() && await where.mayLocate()) findWhere(false).catch((err) => console.error(err));
  }
  return true;
}

/** The text box is as high as its text, so the whole page scrolls and not a small box in it. */
function grow() {
  const box = $('textarea');
  const at = main().scrollTop;
  box.style.height = 'auto';
  box.style.height = `${box.scrollHeight}px`;
  main().scrollTop = at;
}

let draftTimer;
async function keepDraft() {
  clearTimeout(draftTimer);
  if (!writing || !editor()) return;
  readForm();
  if (isEmpty(writing) && !writing.version) return;
  await data.keepDraft(writing);
  if ($('#saved')) $('#saved').textContent = 'Kept on this device';
}
function changed() {
  if (!writing) return;
  writing.isChanged = true;
  $('#saved').textContent = '';
  clearTimeout(draftTimer);
  draftTimer = setTimeout(() => keepDraft().catch(problem), DRAFT_MS);
}
async function leaveWriting() {
  if (writing.isChanged) await keepDraft();
  writing = null;
}

const newFiles = (page) => { const old = new Set(data.pageOf(page.id)?.files.map((f) => f.id)); return page.files.filter((f) => !old.has(f.id)); };

/** Saves what you wrote as a page of its own, with its own photos. */
async function saveCopy(page) {
  const copy = { ...await data.copyFiles(page, newFiles(page)), id: crypto.randomUUID(), origin: null };
  await data.sendFiles(copy.files);
  return data.savePage(copy, 0);
}

async function save() {
  await keepDraft(); // it stays on this device if anything below goes wrong
  const { page, version } = writing;
  if (isEmpty(writing)) throw new Error('Write something first.');
  const gone = (data.pageOf(page.id)?.files ?? []).filter((old) => !page.files.some((f) => f.id === old.id));
  await data.sendFiles(newFiles(page));
  await keepPlace(writing);
  let saved;
  try {
    saved = await data.savePage(page, version);
  } catch (err) {
    if (!(err instanceof data.ChangedElsewhere)) throw err;
    if (!await ask('This page was changed on another device. Save your text as a second page, so both are kept?', 'Save both', 'Not now')) return;
    saved = await saveCopy(page);
  }
  if (saved.id === page.id) await data.removeFiles(gone);
  await data.dropDraft(page.id);
  writing = null;
  toast('Saved.');
  go(pathOf(saved));
}

async function fix() {
  const box = $('textarea');
  if (!data.settings.helperKey) return helperSheet();
  const part = box.selectionStart < box.selectionEnd ? [box.selectionStart, box.selectionEnd] : [0, box.value.length];
  const before = box.value.slice(...part);
  if (!before.trim()) throw new Error('There is no text to fix yet.');
  const whole = box.value;
  const { id } = writing.page;
  const button = $('[data-do=fix]');
  button.disabled = true;
  button.textContent = 'Fixing…';
  let after;
  try { after = await fixDictation(before, data.settings.words, data.settings.helperKey); } finally { button.disabled = false; button.textContent = 'Fix dictation'; }
  if (writing?.page.id !== id) return; // you went on, or New Year closed in the meantime
  if (before === after) return toast('Nothing to fix.');
  const TAG = { [CHANGE.SAME]: 'span', [CHANGE.GONE]: 'del', [CHANGE.NEW]: 'ins' };
  openSheet('Fix dictation', `<div class="compared">${compare(before, after).map(({ kind, text }) => `<${TAG[kind]}>${esc(text)}</${TAG[kind]}>`).join('')}</div>
    <footer><button class="btn" data-do="close">Keep mine</button><button class="btn primary" data-do="use-fix">Use this</button></footer>`);
  fixed = { id, whole, text: whole.slice(0, part[0]) + after + whole.slice(part[1]) };
}
let fixed = null; // the corrected text while you look at it

function setText(text) { $('textarea').value = text; grow(); changed(); }

// ---------- settings ----------

const settingsPart = (name, inner) => `<section><h3>${name}</h3><div class="row">${inner}</div></section>`;
const settingsSheet = () => openSheet('Settings', `<div class="settings">
  <form data-form="title">${field('Title', 'diary-title', { value: data.title(), attrs: `maxlength="${TITLE.MAX_LETTERS}" placeholder="${TITLE.DEFAULT}" autocomplete="off"` })}<button class="btn">Save</button></form>
  <section><h3>Theme</h3><div class="row looks">${LOOKS.map(([id, name, picture]) => `<label class="chip"><input type="radio" name="look" value="${id}" ${id === chosenLook() ? 'checked' : ''}><img src="${picture}" alt="">${name}</label>`).join('')}</div></section>
  ${settingsPart('Colors', THEMES.map(([id, name]) => `<label class="chip"><input type="radio" name="theme" value="${id}" ${id === (localStorage.getItem(THEME_KEY) ?? '') ? 'checked' : ''}>${name}</label>`).join(''))}
  <section><h3>Font</h3><div class="row fonts">${FONTS.map(([id, name]) => `<label class="chip ${id}"><input type="radio" name="font" value="${id}" ${id === chosenFont() ? 'checked' : ''}>${name}</label>`).join('')}</div></section>
  ${settingsPart('Import and backup', '<button class="btn" data-do="import">Import a folder</button><button class="btn" data-do="backup">Save a backup</button>')}
  ${settingsPart('Dictation helper', `<button class="btn" data-do="helper">${data.settings.helperKey ? 'Change the key' : 'Set it up'}</button>`)}
  ${settingsPart('Devices', '<button class="btn" data-do="copy-link">Add a device</button><button class="btn" data-do="new-code">New diary code</button>')}
  ${settingsPart(`This device: ${esc(data.db.user.email)}`, '<button class="btn" data-do="new-passcode">New passcode</button><button class="btn" data-do="sign-out">Sign out</button>')}</div>`);

const importSheet = () => openSheet('Import', `<p>Choose the folder with your exported OneNote pages, or an unpacked backup. You see what will be added first.</p>
  <footer><label class="btn primary">Choose a folder<input type="file" id="import-folder" webkitdirectory hidden></label></footer>`);

const passcodeSheet = () => openSheet('A new passcode', `<form data-form="new-passcode">${newPasscodeFields()}<footer><button class="btn primary">Save</button></footer></form>`);

const helperSheet = () => openSheet('Dictation helper', `<p>When you press <b>Fix dictation</b>, the text you are writing, or the part you selected, and your list of words are sent to Anthropic, which corrects them. This is the only time text leaves your device unlocked. Nothing is sent by itself.</p>
  <p>You need an API key from <a href="https://platform.claude.com" target="_blank" rel="noopener noreferrer">platform.claude.com</a>. Set a monthly spending limit there. The key is locked like your pages.</p>
  <form data-form="helper">${field('API key', 'key', { type: 'password', required: true, attrs: 'autocomplete="off" placeholder="sk-ant-…"' })}<footer>${data.settings.helperKey ? '<button type="button" class="btn" data-do="remove-key">Remove the key</button>' : ''}<button class="btn primary">Save</button></footer></form>`);

let nextCode = null;
function newCodeSheet() {
  nextCode = makeCode();
  openSheet('A new diary code', `<p>This is your new code. Save it in two places first. The old code will not open new devices any more. Devices that are open now stay open.</p><p class="big-code">${showCode(nextCode)}</p>
    <form data-form="new-code">${field('The code you have now', 'old', { required: true, attrs: 'autocomplete="off" class="code"' })}${field('The new code, from where you saved it', 'code', { required: true, attrs: 'autocomplete="off" class="code"' })}<footer><button class="btn primary">Use the new code</button></footer></form>`);
}

const progress = (text) => { $('#sheet .progress').textContent = text; };
const progressSheet = (title) => openSheet(title, '<p class="progress" role="status">Reading…</p><p>Keep this page open until it is done.</p>');

async function runImport(files) {
  progressSheet('Import');
  busy = true;
  try {
    const done = await importFolder(files, progress, (question) => ask(question, 'Import'));
    if (!done) return closeSheet();
    const { added, unknown, left } = done;
    openSheet('Import', `<p>${plural(added, 'page')} added.</p>${unknown ? `<p>${plural(unknown, 'page')} without a clear date. <a href="#/check" data-do="close">Choose the dates</a></p>` : ''}
      ${left.length ? `<h3>Not imported</h3><ul>${left.map((line) => `<li>${esc(line)}</li>`).join('')}</ul><p>You can import the same folder again. Only what is missing is added.</p>` : ''}<footer><button class="btn primary" data-do="close">Done</button></footer>`);
  } catch (err) {
    closeSheet();
    throw err;
  } finally {
    busy = false;
    show();
  }
}

/** Writes one name in the place of others, on all of their pages. */
async function renamePlaces(names, to) {
  const drafts = new Set(await data.draftIds());
  const all = map.pagesToRename(names, to);
  const list = all.filter((page) => !drafts.has(page.id));
  const waiting = all.length - list.length;
  const later = waiting ? ` ${plural(waiting, 'page')} with text that is not saved yet will stay as ${waiting === 1 ? 'it is' : 'they are'}.` : '';
  if (!list.length) throw new Error(waiting ? 'These pages have text that you did not save yet. Save it first.' : 'These pages have this name already.');
  if (!await ask(`Change ${names.map((name) => `“${name}”`).join(', ')} to “${to}” on ${plural(list.length, 'page')}?${later} This cannot be undone.`, 'Change')) return;
  progressSheet('Change the name');
  busy = true;
  let result;
  try {
    await map.keepSpot(names, to); // first, so no page is without its address when the change stops halfway
    result = await data.changePages(list, { title: to }, (done) => progress(`${done} of ${plural(list.length, 'page')}`));
  } finally {
    busy = false;
    closeSheet();
    await show();
  }
  const left = list.length - result.done;
  const why = result.problem ? (isOffline(result.problem) ? 'You are offline.' : result.problem.message) : 'They were changed on another device a moment ago.';
  if (left) throw new Error(`${plural(result.done, 'page')} changed, ${left} not. ${why} You can do it again for the rest.`);
  toast(`${plural(result.done, 'page')} changed to “${to}”.`);
}
let busy = false; // an import, a backup or a change of names is running

// ---------- what buttons do ----------

const actions = {
  ...map.actions,
  close: closeSheet,
  settings: settingsSheet,
  import: importSheet,
  helper: helperSheet,
  'new-passcode': passcodeSheet,
  'new-code': newCodeSheet,
  view({ view, id }) {
    localStorage.setItem(VIEW_KEY, view);
    go(pathOf(data.pageOf(id)));
  },
  /** Brings up the next cards. After the last ones it starts again. */
  'more-memories'() {
    const box = $('.memories');
    const { top, bottom } = box.getBoundingClientRect();
    const cards = [...box.children];
    const next = cards.find((card) => card.getBoundingClientRect().top >= bottom - 1) ?? cards[0];
    box.scrollTop += next.getBoundingClientRect().top - top - parseFloat(getComputedStyle(box).paddingTop);
  },
  random() {
    const list = data.past();
    go(`${PLACE.PAGE}/${list[Math.floor(Math.random() * list.length)].id}`);
  },
  async favorite({ id }) {
    const page = data.pages.get(id);
    await data.savePage({ ...page, favorite: !page.favorite }, page.version);
    const scrolled = [main().scrollTop, $('.reading').scrollTop];
    await show();
    [main().scrollTop, $('.reading').scrollTop] = scrolled;
  },
  async 'delete-page'({ id }) {
    const page = data.pageOf(id);
    if (!await ask('Delete this page and its photos? This cannot be undone.', 'Delete', 'Keep it')) return;
    const next = isSecret(page) ? PLACE.NEW_YEAR : `${PLACE.DIARY}/${pages.monthOfPage(page)}`;
    const isClean = await data.deletePage(page);
    await data.dropDraft(id);
    toast(isClean ? 'Deleted.' : 'The page is deleted, but its photos could not be removed from the storage.', !isClean);
    go(next);
  },
  'close-new-year': closeNewYear,
  async discard() {
    const { page, version } = writing;
    readForm();
    if ((writing.isChanged || !isEmpty(writing)) && !await ask(version ? 'Undo everything you changed since the last save?' : 'Throw this page away?', version ? 'Undo changes' : 'Throw away', 'Keep it')) return;
    clearTimeout(draftTimer);
    await data.dropCopies(newFiles(page));
    await data.dropDraft(page.id);
    writing = null;
    go(version ? pathOf(data.pageOf(page.id) ?? page) : isSecret(page) ? PLACE.NEW_YEAR : PLACE.HOME);
  },
  async 'remove-file'({ id }) {
    readForm();
    const { page } = writing;
    page.files = page.files.filter((file) => file.id !== id); // toWriting leaves out its place in the text
    $('textarea').value = toWriting(page.text, page.files);
    $('#strip').innerHTML = pages.strip(page.files);
    grow();
    showFiles();
    changed();
  },
  'toggle-places'() { if (where.isOpen()) where.closeList(); else where.openList(); },
  'use-place'({ name }) {
    where.closeList();
    putPlace(name);
    changed();
  },
  async 'find-me'() {
    const button = $('[data-do=find-me]');
    button.disabled = true;
    noteWhere('Finding you…');
    try { await findWhere(true); } catch (err) { if (editor()) noteWhere(''); throw err; } finally { button.disabled = false; }
  },
  fix,
  'use-fix'() {
    closeSheet();
    if (writing?.page.id !== fixed.id) return;
    writing.beforeFix = fixed.whole;
    setText(fixed.text);
    $('[data-do=undo-fix]').hidden = false;
  },
  'undo-fix'() {
    setText(writing.beforeFix);
    $('[data-do=undo-fix]').hidden = true;
  },
  async 'delete-word'({ word }) {
    await data.saveSettings({ words: data.settings.words.filter((w) => w.word !== word) });
    show();
  },
  async 'remove-key'() {
    await data.saveSettings({ helperKey: '' });
    settingsSheet();
  },
  async 'copy-link'() {
    await navigator.clipboard.writeText(setupLink());
    toast('The link is copied. Open or paste it on the new device, then sign in and type your diary code.');
  },
  async backup() {
    const isLeftOut = data.hasNewYearPages() && !data.isNewYearOpen();
    if (!await ask(`A backup is not locked: everyone who has the file can read it.${isLeftOut ? ' New Year is closed, so its pages will not be in it. To add them, open New Year first.' : ''}`, isLeftOut ? 'Save without them' : 'Save a backup')) return;
    progressSheet('Backup');
    busy = true;
    try { await saveBackup(progress); toast('The backup is saved in your downloads.'); } finally { busy = false; closeSheet(); }
  },
  async 'sign-out'() {
    const drafts = (await data.draftIds()).length;
    if (!await ask(`${drafts ? `${plural(drafts, 'page')} on this device ${drafts === 1 ? 'is' : 'are'} not saved yet and will be lost. ` : ''}Remove the diary from this device? You need your diary code to open it here again.`, 'Sign out')) return;
    writing = null;
    await data.forgetDevice();
    location.assign(location.pathname);
  },
};

const forms = {
  ...map.forms,
  write: save,
  async 'rename-places'(values) {
    const to = tidy(values.get('to'));
    if (!to) throw new Error('Write the new name first.');
    await renamePlaces(values.getAll('place'), to);
  },
  async search() { searchNow(); },
  async 'add-word'(values, form) {
    const word = values.get('word').trim().normalize('NFC');
    const heard = values.get('heard').trim().normalize('NFC');
    if (!word) throw new Error('Type the word first.');
    const others = data.settings.words.filter((w) => w.word.toLowerCase() !== word.toLowerCase());
    await data.saveSettings({ words: [...others, { word, heard }].sort((a, b) => a.word.localeCompare(b.word, 'vi')) });
    form.reset();
    await show();
    $('#f-word').focus();
  },
  async 'choose-day'(values, form, button) {
    const day = button?.name === 'day' ? button.value : values.get('other');
    if (!isDay(day)) throw new Error('Choose a day first.');
    const page = data.pages.get(form.dataset.id);
    await data.savePage({ ...page, date: day, title: page.title === page.origin.name ? '' : page.title }, page.version);
    const at = main().scrollTop;
    await show();
    main().scrollTop = at;
  },
  async 'open-new-year'(values) {
    await data.openNewYear(values.get('word'));
    hideToast();
    await show();
  },
  async 'secret-word'(values) {
    const word = values.get('word');
    if (word !== values.get('again')) throw new Error('The two words are not the same.');
    await data.chooseWord(codeFrom(values.get('code')), word);
    toast('Your secret word is saved.');
    go(PLACE.NEW_YEAR);
  },
  async title(values) {
    data.saveTitle(values.get('diary-title').trim().normalize('NFC'));
    showTitle();
    toast('The title is saved.');
  },
  async 'new-passcode'(values) {
    await data.openDiary(codeFrom(values.get('code')), passcodeFrom(values));
    closeSheet();
    toast('Your new passcode works from now on.');
  },
  async helper(values) {
    await data.saveSettings({ helperKey: values.get('key').trim() });
    closeSheet();
    toast('The dictation helper is ready.');
  },
  async 'new-code'(values) {
    if (codeFrom(values.get('code')) !== nextCode) throw new Error('This is not the new code. Check what you saved.');
    await data.replaceCode(codeFrom(values.get('old')), nextCode);
    closeSheet();
    toast('Your new code works from now on.');
  },
};

let searchTimer;
function searchNow() {
  clearTimeout(searchTimer);
  const values = new FormData($('.ask-for'));
  const params = new URLSearchParams([...values].filter(([, value]) => value));
  history.replaceState(null, '', `#/${PLACE.SEARCH}?${params}`);
  screen.hash = location.hash;
  $('#results').innerHTML = pages.results(values.get('q'), values.get('only') ?? '');
  showFiles();
}

function problem(err) {
  console.error(err);
  if (err.status === HTTP.UNAUTHORIZED && !data.db.user) return location.reload(); // back to the sign-in page. What you were writing is kept as a draft
  toast(err instanceof TypeError && !navigator.onLine ? 'You are offline. What you write is kept on this device.' : err.message, true);
}

async function addFiles(files) {
  $('#saved').textContent = 'Adding photos…';
  const box = $('textarea');
  for (const file of files) {
    const added = await data.addFile(file, isSecret(writing.page));
    writing.page.files.push(added);
    const mark = `[photo ${writing.page.files.length}]`;
    const at = box.selectionEnd;
    box.setRangeText(`${at && box.value[at - 1] !== '\n' ? '\n' : ''}${mark}\n`, at, at, 'end');
  }
  $('#strip').innerHTML = pages.strip(writing.page.files);
  grow();
  showFiles();
  changed();
}

function listen() {
  document.addEventListener('click', (e) => {
    const button = e.target.closest('[data-do]');
    const year = e.target.closest('.year:not([open]) > summary');
    if (year && isVisible($('.reading'))) { e.preventDefault(); return go(pathOf(data.lastRead(data.inYear(year.textContent)))); }
    if (button) return Promise.resolve(actions[button.dataset.do](button.dataset)).catch(problem);
    if (e.target.matches('.combo input') && !where.isOpen()) return where.openList();
    const pinned = e.target.closest('.pinned');
    if (pinned && matchMedia('(hover: none)').matches && pinned.querySelector('.its-address') && !pinned.matches('.open')) { e.preventDefault(); return pinned.classList.add('open'); } // the first tap shows the address
    if (!pinned) $('.pinned.open')?.classList.remove('open');
    const picture = e.target.closest('.paper .photo.here img');
    if (picture) { $('#photo').innerHTML = `<img src="${picture.src}" alt="">`; $('#photo').showModal(); }
  });
  $('#photo').addEventListener('click', () => $('#photo').close());
  document.addEventListener('pointerdown', (e) => { if (e.target.matches('.grip') && !sizing) { e.preventDefault(); startSizing(e); } });
  document.addEventListener('pointermove', (e) => { if (sizing) changeSize(e); });
  document.addEventListener('pointerup', () => { if (sizing) stopSizing(true).catch(problem); });
  document.addEventListener('pointerdown', (e) => { if (!e.target.closest('.combo')) where.closeList(); });
  document.addEventListener('focusin', (e) => { if (!e.target.closest('.combo')) where.closeList(); });
  document.addEventListener('keydown', (e) => { if (e.target.matches('.combo input')) where.press(e); });
  document.addEventListener('pointercancel', () => { if (sizing) stopSizing(false).catch(problem); });
  document.addEventListener('submit', async (e) => {
    const name = e.target.dataset.form;
    if (!name) return;
    e.preventDefault();
    const button = e.submitter;
    if (button) button.disabled = true;
    try { await forms[name](new FormData(e.target), e.target, button); } catch (err) { problem(err); }
    if (button) button.disabled = false;
  });
  document.addEventListener('input', (e) => {
    if (e.target.closest('.ask-for')) { clearTimeout(searchTimer); searchTimer = setTimeout(searchNow, SEARCH_MS); }
    if (e.target.id === 'f-city') map.showCities(e.target.value);
    if (!e.target.closest('.writing') || e.target.type === 'file') return;
    if (e.target.id === 'f-title') { followPlace(false); if (!isSecret(writing.page)) where.openList(e.target.value); }
    if (e.target.id === 'f-address') noteAddress();
    if (e.target.matches('textarea')) grow();
    if (e.target.type === 'checkbox') document.getElementsByName(e.target.name).forEach((other) => { if (other !== e.target) other.checked = false; });
    changed();
  });
  document.addEventListener('change', (e) => {
    const { target } = e;
    if (target.id === 'add-files') addFiles([...target.files]).catch(problem).finally(() => { target.value = ''; });
    if (target.id === 'import-folder') runImport([...target.files]).catch(problem);
    if (target.name === 'theme') { localStorage.setItem(THEME_KEY, target.value); window.applyLook(); }
    if (target.name === 'look') { localStorage.setItem(LOOK_KEY, target.value); window.applyLook(); showScene(); }
    if (target.name === 'font') { localStorage.setItem(FONT_KEY, target.value); window.applyLook(); refit(); }
    if (target.dataset.change) go(`${PLACE.CALENDAR}?month=${$('[data-change=year]').value}-${$('[data-change=month]').value}`);
  });
  const checkIdle = () => closeIdle().catch(problem);
  for (const name of ['pointerdown', 'keydown', 'input', 'wheel']) document.addEventListener(name, () => { checkIdle(); stayOpen(); }, { passive: true });
  setInterval(checkIdle, CHECK_MS);
  window.addEventListener('pageshow', (e) => { if (e.persisted) lockDiary().catch(problem); }); // you left the page and came back with the Back button
  window.addEventListener('hashchange', () => show().catch(problem));
  window.addEventListener('beforeunload', (e) => { if (busy) e.preventDefault(); });
  window.addEventListener('resize', refit);
  document.fonts.addEventListener('loadingdone', refit); // the letters of another font have another size
  let last = Date.now();
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { if (writing?.isChanged) keepDraft().catch(problem); last = Date.now(); return; }
    checkIdle();
    if (Date.now() - last > SYNC_AFTER_MS && !busy) refresh().catch(problem);
  });
  window.addEventListener('online', () => refresh().catch(problem));
}

/** Gets what is new. The page is drawn again, but never while you are writing. */
async function refresh() {
  const isNew = await data.sync();
  $('#offline').hidden = data.isOnline;
  if (isNew && !writing && !$('#sheet').open) await show();
}

async function start() {
  showTitle();
  await openDevice();
  showTitle(); // again, because the title of another account is removed by now
  await data.loadCopies();
  stayOpen();
  listen();
  $('#header').hidden = false;
  navigator.storage?.persist?.(); // asks the browser not to clean up drafts
  if (!data.pages.size) await data.sync();
  if (!location.hash.startsWith('#/')) history.replaceState(null, '', '#/');
  await show();
  await refresh().catch(problem);
}

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch((err) => console.error(err));
start().catch((err) => { main().innerHTML = `<p class="empty">The diary could not be opened.<br><small>${esc(err.message)}</small></p>`; console.error(err); });
