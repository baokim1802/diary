// Photos and sounds: finds out what a file is, and makes photos smaller before they are locked.
import { FILE_TYPE } from './rules.js';

const MAX_SIDE = 2000; // pixels, enough for a full screen
const JPEG_QUALITY = 0.85;
const SMALL_ENOUGH = 600_000; // bytes. A file up to this size stays as it is
const MAX_BYTES = 20_000_000; // a little below the limit of the storage, which also has the lock in it
const KEEP_AS_IS = [FILE_TYPE.GIF, FILE_TYPE.SVG, FILE_TYPE.MP3]; // drawing these again would stop or blur them

const STARTS = [
  [FILE_TYPE.JPEG, [0xff, 0xd8, 0xff]],
  [FILE_TYPE.PNG, [0x89, 0x50, 0x4e, 0x47]],
  [FILE_TYPE.GIF, [0x47, 0x49, 0x46, 0x38]],
  [FILE_TYPE.MP3, [0x49, 0x44, 0x33]],
  [FILE_TYPE.MP3, [0xff, 0xfb]],
];
const WEBP_MARK = 'WEBP';
const WEBP_MARK_AT = 8;
const HEAD_BYTES = 512;

/** The type of a file from its first bytes, because old files can have a wrong ending. Returns null for anything else. */
export async function typeOf(file) {
  const head = new Uint8Array(await file.slice(0, HEAD_BYTES).arrayBuffer());
  const found = STARTS.find(([, bytes]) => bytes.every((b, i) => head[i] === b));
  if (found) return found[0];
  const text = new TextDecoder('latin1').decode(head);
  if (text.startsWith(WEBP_MARK, WEBP_MARK_AT)) return FILE_TYPE.WEBP;
  return /<svg[\s>]/i.test(text) ? FILE_TYPE.SVG : null;
}

const nameOf = (file) => `"${file.name || 'This file'}"`;

/** Returns { blob, type, width, height } ready to be locked. */
export async function prepare(file) {
  const type = await typeOf(file);
  if (KEEP_AS_IS.includes(type)) return checkSize({ blob: file, type, width: null, height: null }, file);
  let picture;
  try { picture = await createImageBitmap(file); } catch { throw new Error(`${nameOf(file)} can't be opened here. Use a JPG or PNG photo.`); }
  const scale = Math.min(1, MAX_SIDE / Math.max(picture.width, picture.height));
  const [width, height] = [Math.round(picture.width * scale), Math.round(picture.height * scale)].map((n) => Math.max(1, n));
  if (type && file.size <= SMALL_ENOUGH) return { blob: file, type, width: picture.width, height: picture.height };
  const canvas = Object.assign(document.createElement('canvas'), { width, height });
  const pen = canvas.getContext('2d');
  pen.fillStyle = '#fff'; // a JPEG has no see-through parts
  pen.fillRect(0, 0, width, height);
  pen.drawImage(picture, 0, 0, width, height);
  picture.close();
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, FILE_TYPE.JPEG, JPEG_QUALITY));
  if (!blob) throw new Error(`${nameOf(file)} could not be made smaller.`);
  if (type && blob.size >= file.size) return checkSize({ blob: file, type, width, height }, file);
  return checkSize({ blob, type: FILE_TYPE.JPEG, width, height }, file);
}

function checkSize(prepared, file) {
  if (prepared.blob.size > MAX_BYTES) throw new Error(`${nameOf(file)} is too large. The limit is ${MAX_BYTES / 1_000_000} MB.`);
  return prepared;
}
