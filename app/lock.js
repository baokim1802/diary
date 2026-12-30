// The lock of the diary. Everything is locked on this device before it is sent, and opened on this device.
//
//   diary code   28 random letters and digits that only you have. It is never sent or saved.
//   diary key    a random key that locks every page and photo. The database has it only in a locked form,
//                and the diary code opens that.
//   short code   a code you choose for one device. The device keeps the diary key locked with it, so the diary asks for
//                it each time it opens. It is never sent or saved. The diary code lets you choose a new one.
//   secret word  a word you choose for the New Year pages. They have a key of their own, which the secret word opens.
//                The diary code opens it too, so a forgotten word can be replaced. No device keeps this key.
//
// All locking is AES-GCM with 256 bits. It also shows when something was changed: a changed text does not open.

const LETTERS = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'; // no I, L, O and U, which are easy to mix up
const CODE_LENGTH = 28; // 5 bits each, 140 in total: far too many to try
const GROUP = 4;
const SALT_BYTES = 16;
const KEY_BYTES = 32;
const IV_BYTES = 12;
const FORMAT = 1; // the first byte of everything that is locked, so the way of locking can change later
const HEADER_BYTES = 1 + IV_BYTES;
const VAULT = 'diary-key'; // what the diary key is locked under, in place of an id
/** What a word that you choose can open. The key is locked under this name, in place of an id. */
export const OPENS = { NEW_YEAR: 'new-year-key', DEVICE: 'device-key' };
const WORD_ROUNDS = 600_000; // makes each guess of a word slow
const CIPHER = 'AES-GCM';
const USES = ['encrypt', 'decrypt'];
const STRING_PIECE = 8192; // how many bytes to turn into text at once

const encoder = new TextEncoder();
const decoder = new TextDecoder();
const random = (count) => crypto.getRandomValues(new Uint8Array(count));

export function toBase64(bytes) {
  let text = '';
  for (let at = 0; at < bytes.length; at += STRING_PIECE) text += String.fromCharCode(...bytes.subarray(at, at + STRING_PIECE));
  return btoa(text);
}
export const fromBase64 = (text) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));

// ---------- the diary code ----------

export const makeCode = () => [...random(CODE_LENGTH)].map((n) => LETTERS[n % LETTERS.length]).join('');
/** ABCDEFGH -> ABCD-EFGH */
export const showCode = (code) => code.match(new RegExp(`.{1,${GROUP}}`, 'g')).join('-');
/** Reads a code the way people type it: small letters, spaces, O for 0, I or L for 1. Returns null when it can't be a code. */
export function readCode(text) {
  const code = text.toUpperCase().replace(/[\s-–—]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1');
  return code.length === CODE_LENGTH && [...code].every((c) => LETTERS.includes(c)) ? code : null;
}

async function keyOfCode(code, salt) {
  const base = await crypto.subtle.importKey('raw', encoder.encode(code), 'HKDF', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt, info: encoder.encode(VAULT) }, base, { name: CIPHER, length: KEY_BYTES * 8 }, false, USES);
}

const importKey = (raw) => crypto.subtle.importKey('raw', raw, CIPHER, false, USES);

/** Locks the diary key with the code. The key of the New Year pages stands behind it once there is one. */
async function lockKey(raw, code) {
  const salt = random(SALT_BYTES);
  return { salt: toBase64(salt), locked_key: toBase64(await lockBytes(await keyOfCode(code, salt), VAULT, raw)) };
}

/** Opens the keys with the code. Throws when the code is not the right one. */
const openKey = async (vault, code) => openBytes(await keyOfCode(code, fromBase64(vault.salt)), VAULT, fromBase64(vault.locked_key));

/** Makes the key of a new diary. Returns what the database keeps of it. */
export const createVault = (code) => lockKey(random(KEY_BYTES), code);
/** The diary key as a device keeps it: locked with the short code. Throws when the diary code is not the right one. */
export const lockForDevice = async (vault, code, shortCode) => lockWithWord((await openKey(vault, code)).subarray(0, KEY_BYTES), shortCode, OPENS.DEVICE);
/** The same diary key, locked with another code. */
export const changeCode = async (vault, oldCode, newCode) => lockKey(await openKey(vault, oldCode), newCode);

// ---------- the secret word and the short code ----------

/** The key of the New Year pages, from the code. `changed` is what the database must keep when the key was made just now, or null. */
export async function newYearKey(vault, code) {
  const raw = await openKey(vault, code);
  if (raw.length > KEY_BYTES) return { newYear: raw.slice(KEY_BYTES), changed: null };
  const newYear = random(KEY_BYTES);
  return { newYear, changed: await lockKey(new Uint8Array([...raw, ...newYear]), code) };
}

async function keyOfWord(word, salt, rounds) {
  const base = await crypto.subtle.importKey('raw', encoder.encode(word.normalize('NFC').trim()), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: rounds }, base, { name: CIPHER, length: KEY_BYTES * 8 }, false, USES);
}
/** Locks a key with a word. `opens` is one of OPENS. */
export async function lockWithWord(raw, word, opens) {
  const salt = random(SALT_BYTES);
  return { salt: toBase64(salt), rounds: WORD_ROUNDS, lockedKey: toBase64(await lockBytes(await keyOfWord(word, salt, WORD_ROUNDS), opens, raw)) };
}
/** Throws when the word is not the right one. */
export const openWithWord = async ({ salt, rounds, lockedKey }, word, opens) => importKey(await openBytes(await keyOfWord(word, fromBase64(salt), rounds), opens, fromBase64(lockedKey)));

// ---------- pages and photos ----------

/** Locks bytes under an id. They only open under the same id, so nobody can put one page in the place of another. */
export async function lockBytes(key, id, bytes) {
  const iv = random(IV_BYTES);
  const locked = new Uint8Array(await crypto.subtle.encrypt({ name: CIPHER, iv, additionalData: encoder.encode(id) }, key, bytes));
  const all = new Uint8Array(HEADER_BYTES + locked.length);
  all[0] = FORMAT;
  all.set(iv, 1);
  all.set(locked, HEADER_BYTES);
  return all;
}
export async function openBytes(key, id, all) {
  if (all[0] !== FORMAT) throw new Error('This was saved by a newer version of the app. Refresh the page.');
  return new Uint8Array(await crypto.subtle.decrypt({ name: CIPHER, iv: all.subarray(1, HEADER_BYTES), additionalData: encoder.encode(id) }, key, all.subarray(HEADER_BYTES)));
}

export const lock = async (key, id, value) => toBase64(await lockBytes(key, id, encoder.encode(JSON.stringify(value))));
export const unlock = async (key, id, text) => JSON.parse(decoder.decode(await openBytes(key, id, fromBase64(text))));
