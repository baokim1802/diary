// Writes a .zip file in the browser, without a library. Files are stored as they are, not made smaller.
const LOCAL = 0x04034b50;
const ENTRY = 0x02014b50;
const END = 0x06054b50;
const NEEDS = 20; // version 2.0 of the format opens it
const UTF8_NAMES = 0x0800;
const JANUARY_1980 = 0x0021; // the first date a zip can hold
const LOCAL_BYTES = 30;
const ENTRY_BYTES = 46;
const END_BYTES = 22;
const MAX_FILES = 0xffff;
const MAX_BYTES = 0xffffffff;

const CRC = Uint32Array.from({ length: 256 }, (_, n) => { for (let i = 0; i < 8; i++) n = n & 1 ? (n >>> 1) ^ 0xedb88320 : n >>> 1; return n; });
function checksum(bytes) {
  let sum = 0xffffffff;
  for (const b of bytes) sum = CRC[(sum ^ b) & 0xff] ^ (sum >>> 8);
  return (sum ^ 0xffffffff) >>> 0;
}

/** Collects files one by one. `add(name, bytes)`, then `finish()` returns the zip as a Blob. */
export function createZip() {
  const parts = [];
  const list = [];
  let at = 0;
  const push = (...items) => { for (const item of items) { parts.push(new Blob([item])); at += item.byteLength; } };

  /** The fields both kinds of headers share, from the version to the length of the name. */
  function shared(view, from, name, bytes, sum) {
    [NEEDS, UTF8_NAMES, 0, 0, JANUARY_1980].forEach((n, i) => view.setUint16(from + i * 2, n, true));
    [sum, bytes.length, bytes.length].forEach((n, i) => view.setUint32(from + 10 + i * 4, n, true));
    view.setUint16(from + 22, name.length, true);
  }

  return {
    add(fileName, bytes) {
      const name = new TextEncoder().encode(fileName);
      const sum = checksum(bytes);
      const start = at;
      const local = new DataView(new ArrayBuffer(LOCAL_BYTES));
      local.setUint32(0, LOCAL, true);
      shared(local, 4, name, bytes, sum);
      push(local.buffer, name, bytes);
      const entry = new DataView(new ArrayBuffer(ENTRY_BYTES));
      entry.setUint32(0, ENTRY, true);
      entry.setUint16(4, NEEDS, true);
      shared(entry, 6, name, bytes, sum);
      entry.setUint32(42, start, true);
      list.push(entry.buffer, name);
      if (list.length / 2 > MAX_FILES || at > MAX_BYTES) throw new Error('The backup is too large for one zip file.');
    },
    finish() {
      const start = at;
      const count = list.length / 2;
      push(...list);
      const end = new DataView(new ArrayBuffer(END_BYTES));
      end.setUint32(0, END, true);
      end.setUint16(8, count, true);
      end.setUint16(10, count, true);
      end.setUint32(12, at - start, true);
      end.setUint32(16, start, true);
      push(end.buffer);
      return new Blob(parts, { type: 'application/zip' });
    },
  };
}
