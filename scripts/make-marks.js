// Draws the pictures for the styles of the text into app/. Run it again after you change a drawing.
//   node scripts/make-marks.js
// The lines of the animal themes are in make-animals.js, because they have the string of the garland.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const APP = fileURLToPath(new URL('../app/', import.meta.url));
const save = (name, width, height, art) => writeFileSync(join(APP, `${name}.svg`), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">${art}</svg>\n`);

// ---------- the horizontal line of the Roses theme: the vine with its leaves, without flowers ----------

const [STEM, GREEN, PALE] = ['#6f8a5c', '#7d9769', '#86a06f'];
/** Each leaf: x, y, how far it turns, its size and its color. The ones that turn down are on the other side of the vine. */
const LEAVES = [[14, 17, -20, 0.8, STEM], [30, 18, 38, 0.7, PALE], [52, 16, -30, 0.9, GREEN], [70, 14, 42, 0.75, STEM], [92, 14, -16, 0.75, PALE], [108, 15, 46, 0.85, GREEN], [128, 17.5, -28, 0.8, STEM], [146, 18, 40, 0.7, PALE], [166, 16, -22, 0.9, STEM], [186, 14.3, 44, 0.75, GREEN], [206, 14, -30, 0.8, PALE], [221, 15, 36, 0.65, STEM]];
const leaf = ([x, y, turn, size, color]) => `<path transform="translate(${x} ${y}) rotate(${turn}) scale(${size} ${turn > 0 ? -size : size})" d="M0 0C2 -7 9 -10 16 -8C14 -1 7 3 0 0Z" fill="${color}"/>`;
save('vine-rose', 240, 32, `<path d="M0 16Q30 20 60 16T120 16T180 16T240 16" fill="none" stroke="${STEM}" stroke-width="1.6"/>${LEAVES.map(leaf).join('')}`);

// ---------- the dots over hidden words ----------

const [WIDTH, HEIGHT, DOTS, EDGE] = [150, 64, 420, 2];
let seed = 7;
/** A number from 0 to 1 that looks like chance, but is the same each time the script runs. */
const chance = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const within = (length) => (EDGE + chance() * (length - 2 * EDGE)).toFixed(1); // whole dots only, so the picture can repeat
save('veil', WIDTH, HEIGHT, `<g fill="#8d6f6b">${Array.from({ length: DOTS }, () => `<circle cx="${within(WIDTH)}" cy="${within(HEIGHT)}" r="${(0.35 + chance() * 0.65).toFixed(2)}"/>`).join('')}</g>`);
