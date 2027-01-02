// Draws the signs for the weather, the mood and the time of the day into app/, and the ears that each theme puts on the moods. Run it again after you change a drawing.
//   node scripts/make-signs.js
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { LOOK } from '../app/looks.js';
import { MOOD, WEATHER } from '../app/rules.js';
import { SKY } from '../app/times.js';
import { CREAM, DARK, LINE, both, oval, paint, picture, put, rod, shape, spot, stroke } from './pencil.js';

const APP = fileURLToPath(new URL('../app/', import.meta.url));
const SIZE = 64;
const EDGE = 4; // the line around a sign. It is thick, because the signs are shown very small
const save = (name, art) => writeFileSync(join(APP, `${name}.svg`), picture(SIZE, SIZE, art));

// ---------- the weather ----------

const RAYS = 8;
const ray = shape('M-6.5 -19L0 -30L6.5 -19Z', '#fbb545', EDGE);
const CLOUD = 'M-17 13C-29 13 -29 -3 -18 -4C-18 -17 -1 -20 4 -10C14 -15 23 -6 19 1C28 4 25 13 17 13Z';
const rainCloud = (fill) => put(32, 23, shape(CLOUD, fill, EDGE), { size: 1.1 });
const WHITE_CLOUD = '#eef4f7';
const DARK_CLOUD = '#8fa9ba';
const drop = (x, y, size) => put(x, y, shape('M0 -9C5 -2 7 1 7 4C7 12 -7 12 -7 4C-7 1 -5 -2 0 -9Z', '#8cc3e0', EDGE), { size });
const ARMS = 'M0 -25V25M-21.7 -12.5L21.7 12.5M-21.7 12.5L21.7 -12.5';
const TWIGS = Array.from({ length: 6 }, (_, i) => put(0, 0, stroke('M-6 -23L0 -16L6 -23', '#7fbcd8', EDGE), { turn: i * 60 })).join('');

const weather = {
  [WEATHER.SUNNY]: put(32, 32, Array.from({ length: RAYS }, (_, i) => put(0, 0, ray, { turn: i * (360 / RAYS) })).join('') + oval(0, 0, 18, 18, '#ffd873', EDGE) + spot(-6, -7, 5, 3.4, '#fff3c4')),
  [WEATHER.CLOUDY]: put(40, 24, shape(CLOUD, '#a9c3d3', EDGE), { size: 0.8 }) + put(30, 39, shape(CLOUD, WHITE_CLOUD, EDGE), { size: 1.05 }),
  [WEATHER.LIGHT_RAIN]: rainCloud(WHITE_CLOUD) + drop(22, 51, 0.7) + drop(41, 51, 0.7),
  [WEATHER.RAINY]: put(33, 33, rod('M0 -20V17C0 27 13 27 13 18', '#e6b36e', 3) + shape('M-27 0C-26 -30 26 -30 27 0Q20 -7 13 0Q7 -7 0 0Q-7 -7 -13 0Q-20 -7 -27 0Z', '#6fa9cf', EDGE)) + drop(12, 47, 0.8) + drop(26, 56, 0.6),
  [WEATHER.HEAVY_RAIN]: rainCloud(DARK_CLOUD) + stroke('M16 43L11 56M27 43L21 60M38 43L32 60M49 43L44 56', '#4f93c4', 4.6),
  [WEATHER.THUNDER]: rainCloud(DARK_CLOUD) + drop(14, 50, 0.6) + drop(51, 50, 0.6) + shape('M34 29L23 46H31L27 60L43 41H35L40 29Z', '#ffd04f', 3.4),
  [WEATHER.COLD]: put(32, 32, rod(ARMS, '#a8dcf0', 5) + TWIGS),
};

// ---------- the sky behind a time. In the day it has the sun of the weather ----------

const star = shape('M0 -10L3 -3.4L10 -3L4.6 1.8L6.4 9L0 5L-6.4 9L-4.6 1.8L-10 -3L-3 -3.4Z', '#ffd873', EDGE);
const halfSun = (fill) => shape('M-23 0C-23 -31 23 -31 23 0Z', fill, EDGE);
const sky = {
  [SKY.NIGHT]: put(30, 33, shape('M4 -26C-16 -27 -28 -13 -26 3C-24 20 -6 29 9 24C17 21 22 16 24 10C12 15 0 10 -3 -2C-5 -12 -2 -20 4 -26Z', '#ffe7a0', EDGE) + stroke('M-20 0Q-16.5 4 -13 0', DARK, 3.4) + stroke('M-10 13Q-6 16 -3 12', DARK) + spot(-17, 8, 3.6, 2.4, '#f7a37c')) + put(50, 17, star, { size: 0.95 }),
  [SKY.SUNRISE]: put(32, 50, [-68, -34, 0, 34, 68].map((turn) => put(0, 0, stroke('M0 -31V-38', '#f0a030', 5.4), { turn })).join('') + halfSun('#ffd873') + both(spot(8, -10, 2.8, 3.6, DARK)) + stroke('M-4 -6Q0 -2 4 -6', DARK)) + stroke('M3 51H61', LINE, EDGE),
  [SKY.SUNSET]: put(32, 43, halfSun('#f79a6b') + both(stroke('M5 -10Q9 -6 13 -10', DARK, 3.2)) + stroke('M-3 -5Q0 -2 3 -5', DARK, 2.8)) + stroke('M32 6V11M9 15L13 19M55 15L51 19', '#f08a5a', 4.6) + shape('M4 43Q11 37 18 43Q25 49 32 43Q39 37 46 43Q53 49 60 43V53Q46 60 32 57Q18 60 4 53Z', '#8cc3e0', EDGE),
};

// ---------- the moods ----------

/** A round face with its middle at 0,0. */
const face = (fill, inner) => put(32, 36, oval(0, 0, 26, 23.5, fill, EDGE) + inner);
const blush = (fill) => both(spot(17, 6, 4.6, 3.2, fill));
const line = (d, width = 3.8) => stroke(d, DARK, width);
const eyes = both(spot(10, -2, 3.4, 4.2, DARK));
const openSmile = shape('M-8 6Q0 9 8 6Q7 17 0 17Q-7 17 -8 6Z', '#c8564f', 3);

const mood = {
  [MOOD.LOVED]: face('#f9b4bd', both(put(11, -3, paint('M0 8C-5 4 -8.5 1 -8.5 -3C-8.5 -8.5 -2 -9 0 -4.5C2 -9 8.5 -8.5 8.5 -3C8.5 1 5 4 0 8Z', '#d8324a'))) + openSmile),
  [MOOD.HAPPY]: face('#ffd873', blush('#f7a37c') + both(line('M5.5 -1Q10 -8 14.5 -1')) + openSmile),
  [MOOD.CALM]: face('#fdd3d9', blush('#f2959f') + both(line('M5.5 -4Q10 2 14.5 -4')) + line('M-6 9Q0 14 6 9')),
  [MOOD.TIRED]: face('#bfdca4', both(line('M4.5 -4Q9 1 15 1') + stroke('M6 6Q10 9 14 6', '#7d9c62', 2.6)) + oval(0, 12, 5, 5.6, '#c8564f', 3)),
  [MOOD.SAD]: face('#a9d2ea', eyes + both(line('M6 -11L14 -8', 3)) + line('M-6 13Q0 7 6 13')) + drop(47, 45, 0.75),
  [MOOD.ANGRY]: face('#f0836d', both(spot(10, 1, 3.2, 3.6, DARK) + line('M4.5 -5L15 -10')) + line('M-7 13Q0 7 7 13')),
};

// ---------- the ears, behind the face ----------

const roundEar = (fill, inner) => oval(19, -19, 8, 8, fill, EDGE) + spot(19, -18, 4, 4, inner);
const pointedEar = (fill, inner) => shape('M6 -20L22 -31Q27 -20 25 -8Z', fill, EDGE) + paint('M13 -19L20.5 -24.5Q22 -19 21 -14Z', inner);
const leaves = put(0, -21, shape('M0 0C1 -10 10 -14 19 -11C17 -2 9 3 0 0Z', '#93bd6e', EDGE));
const ears = {
  'rose-ears': leaves, [`${LOOK.CAPYBARA}-ears`]: roundEar('#d29a55', '#7d4e35'),
  [`${LOOK.RACCOON}-ears`]: pointedEar('#8f8c93', CREAM), [`${LOOK.RED_PANDA}-ears`]: pointedEar('#d2693c', CREAM),
};

for (const [name, art] of Object.entries({ ...weather, ...mood })) save(`sign-${name}`, art);
for (const [name, art] of Object.entries(sky)) save(`sky-${name}`, art);
for (const [name, art] of Object.entries(ears)) save(name, put(32, 36, both(art)));
