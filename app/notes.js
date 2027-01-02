// Reads a folder of old pages, and writes the backup in the same form, so a backup can be imported again.
//
// A page is a Markdown file. Lines between --- at the top hold details. From OneNote only `onenote-id` is there,
// and the day is read from the name and the folders. A backup has all of the details.
import { EXTENSION, WEATHER, emptyPage, isSecret } from './rules.js';
import { isDay, showDay } from './dates.js';
import { readName } from './old-names.js';
import { fileMark } from './text.js';

const PAGE_FILE = /\.md$/i;
const HIDDEN = /(^|\/)\./; // folders such as .obsidian
const DETAILS = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/;
const DETAIL = { ONENOTE_ID: 'onenote-id', ID: 'diary-id', DATE: 'date', TITLE: 'title', ADDRESS: 'address', WEATHER: 'weather', MOOD: 'mood', FAVORITE: 'favorite', NEW_YEAR: 'new-year' };
const SIGNS = [[/☀\uFE0F?/gu, WEATHER.SUNNY], [/☁\uFE0F?/gu, WEATHER.CLOUDY], [/☂\uFE0F?/gu, WEATHER.RAINY]];
const EMBED = /\n?(?:!\[\[([^\]|]+)(?:\|(\d+)?[^\]]*)?\]\]|!\[[^\]]*\]\(<?([^)>]+)>?\))[ \t]*\n?/g; // with the line it stands on. A number after | is the width of the photo

function readDetails(text) {
  const found = text.match(DETAILS);
  const details = {};
  for (const line of found?.[1].split(/\r?\n/) ?? []) {
    const at = line.indexOf(':');
    if (at < 0) continue;
    const value = line.slice(at + 1).trim();
    details[line.slice(0, at).trim()] = value.startsWith('"') ? JSON.parse(value) : value;
  }
  return { details, text: found ? text.slice(found[0].length) : text };
}

/** Takes the weather signs out of a title: "☂ ĐL" is a rainy day with the title "ĐL". The first sign counts. */
function readWeather(title) {
  const first = SIGNS.map(([sign, weather]) => ({ at: title.search(sign), weather })).filter((s) => s.at >= 0).sort((a, b) => a.at - b.at)[0];
  const rest = SIGNS.reduce((text, [sign]) => text.replace(sign, ''), title).replace(/\s+/g, ' ').trim().replace(/^[-–]\s*|\s*[-–]$/g, '');
  return { weather: first?.weather ?? null, title: rest };
}

/** Marks from the export that this app writes in another way. A backup has the marks of this app already. */
const cleanText = (text) => text.replace(/\u00a0/g, ' ').replace(/\\([<>\\])/g, '$1')
  .replace(/(?<!\*)\*(?=[^\s*])([^*\n]+?)(?<=\S)\*(?!\*)/g, '_$1_').replace(/[ \t]+$/gm, '').trim();

const decode = (name) => { try { return decodeURIComponent(name); } catch { return name; } };

/**
 * Finds the pages in the chosen files. `files` are File objects with a path.
 * Returns { found, others, attachments }: `found` has { page, embeds, sizes } where the text still has a place for each file name,
 * and `others` the pages that don't belong to the diary.
 */
export async function readFolder(files) {
  const visible = files.map((file) => ({ file, path: (file.webkitRelativePath || file.name).normalize('NFC') })).filter(({ path }) => !HIDDEN.test(path));
  const attachments = new Map(visible.filter(({ path }) => !PAGE_FILE.test(path)).map(({ file, path }) => [path.split('/').at(-1), file]));
  const found = [];
  for (const { file, path } of visible.filter((f) => PAGE_FILE.test(f.path))) {
    const folders = path.split('/');
    const name = folders.pop().replace(PAGE_FILE, '');
    const { details, text } = readDetails(await file.text());
    const embeds = [];
    const sizes = [];
    const body = text.replace(/\r\n/g, '\n').replace(EMBED, (all, link, width, address) => { sizes.push(Number(width) || null); embeds.push(decode(link ?? address).split('/').at(-1).trim().normalize('NFC')); return `\n${placeOf(embeds.length - 1)}\n`; });
    const hasId = Boolean(details[DETAIL.ONENOTE_ID] || details[DETAIL.ID]);
    found.push({ hasId, page: { ...pageFrom(details, name, folders, path), text: (details[DETAIL.ID] ? body.trim() : cleanText(body)).replace(/\n{3,}/g, '\n\n') }, embeds, sizes });
  }
  // Among exported pages, a page without an id is not from the diary, such as the welcome note of the export app.
  const isExport = found.some((one) => one.hasId);
  return { found: found.filter((one) => one.hasId || !isExport), others: found.filter((one) => !one.hasId && isExport), attachments };
}

const placeOf = (index) => `\u0000${index}\u0000`;
/** Puts the saved files in their places in the text. `ids` has the id for each place, or null when the file was left out. */
export const placeFiles = (text, ids) => text.replace(/\u0000(\d+)\u0000/g, (all, index) => (ids[index] ? fileMark(ids[index]) : '')).replace(/\n{3,}/g, '\n\n').trim();

function pageFrom(details, name, folders, path) {
  const day = isDay(details[DETAIL.DATE]) ? details[DETAIL.DATE] : null;
  const year = Number(details[DETAIL.NEW_YEAR]) || null;
  if (day || year) {
    return {
      ...emptyPage(day), year, title: details[DETAIL.TITLE] ?? '', address: details[DETAIL.ADDRESS] ?? '', weather: details[DETAIL.WEATHER] || null, mood: details[DETAIL.MOOD] || null, favorite: details[DETAIL.FAVORITE] === 'true',
      origin: { id: details[DETAIL.ONENOTE_ID] || details[DETAIL.ID] || path, name, folder: folders.join('/'), choices: [] },
    };
  }
  const { date, rest, choices } = readName(name, folders);
  return { ...emptyPage(date), ...readWeather(rest), origin: { id: details[DETAIL.ONENOTE_ID] || details[DETAIL.ID] || path, name, folder: folders.join('/'), choices } };
}

// ---------- backup ----------

const NOT_IN_NAMES = /[\\/:*?"<>|#^[\]\u0000-\u001f]/g;
const MAX_TITLE = 60;
const NO_DAY_FOLDER = 'No date yet';
const NEW_YEAR_FOLDER = 'New Year';

/** The name of a page and its files in the backup. The start of the id keeps two pages of one day apart. */
export function backupNames(page) {
  const title = page.title.replace(NOT_IN_NAMES, ' ').replace(/\s+/g, ' ').trim().slice(0, MAX_TITLE).trim();
  const first = isSecret(page) ? String(page.year) : page.date;
  const base = `${first ?? page.origin.name.replace(NOT_IN_NAMES, ' ').slice(0, MAX_TITLE).trim()}${first && title ? ` ${title}` : ''} ${page.id.slice(0, 8)}`;
  const folder = isSecret(page) ? NEW_YEAR_FOLDER : page.date ? `${page.date.slice(0, 4)}/${showDay(page.date, { month: 'long' })}` : page.origin.folder || NO_DAY_FOLDER;
  return { path: `${folder}/${base}.md`, files: page.files.map((file, i) => ({ file, path: `${folder}/${base} ${i + 1}.${EXTENSION[file.type]}` })) };
}

export function backupText(page) {
  const { files } = backupNames(page);
  const nameOf = new Map(files.map(({ file, path }) => [file.id, `${path.split('/').at(-1)}${file.shown ? `|${file.shown}` : ''}`]));
  const details = {
    [DETAIL.ID]: page.id, [DETAIL.ONENOTE_ID]: page.origin?.id, [DETAIL.DATE]: page.date, [DETAIL.TITLE]: page.title && JSON.stringify(page.title),
    [DETAIL.ADDRESS]: page.address && JSON.stringify(page.address), [DETAIL.WEATHER]: page.weather, [DETAIL.MOOD]: page.mood, [DETAIL.FAVORITE]: page.favorite || null, [DETAIL.NEW_YEAR]: page.year,
  };
  const lines = Object.entries(details).filter(([, value]) => value).map(([name, value]) => `${name}: ${value}`);
  let text = page.text;
  for (const [id, name] of nameOf) text = text.includes(fileMark(id)) ? text.replaceAll(fileMark(id), `![[${name}]]`) : `${text}\n![[${name}]]`;
  return `---\n${lines.join('\n')}\n---\n${text}\n`;
}
