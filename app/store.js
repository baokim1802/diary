// What this device keeps: the diary key, and copies of pages and photos in their locked form.
import { openBoxes } from './boxes.js';

const NAME = 'diary';
const VERSION = 1;
export const BOX = {
  KEYS: 'keys', // the diary key, locked with the passcode: { salt, rounds, lockedKey }
  PAGES: 'pages', // the rows of the database, so the diary opens fast and without internet
  FILES: 'files', // photos you have seen, and new ones that are not sent yet
  DRAFTS: 'drafts', // pages you are writing
  SETTINGS: 'settings',
};

export const { get, all, ids, put, remove, change, clear } = openBoxes(NAME, VERSION, Object.values(BOX));
