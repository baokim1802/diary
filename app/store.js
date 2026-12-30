// What this device keeps: the diary key, and copies of pages and photos in their locked form.

const NAME = 'diary';
const VERSION = 1;
export const BOX = {
  KEYS: 'keys', // the diary key, locked with the short code: { salt, rounds, lockedKey }
  PAGES: 'pages', // the rows of the database, so the diary opens fast and without internet
  FILES: 'files', // photos you have seen, and new ones that are not sent yet
  DRAFTS: 'drafts', // pages you are writing
  SETTINGS: 'settings',
};

let opened;
const open = () => (opened ??= new Promise((resolve, reject) => {
  const request = indexedDB.open(NAME, VERSION);
  request.onupgradeneeded = () => Object.values(BOX).forEach((box) => request.result.createObjectStore(box));
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => { opened = null; reject(request.error); };
}));

/** Runs `work` on one box and waits until it is really saved. */
async function use(box, mode, work) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const change = db.transaction(box, mode);
    const request = work(change.objectStore(box));
    change.oncomplete = () => resolve(request?.result);
    change.onerror = change.onabort = () => reject(change.error);
  });
}
const READ = 'readonly';
const WRITE = 'readwrite';

export const get = (box, id) => use(box, READ, (s) => s.get(id));
export const all = (box) => use(box, READ, (s) => s.getAll());
export const ids = (box) => use(box, READ, (s) => s.getAllKeys());
export const put = (box, id, value) => use(box, WRITE, (s) => s.put(value, id));
export const remove = (box, id) => use(box, WRITE, (s) => s.delete(id));
/** Saves some rows and deletes others in one step. */
export const change = (box, rows, gone) => use(box, WRITE, (s) => { rows.forEach((row) => s.put(row, row.id)); gone.forEach((id) => s.delete(id)); });
/** Removes the diary from this device. */
export const clear = () => Promise.all(Object.values(BOX).map((box) => use(box, WRITE, (s) => s.clear())));
