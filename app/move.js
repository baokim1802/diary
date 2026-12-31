// Brings old pages in from a folder, and saves a backup of everything.
import * as data from './data.js';
import { typeOf } from './files.js';
import { backupNames, backupText, placeFiles, readFolder } from './notes.js';
import { today } from './dates.js';
import { isSecret } from './rules.js';
import { plural } from './parts.js';
import { createZip } from './zip.js';

const AT_ONCE = 4; // pages that are sent at the same time
const FREE_LATER_MS = 60_000; // the browser needs the file a little longer than the click

/**
 * Adds the pages of a folder. `tell` shows the progress and `agree` asks before anything is saved.
 * Returns null when you say no, and otherwise { added, unknown, left }.
 */
export async function importFolder(files, tell, agree) {
  const { found, others, attachments } = await readFolder(files);
  if (!found.length) throw new Error('There are no pages in this folder. Choose the folder with the exported .md files.');
  await data.sync();
  if (!data.isOnline) throw new Error('You need internet to import.');
  const here = data.knownIds();
  const missing = [];
  for (const one of found) if (!here.has(one.page.origin.id)) { here.add(one.page.origin.id); missing.push(one); }
  const skipped = found.length - missing.length;
  const closed = missing.filter(({ page }) => isSecret(page) && !data.isNewYearOpen());
  const fresh = missing.filter((one) => !closed.includes(one));
  if (!fresh.length && closed.length) throw new Error('This folder has only New Year pages that are not here yet. Open New Year first, then import it again.');
  if (!fresh.length) throw new Error('All pages of this folder are in your diary already.');
  const unknown = fresh.filter(({ page }) => !page.date && !isSecret(page)).length;
  const photos = fresh.reduce((n, { embeds }) => n + embeds.length, 0);
  if (!await agree(`Add ${plural(fresh.length, 'page')} with ${plural(photos, 'photo')}?${skipped ? ` ${plural(skipped, 'page')} ${skipped === 1 ? 'is' : 'are'} here already.` : ''}${unknown ? ` ${plural(unknown, 'page')} ${unknown === 1 ? 'has' : 'have'} no clear date. You choose ${unknown === 1 ? 'it' : 'them'} afterwards.` : ''}`)) return null;

  const left = others.map(({ page }) => `${page.origin.name}: not a page of the diary`);
  left.push(...closed.map(({ page }) => `${page.origin.name}: a New Year page. Open New Year first, then import the folder again`));
  let added = 0;
  const waiting = [...fresh];
  const work = async () => {
    for (let one = waiting.shift(); one; one = waiting.shift()) {
      const { name } = one.page.origin;
      let page = null;
      try {
        page = await withFiles(one, attachments, left);
        await data.sendFiles(page.files);
        await data.savePage(page, 0);
        added++;
      } catch (err) {
        left.push(`${name}: ${err.message}`);
        if (page) await data.removeFiles(page.files);
      }
      tell(`${fresh.length - waiting.length} of ${plural(fresh.length, 'page')}`);
    }
  };
  await Promise.all(Array.from({ length: AT_ONCE }, work));
  return { added, unknown: data.undated().length, left };
}

/** Locks the photos of one old page and puts them in their places. A file that can't be used is named in `left`. */
async function withFiles({ page, embeds, sizes }, attachments, left) {
  const files = [];
  const ids = [];
  for (const [i, name] of embeds.entries()) {
    const file = attachments.get(name);
    let id = null;
    if (!file) left.push(`${page.origin.name}: the file "${name}" is not in the folder`);
    else if (!await typeOf(file)) left.push(`${page.origin.name}: "${name}" is not a photo or an MP3`);
    else {
      try { const added = await data.addFile(file, isSecret(page)); files.push(sizes[i] ? { ...added, shown: sizes[i] } : added); id = added.id; } catch (err) { left.push(`${page.origin.name}: ${err.message}`); }
    }
    ids.push(id);
  }
  return { id: crypto.randomUUID(), ...page, files, text: placeFiles(page.text, ids) };
}

/** Puts every page and photo, unlocked, in a zip file and downloads it. New Year pages are in it only while they are open. */
export async function saveBackup(tell) {
  await data.sync(); // pages from other devices belong in it too
  if (!data.isOnline) throw new Error('You need internet to save a full backup.');
  const zip = createZip();
  const pages = [...data.pages.values(), ...data.newYears()];
  const encoder = new TextEncoder();
  const { ofPage } = data.book();
  for (const [i, page] of pages.entries()) {
    const names = backupNames(page);
    zip.add(names.path, encoder.encode(backupText({ ...page, address: ofPage(page) })));
    for (const { file, path } of names.files) zip.add(path, new Uint8Array(await (await data.openFile(file)).arrayBuffer()));
    tell(`${i + 1} of ${plural(pages.length, 'page')}`);
  }
  const url = URL.createObjectURL(zip.finish());
  Object.assign(document.createElement('a'), { href: url, download: `diary-${today()}.zip` }).click();
  setTimeout(() => URL.revokeObjectURL(url), FREE_LATER_MS);
}
