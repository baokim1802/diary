// Draws the app icon, capy's face, into app/icon-*.png. Run it again after you change the drawing. It needs Google Chrome.
//   node scripts/make-icons.js
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { capyHead } from './animal-parts.js';
import { bold, picture, put } from './pencil.js';

const APP = fileURLToPath(new URL('../app/', import.meta.url));
const SIZES = [180, 192, 512]; // pixels: the iPhone, the browser tab, and large screens
const SIDE = 240; // the size of the drawing
const MILK_TEA = '#f1dcbd'; // the paper of the Capy theme

// The color goes to the edges, because phones cut the corners round by themselves.
const art = `<rect width="${SIDE}" height="${SIDE}" fill="${MILK_TEA}"/>${bold(1.2, () => put(SIDE / 2, 125, capyHead(), { size: 1.13 }))}`;
const folder = mkdtempSync(join(tmpdir(), 'diary-icon-'));
try {
  for (const size of SIZES) {
    const page = join(folder, `${size}.html`);
    writeFileSync(page, `<!doctype html><style>body { margin: 0; } svg { display: block; width: ${size}px; height: ${size}px; }</style>${picture(SIDE, SIDE, art)}`);
    execFileSync('google-chrome', ['--headless', '--hide-scrollbars', '--force-device-scale-factor=1', `--user-data-dir=${join(folder, 'chrome')}`, `--window-size=${size},${size}`, `--screenshot=${join(APP, `icon-${size}.png`)}`, `file://${page}`], { stdio: 'ignore' });
  }
} finally {
  rmSync(folder, { recursive: true, force: true, maxRetries: 5 });
}
