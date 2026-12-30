// Draws the pictures of the animal themes into app/. Run it again after you change a drawing.
//   node scripts/make-animals.js
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as animal from './animal-parts.js';
import { EYES, PAW } from './animal-parts.js';
import { bold, oval, picture, put, rod, shape, spot, straight, stroke } from './pencil.js';
import * as snack from './snacks.js';
import { TEA } from './snacks.js';

const APP = fileURLToPath(new URL('../app/', import.meta.url));
const { ASLEEP, HAPPY } = EYES;
const { capyHead, capySits, capyFlat, capyNaps, lightHead, lightSits, lightFlat } = animal;
const { head: roonHead, sits: roonSits, naps: roonNaps, flat: roonFlat } = animal.roon;
const { head: pandaHead, sits: pandaSits, naps: pandaNaps, flat: pandaFlat } = animal.redPanda;
const save = (name, width, height, art, options) => writeFileSync(join(APP, `${name}.svg`), picture(width, height, art, options));

// ---------- animals with something in their paws ----------

const held = (art, y, size = 1) => put(0, y, art, { size });
const capyWith = { apple: () => capySits({ holds: held(snack.apple(), -40), half: 27 }), boba: (tea) => capySits({ holds: held(snack.boba(tea), -34, 0.9), half: 18 }), letter: () => capySits({ holds: held(snack.letter(), -38), half: 32 }), diary: () => capySits({ holds: held(snack.diary(), -36), half: 38 }) };
const lightWith = { apple: () => lightSits({ holds: held(snack.apple(), -46), half: 27 }), letter: () => lightSits({ holds: held(snack.letter(), -44), half: 32, look: HAPPY }), strawberry: () => lightSits({ holds: held(snack.strawberry(), -46, 1.05), half: 21 }), boba: (tea) => lightSits({ holds: held(snack.boba(tea), -44), half: 19, look: HAPPY }), diary: () => lightSits({ holds: held(snack.diary(), -44), half: 38, look: HAPPY }) };
const roonWith = {
  pear: () => roonSits({ holds: held(snack.pear(), -46), half: 27 }), boba: (tea, options) => roonSits({ holds: held(snack.boba(tea), -36), half: 19, ...options }), letter: () => roonSits({ holds: held(snack.letter(), -44), half: 32, look: HAPPY }),
  diary: () => roonSits({ holds: held(snack.diary(), -44), half: 38 }), lollipop: () => roonSits({ holds: held(snack.yellowLollipop(), -50), half: 12, look: HAPPY }),
};

const pandaWith = {
  peach: () => pandaSits({ holds: held(snack.peach(), -46), half: 28 }), bamboo: () => pandaSits({ holds: held(snack.bamboo(), -46, 1.15), half: 14, look: HAPPY, eats: true }), boba: (tea, options) => pandaSits({ holds: held(snack.boba(tea), -36), half: 19, ...options }),
  letter: () => pandaSits({ holds: held(snack.letter(), -44), half: 32, look: HAPPY }), diary: () => pandaSits({ holds: held(snack.diary(), -44), half: 38 }),
};

// ---------- things in the scenes ----------

const shadow = spot(120, 224, 108, 10, '#6b4a3c26');
const breathes = (art) => `<g class="breath">${art}</g>`;
const steams = put(116, 162, `<g class="steam">${snack.steam()}</g>`, { size: 0.55 });
const night = put(120, 54, snack.moon()) + [[28, 44, 0.6], [52, 92, 0.4], [212, 38, 0.55], [196, 88, 0.42], [66, 18, 0.35]].map(([x, y, size]) => put(x, y, snack.star(), { size })).join('');
const hearts = put(26, 62, snack.heart(), { size: 0.65, turn: -14 }) + put(214, 44, snack.heart(), { size: 0.8, turn: 12 });

/** Two friends behind a table. Both look at what cooks in the middle. */
function dinner(left, right, cooks, paws) {
  const table = shape('M4 222H236V234H4Z', '#cfa273', 3) + shape('M14 184H226L236 222H4Z', '#e8c49a', 3) + stroke('M24 206H60M184 210H222', '#cfa273', 2);
  return put(58, 196, left, { size: 0.59 }) + put(177, 196, right, { size: 0.59 }) + table + put(116, 189, cooks, { size: 0.45 }) + steams + paws;
}
const eatsHotpot = (paw) => put(68, 190, snack.chopsticks(snack.beefRoll()), { size: 0.55, flip: true }) + put(68, 190, snack.paw(0, 0, paw), { size: 0.6 }) + put(30, 204, snack.rice(), { size: 0.6 }) + put(212, 204, snack.rice(), { size: 0.6 });
const turnsMeat = (paw) => put(64, 192, rod('M0 0L58 -28', '#dfe0df', 3) + rod('M4 10L60 -20', '#dfe0df', 3) + put(68, -30, snack.porkBelly(), { size: 0.8, turn: -20 }), { size: 0.55 }) + put(64, 192, snack.paw(0, 0, paw), { size: 0.6 }) + put(28, 206, snack.kimchi(), { size: 0.6 }) + put(212, 206, snack.rice(), { size: 0.6 });
const eatsWrap = (paw) => put(184, 179, snack.lettuceWrap() + snack.paw(-26, 8, paw) + snack.paw(26, 8, paw), { size: 0.52 });
const behindTable = { showsPaws: false };

// ---------- one theme ----------

/** Little pictures for dates, places and years. They are 128 by 128 and shown very small, so they have thick lines. */
const SMALL = 1.7;
const littles = (look, list) => list.forEach((draw, i) => save(`${look}-${i}`, 128, 128, draw()));
const face = (draw, size, y = 70) => () => bold(SMALL, () => put(64, y, draw(), { size }));
const whole = (draw, size, x = 64) => () => bold(SMALL, () => put(x, 124, draw(), { size }));
const food = (draw, size, y = 66, turn = 0) => () => put(64, y, draw(), { size, turn });

/** Animals on a string, with snacks that hang from it. The left and right ends fit together. */
function garland(look, line, light, animals, snacks) {
  const string = 'M0 30Q30 34 60 30T120 30T180 30T240 30T300 30T360 30T420 30T480 30T540 30T600 30T660 30T720 30';
  const step = 720 / animals.length;
  save(`${look}-garland`, 720, 46, bold(1.5, () => snacks.map((draw, i) => put(step * (i + 1) - 14, 37, draw(), { size: 0.27 })).join('')) + straight(string, line, 3.4) + straight(string, light, 1.4)
    + bold(1.5, () => animals.map((draw, i) => put(step * i + step / 2, 31, draw(), { size: 0.2, flip: i % 2 === 1 })).join('')));
}
/** Small things all over the page, far apart. They stay away from the edges, because the picture repeats. */
function floating(look, near, far) {
  const at = (width, spots, list, size) => spots.map(([x, y, turn], i) => put(x * width, y * 680, list[i % list.length], { size, turn })).join('');
  save(`${look}-scatter`, 1480, 680, at(1480, [[0.06, 0.1, -14], [0.2, 0.42, 16], [0.31, 0.12, 20], [0.4, 0.74, -10], [0.52, 0.32, 12], [0.6, 0.87, 18], [0.69, 0.1, -20], [0.77, 0.56, 8], [0.88, 0.26, -12], [0.94, 0.8, 14], [0.12, 0.82, 10], [0.28, 0.93, -18]], near, 0.6));
  save(`${look}-rain`, 760, 680, at(760, [[0.1, 0.24, 20], [0.3, 0.62, -30], [0.48, 0.08, 40], [0.62, 0.46, -10], [0.8, 0.78, 26], [0.92, 0.3, -24]], far, 0.42));
}
const scenes = (look, list) => Object.entries(list).forEach(([name, art]) => save(`${look}-scene-${name}`, 240, 240, art, { moves: true }));
/** Two strings across a corner, with snacks on them. */
const corner = (line, [first, second, third, fourth, fifth, sixth]) => bold(1.3, () => stroke('M0 176C60 150 150 70 178 0M0 84C36 70 70 38 84 0', line, 3)
  + put(20, 90, first(), { size: 0.62 }) + put(68, 48, second(), { size: 0.62, turn: -12 }) + put(24, 178, third(), { size: 0.72 }) + put(76, 142, fourth(), { size: 0.72, turn: -8 }) + put(128, 96, fifth(), { size: 0.72, turn: -10 }) + put(166, 44, sixth(), { size: 0.72, turn: -14 }));
/** A nap on the string: a little smaller, so that the ears are not cut off. */
const smallNap = (naps) => put(0, 0, naps(), { size: 0.9 });
const pile = (fill, spots) => oval(22, 16, 20, 15, fill, 3) + spot(13, 9, 5, 2.6, '#ffffff99') + spots.map(([x, y]) => spot(x, y, 1.6, 1.6, '#b98d3e')).join('');
const milkTea = () => snack.boba(TEA.MILK);
const matcha = () => snack.boba(TEA.MATCHA);
const pinkBoba = () => snack.boba(TEA.STRAWBERRY);
const mango = () => snack.boba(TEA.MANGO);
const thaiTea = () => snack.boba(TEA.THAI);
const blueBoba = () => snack.boba(TEA.SEA);
const snackRow = (list) => bold(1.3, () => list.map((draw, i) => put(32 + i * 66, 54, draw(), { size: 0.82 })).join(''));

// ---------- the caramel capybara with the black cat ----------

littles('capybara', [
  face(capyHead, 0.7, 74), food(snack.apple, 1.95, 72), whole(capyFlat, 0.45), food(milkTea, 1.35, 80), whole(capyWith.apple, 0.55), food(snack.strawberry, 2.05, 60),
  whole(capyNaps, 0.45), food(snack.cornDog, 1.38, 57, 14), face(() => lightHead(HAPPY), 0.78), food(snack.iceCream, 1.42, 62, 10), food(snack.chicken, 1.55, 60), food(pinkBoba, 1.35, 80),
]);
save('capybara-face', 120, 100, bold(1.5, () => put(60, 58, capyHead(), { size: 0.56 })));
save('capybara-button', 120, 100, bold(1.5, () => put(60, 58, capyHead(), { size: 0.56 })));
save('capybara-snack', 56, 56, bold(1.3, () => put(28, 32, snack.apple(), { size: 0.88 })));
save('capybara-asleep', 120, 110, bold(1.5, () => put(60, 88, capyFlat(), { size: 0.43 })));
save('capybara-awake', 120, 110, bold(1.5, () => put(60, 63, capyHead(), { size: 0.62 })));
save('capybara-pile', 44, 32, pile('#ee6a5f', []));
garland('capybara', '#8a6242', '#d9b58c', [capyFlat, () => lightFlat(), capyNaps, () => lightFlat(HAPPY), capyFlat, () => lightFlat(ASLEEP)], [snack.apple, snack.star, snack.strawberry, snack.apple, snack.heart, snack.candy]);
save('capybara-corner-br', 200, 200, put(92, 194, capyWith.apple(), { size: 0.76 }) + put(178, 178, snack.strawberry(), { size: 0.6 }));
save('capybara-corner-tl', 200, 200, corner('#a87a52', [snack.apple, snack.star, snack.strawberry, snack.candy, snack.heart, snack.apple]));
save('capybara-row', 330, 100, bold(1.3, () => put(78, 96, capyFlat(), { size: 0.57 }) + put(218, 96, lightFlat(HAPPY), { size: 0.45 }) + put(304, 80, snack.apple(), { size: 0.62 })));
save('capybara-row-2', 330, 100, snackRow([milkTea, snack.strawberry, snack.cornDog, snack.candy, snack.iceCream]));
floating('capybara', [snack.apple(), put(0, 0, capyHead(), { size: 0.5 }), snack.strawberry(), milkTea(), put(0, 0, lightHead(HAPPY), { size: 0.55 }), snack.iceCream(), snack.heart(), snack.cornDog(), snack.chicken(), pinkBoba(), snack.dumpling(), snack.fishCake()], [snack.star(), snack.apple(), snack.candy()]);
scenes('capybara', {
  apple: shadow + put(94, 224, capyWith.apple(), { size: 0.95 }) + put(206, 226, lightWith.strawberry(), { size: 0.34 }),
  nap: shadow + breathes(put(120, 224, capyNaps(), { size: 0.86 })) + put(176, 74, snack.sleeps()) + put(82, 108, snack.apple(), { size: 0.5, turn: -6 }),
  stack: shadow + breathes(put(120, 224, lightFlat(ASLEEP), { size: 0.86 }) + put(120, 126, capyFlat(), { size: 0.6 })),
  boba: shadow + put(64, 224, capyWith.boba(TEA.STRAWBERRY), { size: 0.62 }) + put(176, 224, lightWith.boba(TEA.MANGO), { size: 0.66 }),
  hotpot: dinner(capySits(behindTable), lightSits({ ...behindTable, look: HAPPY, eats: true }), snack.hotpot(), eatsHotpot(PAW.CAPY)),
  bbq: dinner(capySits(behindTable), roonSits({ ...behindTable, look: HAPPY, eats: true, hasTail: false }), snack.grill(), turnsMeat(PAW.CAPY) + eatsWrap(PAW.ROON)),
  diary: shadow + put(94, 224, capyWith.diary(), { size: 0.95 }) + put(206, 226, lightSits({ look: HAPPY }), { size: 0.34 }),
  moon: night + shadow + put(74, 224, animal.capyFromBehind(), { size: 0.56 }) + put(174, 224, animal.lightFromBehind(), { size: 0.52 }),
  letter: shadow + put(120, 224, capyWith.letter(), { size: 0.86 }) + hearts,
});

// ---------- the light capybara ----------

littles('light-capybara', [
  face(() => lightHead(), 0.78), food(snack.apple, 1.95, 72), face(() => lightHead(HAPPY), 0.78), food(matcha, 1.35, 80), whole(lightWith.apple, 0.62), food(snack.strawberry, 2.05, 60),
  whole(lightFlat, 0.45), food(snack.cheeseDog, 1.5, 54, 14), face(capyHead, 0.7, 74), food(snack.melonIce, 1.5, 60, 10), food(snack.dumpling, 2.4, 66), food(mango, 1.35, 80),
]);
save('light-capybara-face', 120, 100, bold(1.5, () => put(60, 53, lightHead(), { size: 0.68 })));
save('light-capybara-button', 120, 100, bold(1.5, () => put(60, 53, lightHead(HAPPY), { size: 0.68 })));
save('light-capybara-snack', 56, 56, bold(1.3, () => put(28, 32, snack.apple(), { size: 0.88 })));
save('light-capybara-asleep', 120, 110, bold(1.5, () => put(60, 58, lightHead(ASLEEP), { size: 0.7 })));
save('light-capybara-awake', 120, 110, bold(1.5, () => put(60, 58, lightHead(HAPPY), { size: 0.7 })));
save('light-capybara-pile', 44, 32, pile('#ee6a5f', []));
garland('light-capybara', '#5f7f42', '#a5c07e', [() => lightFlat(), capyFlat, () => lightFlat(HAPPY), capyNaps, () => lightFlat(ASLEEP), capyFlat], [snack.apple, snack.star, snack.strawberry, snack.apple, snack.heart, snack.dumpling]);
save('light-capybara-corner-br', 200, 200, put(88, 194, lightWith.apple(), { size: 0.88 }) + put(180, 178, snack.strawberry(), { size: 0.6 }));
save('light-capybara-corner-tl', 200, 200, corner('#7f9c5c', [snack.apple, snack.star, snack.strawberry, snack.candy, snack.heart, snack.apple]));
save('light-capybara-row', 330, 100, bold(1.3, () => put(80, 96, lightFlat(), { size: 0.6 }) + put(218, 96, capyFlat(), { size: 0.45 }) + put(304, 80, snack.apple(), { size: 0.62 })));
save('light-capybara-row-2', 330, 100, snackRow([matcha, snack.strawberry, snack.cheeseDog, snack.candy, snack.melonIce]));
floating('light-capybara', [snack.apple(), put(0, 0, lightHead(HAPPY), { size: 0.55 }), snack.strawberry(), matcha(), put(0, 0, capyHead(), { size: 0.5 }), snack.melonIce(), snack.heart(), snack.cheeseDog(), snack.greenApple(), mango(), snack.dumpling(), snack.chicken()], [snack.star(), snack.apple(), snack.candy()]);
scenes('light-capybara', {
  apple: shadow + put(100, 224, lightWith.apple(), { size: 1.05 }) + put(208, 226, capyWith.apple(), { size: 0.32 }) + put(208, 60, snack.star(), { size: 0.8, turn: 10 }),
  nap: shadow + breathes(put(120, 224, lightFlat(ASLEEP), { size: 0.86 })) + put(170, 92, snack.sleeps()) + put(120, 113, snack.apple(), { size: 0.55, turn: -6 }),
  strawberry: shadow + put(120, 224, lightWith.strawberry(), { size: 1.1 }) + hearts,
  boba: shadow + put(64, 224, lightWith.boba(TEA.MATCHA), { size: 0.66 }) + put(178, 224, capyWith.boba(TEA.MILK), { size: 0.62 }),
  hotpot: dinner(lightSits({ ...behindTable, look: HAPPY, eats: true }), roonSits({ ...behindTable, eats: true, hasTail: false }), snack.hotpot(), eatsHotpot(PAW.LIGHT)),
  bbq: dinner(lightSits({ ...behindTable, look: HAPPY, eats: true }), capySits(behindTable), snack.grill(), turnsMeat(PAW.LIGHT)),
  diary: shadow + put(100, 224, lightWith.diary(), { size: 1.05 }) + put(208, 226, capySits(), { size: 0.32 }),
  moon: night + shadow + put(68, 224, animal.lightFromBehind(), { size: 0.56 }) + put(172, 224, animal.capyFromBehind(), { size: 0.54 }),
  letter: shadow + put(120, 224, lightWith.letter(), { size: 1.04 }) + hearts,
});

// ---------- the raccoon ----------

littles('raccoon', [
  face(() => roonHead(), 0.57), food(snack.pear, 1.95, 68), face(() => roonHead(HAPPY), 0.57), food(matcha, 1.35, 80), whole(roonWith.pear, 0.47, 50), food(snack.strawberry, 2.05, 60),
  whole(roonNaps, 0.47, 64), food(snack.matchaIceCream, 1.5, 65, 10), face(() => roonHead(ASLEEP), 0.57), food(snack.potatoDog, 1.38, 57, 14), food(snack.blueCandy, 1.6, 64, -14), food(mango, 1.35, 80),
]);
save('raccoon-face', 132, 108, bold(1.5, () => put(66, 60, roonHead(), { size: 0.62 })));
save('raccoon-button', 132, 108, bold(1.5, () => put(66, 60, roonHead(HAPPY), { size: 0.62 })));
save('raccoon-snack', 56, 56, bold(1.3, () => put(28, 31, snack.pear(), { size: 0.88 })));
save('raccoon-asleep', 132, 116, bold(1.5, () => put(66, 64, roonHead(ASLEEP), { size: 0.62 })));
save('raccoon-awake', 132, 116, bold(1.5, () => put(66, 64, roonHead(HAPPY), { size: 0.62 })));
save('raccoon-pile', 44, 32, pile('#e9c671', [[22, 12], [31, 17], [16, 20], [26, 24]]));
garland('raccoon', '#4b5b66', '#a9bcc8', [() => roonFlat(), () => smallNap(roonNaps), () => roonFlat(HAPPY), () => roonFlat(ASLEEP), () => roonFlat(), () => smallNap(roonNaps)], [snack.pear, snack.star, snack.strawberry, snack.pear, snack.heart, snack.blueCandy]);
save('raccoon-corner-br', 200, 200, put(79, 194, roonWith.pear(), { size: 0.74 }));
save('raccoon-corner-tl', 200, 200, corner('#7d93a1', [snack.pear, snack.star, snack.strawberry, snack.blueCandy, snack.heart, snack.pear]));
save('raccoon-row', 330, 100, bold(1.3, () => put(58, 94, roonFlat(), { size: 0.52 }) + put(219, 94, roonNaps(), { size: 0.52 }) + put(308, 80, snack.pear(), { size: 0.55 })));
save('raccoon-row-2', 330, 100, snackRow([matcha, snack.strawberry, snack.potatoDog, snack.blueCandy, snack.matchaIceCream]));
floating('raccoon', [snack.pear(), put(0, 0, roonHead(HAPPY), { size: 0.5 }), snack.strawberry(), matcha(), put(0, 0, roonHead(ASLEEP), { size: 0.5 }), snack.matchaIceCream(), snack.heart(), snack.potatoDog(), snack.melonIce(), blueBoba(), snack.fishCake(), snack.cheeseDog()], [snack.star(), snack.pear(), snack.blueCandy()]);
scenes('raccoon', {
  pear: shadow + put(95, 224, roonWith.pear(), { size: 0.9 }) + put(196, 52, snack.star(), { size: 0.8, turn: 10 }) + put(222, 88, snack.star(), { size: 0.55, turn: -10 }),
  nap: shadow + breathes(put(122, 224, roonNaps(), { size: 0.88 })) + put(176, 92, snack.sleeps()),
  sweets: shadow + put(92, 224, roonWith.lollipop(), { size: 0.86 }) + put(200, 226, lightWith.strawberry(), { size: 0.4 }),
  boba: shadow + put(60, 224, roonWith.boba(TEA.MATCHA, { hasTail: false }), { size: 0.58 }) + put(178, 224, capyWith.boba(TEA.THAI), { size: 0.6 }),
  hotpot: dinner(capySits(behindTable), roonSits({ ...behindTable, eats: true, hasTail: false }), snack.hotpot(), eatsHotpot(PAW.CAPY)),
  bbq: dinner(lightSits(behindTable), roonSits({ ...behindTable, look: HAPPY, eats: true, hasTail: false }), snack.grill(), turnsMeat(PAW.LIGHT) + eatsWrap(PAW.ROON)),
  diary: shadow + put(95, 224, roonWith.diary(), { size: 0.9 }) + put(208, 66, snack.heart(), { size: 0.7, turn: 12 }),
  moon: night + shadow + put(70, 224, animal.roon.fromBehind(), { size: 0.62 }) + put(178, 224, animal.capyFromBehind(), { size: 0.5 }),
  letter: shadow + put(95, 224, roonWith.letter(), { size: 0.9 }) + put(194, 48, snack.heart(), { size: 0.8, turn: 12 }) + put(222, 88, snack.heart(), { size: 0.55, turn: -14 }),
});

// ---------- the red panda ----------

littles('red-panda', [
  face(() => pandaHead(), 0.57), food(snack.peach, 1.95, 70), face(() => pandaHead(HAPPY), 0.57), food(thaiTea, 1.35, 80), whole(pandaWith.peach, 0.47, 50), food(snack.strawberry, 2.05, 60),
  whole(pandaNaps, 0.47, 64), food(snack.bamboo, 1.5, 64, 10), face(() => pandaHead(ASLEEP), 0.57), food(snack.iceCream, 1.42, 62, 10), food(snack.cornDog, 1.38, 57, 14), food(pinkBoba, 1.35, 80),
]);
save('red-panda-face', 132, 108, bold(1.5, () => put(66, 60, pandaHead(), { size: 0.62 })));
save('red-panda-button', 132, 108, bold(1.5, () => put(66, 60, pandaHead(HAPPY), { size: 0.62 })));
save('red-panda-snack', 56, 56, bold(1.3, () => put(28, 31, snack.peach(), { size: 0.86 })));
save('red-panda-asleep', 132, 116, bold(1.5, () => put(66, 64, pandaHead(ASLEEP), { size: 0.62 })));
save('red-panda-awake', 132, 116, bold(1.5, () => put(66, 64, pandaHead(HAPPY), { size: 0.62 })));
save('red-panda-pile', 44, 32, pile('#fbb9a0', []));
garland('red-panda', '#5f7f42', '#b5cf86', [() => pandaFlat(), () => smallNap(pandaNaps), () => pandaFlat(HAPPY), () => pandaFlat(ASLEEP), () => pandaFlat(), () => smallNap(pandaNaps)], [snack.peach, snack.star, snack.strawberry, snack.peach, snack.heart, snack.candy]);
save('red-panda-corner-br', 200, 200, put(79, 194, pandaWith.peach(), { size: 0.74 }));
save('red-panda-corner-tl', 200, 200, corner('#7f9c5c', [snack.peach, snack.star, snack.strawberry, snack.candy, snack.heart, snack.peach]));
save('red-panda-row', 330, 100, bold(1.3, () => put(58, 94, pandaFlat(), { size: 0.52 }) + put(219, 94, pandaNaps(), { size: 0.52 }) + put(308, 80, snack.peach(), { size: 0.55 })));
save('red-panda-row-2', 330, 100, snackRow([thaiTea, snack.strawberry, snack.cornDog, snack.candy, snack.iceCream]));
floating('red-panda', [snack.peach(), put(0, 0, pandaHead(HAPPY), { size: 0.5 }), snack.strawberry(), thaiTea(), put(0, 0, pandaHead(ASLEEP), { size: 0.5 }), snack.iceCream(), snack.heart(), snack.cornDog(), snack.bamboo(), pinkBoba(), snack.dumpling(), snack.chicken()], [snack.star(), snack.peach(), snack.candy()]);
scenes('red-panda', {
  peach: shadow + put(95, 224, pandaWith.peach(), { size: 0.9 }) + put(196, 52, snack.star(), { size: 0.8, turn: 10 }) + put(222, 88, snack.star(), { size: 0.55, turn: -10 }),
  nap: shadow + breathes(put(122, 224, pandaNaps(), { size: 0.88 })) + put(176, 92, snack.sleeps()),
  bamboo: shadow + put(95, 224, pandaWith.bamboo(), { size: 0.9 }) + put(206, 66, snack.heart(), { size: 0.7, turn: 12 }),
  boba: shadow + put(60, 224, pandaWith.boba(TEA.THAI, { hasTail: false }), { size: 0.58 }) + put(178, 224, roonWith.boba(TEA.MATCHA, { hasTail: false }), { size: 0.58 }),
  hotpot: dinner(lightSits({ ...behindTable, look: HAPPY, eats: true }), pandaSits({ ...behindTable, eats: true, hasTail: false }), snack.hotpot(), eatsHotpot(PAW.LIGHT)),
  bbq: dinner(capySits(behindTable), pandaSits({ ...behindTable, look: HAPPY, eats: true, hasTail: false }), snack.grill(), turnsMeat(PAW.CAPY) + eatsWrap(PAW.RED_PANDA)),
  diary: shadow + put(95, 224, pandaWith.diary(), { size: 0.9 }) + put(208, 66, snack.heart(), { size: 0.7, turn: 12 }),
  moon: night + shadow + put(108, 224, animal.redPanda.fromBehind(), { size: 0.7 }),
  letter: shadow + put(95, 224, pandaWith.letter(), { size: 0.9 }) + put(194, 48, snack.heart(), { size: 0.8, turn: 12 }) + put(222, 88, snack.heart(), { size: 0.55, turn: -14 }),
});
