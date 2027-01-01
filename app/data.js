// Your diary: opens it, keeps it in step with the database, and saves changes.
// The database and this device only ever store the locked form. The open pages are in memory, in `pages`.
import { BUCKET, TABLE, TITLE, emptyPage, isSecret } from './rules.js';
import { addDays, monthKey, today, yearDay, yearOf } from './dates.js';
import { prepare } from './files.js';
import * as lockbox from './lock.js';
import { OPENS } from './lock.js';
import { addressBook, addressesOn, hasPlace, isSamePlace, placesOf } from './places.js';
import { kept } from './boxes.js';
import * as store from './store.js';
import { HTTP, createClient, isOffline } from './supa.js';
import { fileMark } from './text.js';

const { BOX } = store;
const FETCH_AT_ONCE = 60; // changed pages in one request, so the address does not get too long
const REQUESTS_AT_ONCE = 4; // a new device gets all pages, and one request after the other takes long
const SETTINGS_ID = 'settings'; // what the settings are locked under, in place of an id
const RECENT_ID = 'recent'; // the same for the pages you read last
const SESSION_KEY = 'diary:session';
const CONNECTION_KEY = 'diary:connection';
const TITLE_KEY = 'diary:title';
const AROUND_DAYS = 3;
const SAVE_AT_ONCE = 4; // pages that are changed at the same time

export const connection = kept(CONNECTION_KEY);
const keptTitle = kept(TITLE_KEY); // only on this device, and not locked, because the passcode page shows it too
export const title = () => keptTitle.load() ?? TITLE.DEFAULT;
/** Saves the title. An empty one brings back the first title. */
export const saveTitle = keptTitle.save;

export let db;
let key;
export const pages = new Map(); // id -> { id, version, ...page }. New Year pages are never in here
const sealed = new Map(); // id -> { id, version, sealed, originId }: New Year pages as they are while closed
let secretKey = null; // the key of the New Year pages, only while they are open
export const newYear = new Map(); // id -> { id, version, ...page }, empty while they are closed
// words: [{ word, heard }], places: [{ name, lat, lon, isExact }], addresses: [{ name, address }] for older pages without their own, visited: [{ name, address, lat, lon }], the spots where you pressed Use my location, newYear: its key, locked with the secret word
export let settings = { words: [], places: [], addresses: [], visited: [], helperKey: '', newYear: null };
let settingsVersion = 0; // 0 while nothing is saved yet
let recent = []; // the id of the page you read last in each month, the newest first. Only on this device
export let isOnline = true;

export function connect(to) {
  db = createClient({ ...to, storage: kept(SESSION_KEY) });
}

// ---------- opening ----------

const mine = () => `user_id=eq.${db.user.id}`;

const savedKey = () => store.get(BOX.KEYS, db.user.id);
/** True when a passcode opens the diary here. A key from before there were passcodes does not count. */
export const hasPasscode = async () => Boolean((await savedKey())?.lockedKey);
export async function openWithPasscode(passcode) {
  const saved = await savedKey();
  try { key = await lockbox.openWithWord(saved, passcode, OPENS.DEVICE); } catch { throw new Error('This is not the passcode of this device.'); }
}
async function keepKey(locked, passcode) {
  await store.put(BOX.KEYS, db.user.id, locked);
  await openWithPasscode(passcode);
}

const loadVault = async () => (await db.select(TABLE.VAULT, `${mine()}&order=user_id`))[0] ?? null;
/** Removes everything this device keeps of a diary. */
async function clearDevice() {
  await store.clear();
  keptTitle.save(null);
}
/** True when this account has a diary already, so the device needs its code. */
export async function hasDiary() {
  if (await loadVault()) return true;
  // Pages without their key: something is wrong in the database. A new key would not open them.
  if ((await db.select(TABLE.PAGES, 'select=id&order=id')).length) throw new Error('This account has pages, but the locked key that opens them is missing in the database. Restore the row in diary_vault, or use a device that is still open.');
  return false;
}
export async function createDiary(code, passcode) {
  const vault = await lockbox.createVault(code);
  await db.insert(TABLE.VAULT, vault);
  await clearDevice(); // the new key opens nothing that was here before
  await keepKey(await lockbox.lockForDevice(vault, code, passcode), passcode);
}
/** Opens the diary with the diary code, and chooses the passcode of this device. Drafts that are here stay. */
export async function openDiary(code, passcode) {
  const vault = await loadVault();
  let locked;
  try { locked = await lockbox.lockForDevice(vault, code, passcode); } catch { throw new Error('This code does not open the diary. Check each letter and try again.'); }
  // One account per device: what another account left is removed first.
  if (!(await store.ids(BOX.KEYS)).includes(db.user.id)) await clearDevice();
  await keepKey(locked, passcode);
}
/** Locks the diary key with a new code. The old code stops working for new devices. */
export async function replaceCode(oldCode, newCode) {
  const vault = await loadVault();
  let changed;
  try { changed = await lockbox.changeCode(vault, oldCode, newCode); } catch { throw new Error('The code you have now is not right.'); }
  const saved = await db.update(TABLE.VAULT, `${mine()}&locked_key=eq.${encodeURIComponent(vault.locked_key)}`, changed);
  if (!saved) throw new Error('The code was changed on another device a moment ago.');
}

/** Removes the diary from this device. It stays in the database. */
export async function forgetDevice() {
  await clearDevice();
  await db.signOut();
}

/** Opens a row. A New Year page is still closed after this: { sealed, originId }. */
async function openRow({ id, version, body }) {
  const page = await lockbox.unlock(key, id, body);
  return page.sealed ? { ...page, id, version } : { ...emptyPage(null), ...page, id, version };
}
const openSealed = async (page) => ({ ...emptyPage(null), ...await lockbox.unlock(secretKey, page.id, page.sealed), id: page.id, version: page.version });
/** Locks a page. A New Year page is locked with its own key first. */
async function lockPage(page) {
  if (!isSecret(page)) return lockbox.lock(key, page.id, contentOf(page));
  if (!secretKey) throw new Error('Open New Year first.');
  return lockbox.lock(key, page.id, { sealed: await lockbox.lock(secretKey, page.id, contentOf(page)), originId: page.origin?.id ?? null });
}

const forget = (id) => [pages, sealed, newYear].forEach((list) => list.delete(id));
/** Puts what openRow gave in the right list. */
async function keep(page) {
  const opened = page.sealed && secretKey ? await openSealed(page) : null;
  forget(page.id);
  if (!page.sealed) pages.set(page.id, page);
  else {
    sealed.set(page.id, page);
    if (opened && secretKey) newYear.set(page.id, opened);
  }
}
const known = (id) => pages.get(id) ?? sealed.get(id);
/** An open page of either kind. */
export const pageOf = (id) => pages.get(id) ?? newYear.get(id);

/** Shows the copies on this device first, so the app opens at once. */
export async function loadCopies() {
  for (const page of await Promise.all((await store.all(BOX.PAGES)).map(openRow))) await keep(page);
  const saved = await store.get(BOX.SETTINGS, SETTINGS_ID);
  if (saved) await useSettings(saved);
  const read = await store.get(BOX.SETTINGS, RECENT_ID);
  if (read) recent = await lockbox.unlock(key, RECENT_ID, read);
}
async function useSettings(row) {
  settings = { ...settings, ...await lockbox.unlock(key, SETTINGS_ID, row.body) };
  settingsVersion = row.version;
}

/** Fetches what changed on other devices. Returns true when there was something new. `tell` gets how many of the changed pages are here, and how many there are. */
export async function sync(tell = () => {}) {
  try {
    const list = await db.select(TABLE.PAGES, 'select=id,version&order=id');
    const there = new Set(list.map((row) => row.id));
    const gone = [...pages.keys(), ...sealed.keys()].filter((id) => !there.has(id));
    const changed = list.filter((row) => known(row.id)?.version !== row.version).map((row) => row.id);
    const waiting = [...changed];
    let done = 0;
    let problem = null;
    const work = async () => {
      while (waiting.length && !problem) {
        const wanted = waiting.splice(0, FETCH_AT_ONCE);
        try {
          const rows = await db.select(TABLE.PAGES, `select=id,version,body&id=in.(${wanted})&order=id`);
          const opened = await Promise.all(rows.map(openRow));
          await store.change(BOX.PAGES, rows, []);
          for (const page of opened) {
            const before = pageOf(page.id)?.files ?? [];
            await keep(page);
            if (page.sealed && !secretKey) await dropCopies(before);
            else await dropCopies(before.filter((old) => !pageOf(page.id).files.some((file) => file.id === old.id)));
          }
          done += wanted.length;
          tell(done, changed.length);
        } catch (err) { problem = err; }
      }
    };
    await Promise.all(Array.from({ length: REQUESTS_AT_ONCE }, work));
    if (problem) throw problem;
    await store.change(BOX.PAGES, [], gone);
    for (const id of gone) { await dropCopies(pageOf(id)?.files ?? []); forget(id); }

    const [row] = await db.select(TABLE.SETTINGS, `select=body,version&${mine()}&order=user_id`);
    const isNew = Boolean(row) && row.version !== settingsVersion;
    if (isNew) {
      await store.put(BOX.SETTINGS, SETTINGS_ID, row);
      await useSettings(row);
    }
    isOnline = true;
    return Boolean(changed.length || gone.length || isNew);
  } catch (err) {
    if (!isOffline(err)) throw err;
    isOnline = false;
    return false;
  }
}

// ---------- saving pages ----------

const contentOf = (page) => Object.fromEntries(Object.keys(emptyPage(null)).map((name) => [name, page[name]]));
const isSame = (a, b) => JSON.stringify(contentOf(a)) === JSON.stringify(contentOf(b));

export class ChangedElsewhere extends Error {
  constructor() { super('This page was changed on another device.'); }
}

/** Saves a page. `version` is the one it was opened with, and 0 for a new page. */
export async function savePage(page, version) {
  const body = await lockPage(page);
  let row = null;
  if (version === 0) {
    try { row = await db.insert(TABLE.PAGES, { id: page.id, body }); } catch (err) { if (err.status !== HTTP.CONFLICT) throw err; }
  } else {
    row = await db.update(TABLE.PAGES, `id=eq.${page.id}&version=eq.${version}`, { body, version: version + 1, updated_at: new Date().toISOString() });
  }
  if (!row) {
    // Someone was first. It can also be this page itself, when the answer to the last try got lost on the way.
    await sync();
    const there = pageOf(page.id);
    if (there && isSame(there, page)) return there;
    throw new ChangedElsewhere();
  }
  await store.change(BOX.PAGES, [{ id: row.id, version: row.version, body: row.body }], []);
  await keep(await openRow(row));
  return { ...page, version: row.version };
}

/**
 * Changes several pages. `changeOf` gives what is new on a page, such as { title }. `tell` gets the number of pages that are done.
 * Returns { done, problem }: `problem` is the error that stopped it. A page that was changed on another device a moment ago stays as it is.
 */
export async function changePages(list, changeOf, tell = () => {}) {
  const waiting = [...list];
  let done = 0;
  let problem = null;
  const work = async () => {
    while (waiting.length && !problem) {
      const page = waiting.shift();
      try {
        await savePage({ ...page, ...changeOf(page) }, page.version);
        tell(++done);
      } catch (err) {
        if (!(err instanceof ChangedElsewhere)) problem = err;
      }
    }
  };
  await Promise.all(Array.from({ length: SAVE_AT_ONCE }, work));
  return { done, problem };
}

/** Deletes a page and its photos. Returns false when the photos could not be removed from the storage. */
export async function deletePage(page) {
  await db.remove(TABLE.PAGES, `id=eq.${page.id}`);
  forget(page.id);
  await store.remove(BOX.PAGES, page.id);
  return removeFiles(page.files);
}

/** The same page with its own copy of each photo, except the ones in `own`. */
export async function copyFiles(page, own) {
  const copy = { ...page, files: [] };
  for (const file of page.files) {
    const mine = own.includes(file) ? file : await keepFile(await openFile(file), file, isSecret(page));
    copy.files.push(mine);
    copy.text = copy.text.replaceAll(fileMark(file.id), fileMark(mine.id));
  }
  return copy;
}

export async function saveSettings(patch) {
  const next = { ...settings, ...patch };
  const body = await lockbox.lock(key, SETTINGS_ID, next);
  const row = settingsVersion === 0
    ? await db.insert(TABLE.SETTINGS, { body })
    : await db.update(TABLE.SETTINGS, `${mine()}&version=eq.${settingsVersion}`, { body, version: settingsVersion + 1 });
  if (!row) {
    await sync();
    throw new Error('Your settings were changed on another device. They are up to date now, please try again.');
  }
  await store.put(BOX.SETTINGS, SETTINGS_ID, { body: row.body, version: row.version });
  settings = next;
  settingsVersion = row.version;
}

// ---------- photos and sounds ----------

const pathOf = (id) => `${db.user.id}/${id}`;

/** The key of a photo. The photos of New Year pages are closed together with the pages. */
function fileKey(secret) {
  if (secret && !secretKey) throw new Error('Open New Year first.');
  return secret ? secretKey : key;
}
async function keepFile(blob, about, secret) {
  const id = crypto.randomUUID();
  await store.put(BOX.FILES, id, await lockbox.lockBytes(fileKey(secret), id, new Uint8Array(await blob.arrayBuffer())));
  return { ...about, id, isSecret: secret };
}
/** Locks a photo and keeps it on this device until its page is saved. */
export async function addFile(file, secret) {
  const { blob, ...about } = await prepare(file);
  return keepFile(blob, about, secret);
}
export async function sendFiles(files) {
  for (const { id } of files) {
    const bytes = await store.get(BOX.FILES, id);
    if (!bytes) throw new Error('A new photo is missing on this device. Remove it from the page and add it again.');
    await db.upload(BUCKET, pathOf(id), bytes);
  }
}
/** Removes files here and in the storage. Returns false when the storage could not be reached. */
export async function removeFiles(files) {
  if (!files.length) return true;
  await dropCopies(files);
  try { await db.removeFiles(BUCKET, files.map(({ id }) => pathOf(id))); return true; } catch { return false; }
}
export const dropCopies = (files) => Promise.all(files.map(({ id }) => store.remove(BOX.FILES, id)));

/** Opens a photo. It is fetched once and then kept on this device, still locked. */
export async function openFile({ id, type, isSecret: secret = false }) {
  const opener = fileKey(secret);
  let bytes = await store.get(BOX.FILES, id);
  if (!bytes) {
    bytes = await db.download(BUCKET, pathOf(id));
    await store.put(BOX.FILES, id, bytes);
  }
  return new Blob([await lockbox.openBytes(opener, id, bytes)], { type });
}

// ---------- drafts ----------

/** Keeps what you are writing on this device, locked, until it is saved. */
export async function keepDraft(draft) {
  const { id } = draft.page;
  const inside = isSecret(draft.page) ? { sealed: await lockbox.lock(fileKey(true), id, draft) } : draft;
  await store.put(BOX.DRAFTS, id, await lockbox.lock(key, id, inside));
}
/** Returns { sealed } for a New Year page while New Year is closed. */
export async function getDraft(id) {
  const text = await store.get(BOX.DRAFTS, id);
  if (!text) return null;
  const draft = await lockbox.unlock(key, id, text);
  return draft.sealed && secretKey ? lockbox.unlock(secretKey, id, draft.sealed) : draft;
}
export const dropDraft = (id) => store.remove(BOX.DRAFTS, id);
export const draftIds = () => store.ids(BOX.DRAFTS);

// ---------- New Year ----------

export const isNewYearOpen = () => Boolean(secretKey);
export const isClosed = (id) => sealed.has(id) && !secretKey;
export const hasNewYearPages = () => sealed.size > 0;

async function useSecretKey(opened) {
  secretKey = opened;
  for (const page of [...sealed.values()]) await keep(page); // a copy of the list, because keep changes it
}
export async function openNewYear(word) {
  let opened;
  try { opened = await lockbox.openWithWord(settings.newYear, word, OPENS.NEW_YEAR); } catch { throw new Error('This is not the secret word.'); }
  await useSecretKey(opened);
}
/** Chooses the secret word, the first time or in place of a forgotten one. The diary code shows that it is you. */
export async function chooseWord(code, word) {
  const vault = await loadVault();
  let found;
  try { found = await lockbox.newYearKey(vault, code); } catch { throw new Error('This is not your diary code. Check each letter and try again.'); }
  if (found.changed && !await db.update(TABLE.VAULT, `${mine()}&locked_key=eq.${encodeURIComponent(vault.locked_key)}`, found.changed)) throw new Error('The diary code was changed on another device a moment ago. Please try again.');
  await saveSettings({ newYear: await lockbox.lockWithWord(found.newYear, word, OPENS.NEW_YEAR) });
  await openNewYear(word);
}
export function closeNewYear() {
  secretKey = null;
  newYear.clear();
}
/** The New Year pages, newest first. */
export const newYears = () => [...newYear.values()].sort((a, b) => b.year - a.year || (b.date ?? '').localeCompare(a.date ?? '') || a.id.localeCompare(b.id));

// ---------- looking things up ----------

/** What an import must not add again: the ids of all pages, and the ids they had in the old diary. */
export const knownIds = () => new Set([...pages.values(), ...sealed.values()].flatMap((page) => [page.id, page.origin?.id ?? page.originId]).filter(Boolean));

const monthOf = (page) => (page.date ? monthKey(page.date) : null);
/** Remembers the page you are reading, locked, so its month opens there the next time. */
export async function rememberRead(page) {
  if (recent[0] === page.id) return;
  recent = [page.id, ...recent.filter((id) => pages.has(id) && id !== page.id && monthOf(pages.get(id)) !== monthOf(page))];
  await store.put(BOX.SETTINGS, RECENT_ID, await lockbox.lock(key, RECENT_ID, recent));
}
/** The page of a list that you read last, or else its first one. */
export const lastRead = (list) => recent.map((id) => list.find((page) => page.id === id)).find(Boolean) ?? list[0];

const byDay = (a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id);
/** Every page with a day, oldest first. A letter to yourself can have a day that is still to come. */
export const dated = () => [...pages.values()].filter((page) => page.date).sort(byDay);
/** The pages up to today. */
export const past = () => dated().filter((page) => page.date <= today());
export const undated = () => [...pages.values()].filter((page) => !page.date).sort((a, b) => a.origin.folder.localeCompare(b.origin.folder) || a.origin.name.localeCompare(b.origin.name));
export const inMonth = (month) => dated().filter((page) => monthKey(page.date) === month);
export const inYear = (year) => dated().filter((page) => page.date.startsWith(year));

/** The places you wrote from, the ones with most pages first. */
export const places = () => placesOf(dated(), settings.places);
/** The last page with a place up to this day, except the page with this id. With several pages on one day it is the one you had open last. */
function lastWithPlace(day, exceptId) {
  const before = past().filter((page) => page.date <= day && hasPlace(page) && page.id !== exceptId);
  return lastRead(before.filter((page) => page.date === before.at(-1).date));
}
/** Where the last page up to this day was written, or an empty text. */
export const lastPlace = (day) => lastWithPlace(day)?.title ?? '';
/** The addresses that older pages without their own show, one for each place. */
export const addresses = () => settings.addresses ?? []; // settings from before there were addresses have null here
export const book = () => addressBook(addresses());
/** The addresses you used at a place, the most used first. The page with this id does not count. */
export const addressesAt = (name, exceptId) => addressesOn(dated().filter((page) => page.id !== exceptId && hasPlace(page) && isSamePlace(page.title, name)), book().ofPage);
/** The address that a page probably has: the one of the last page before it when that is at the same place, or else the one you used most there. */
export function usualAddress(name, day, exceptId) {
  const { ofPage, ofPlace } = book();
  const last = lastWithPlace(day, exceptId);
  const before = last && isSamePlace(last.title, name) ? ofPage(last) : '';
  return before || (addressesAt(name, exceptId)[0]?.address ?? ofPlace(name));
}
/** The spots where you have been: { name, address, lat, lon }. An exact spot from before each address had its own has no address. */
export function visited() {
  const all = places();
  return [...settings.visited.filter((spot) => all.some(({ name }) => isSamePlace(name, spot.name))),
    ...all.filter(({ spot }) => spot?.isExact).map(({ name, spot }) => ({ name, address: '', lat: spot.lat, lon: spot.lon }))];
}

/** Pages from this day in other years, newest first. Without any, the ones from the days around it. */
export function onThisDay(day) {
  const others = dated().filter((page) => yearOf(page.date) < yearOf(day)).toReversed();
  const exact = others.filter((page) => yearDay(page.date) === yearDay(day));
  if (exact.length) return { isExact: true, list: exact };
  const near = new Set();
  for (let i = -AROUND_DAYS; i <= AROUND_DAYS; i++) near.add(yearDay(addDays(day, i)));
  return { isExact: false, list: others.filter((page) => near.has(yearDay(page.date))) };
}
