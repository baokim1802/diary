// Draws the pictures of the animal themes into app/. Run it again after you change a drawing.
//   node scripts/make-animals.js
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as animal from './animal-parts.js';
import { EYES, PAW } from './animal-parts.js';
import { bold, oval, picture, put, rod, shape, spot, straight, stroke } from './pencil.js';
import * as plant from './plants.js';
import * as snack from './snacks.js';
import { TEA } from './snacks.js';

const APP = fileURLToPath(new URL('../app/', import.meta.url));
const { ASLEEP, HAPPY } = EYES;
const { capyHead, capySits, capyFlat, capyHangs, capyLies, lightHead, lightSits, lightFlat } = animal;
const { head: roonHead, sits: roonSits, naps: roonNaps, flat: roonFlat } = animal.roon;
const { head: pandaHead, sits: pandaSits, naps: pandaNaps, flat: pandaFlat } = animal.redPanda;
const save = (name, width, height, art, options) => writeFileSync(join(APP, `${name}.svg`), picture(width, height, art, options));

// ---------- animals with something in their paws ----------

const held = (art, y, size = 1) => put(0, y, art, { size });
const capyWith = { apple: () => capySits({ holds: held(snack.apple(), -40), half: 27 }), boba: (tea) => capySits({ holds: held(snack.boba(tea), -34, 0.9), half: 18 }), letter: () => capySits({ holds: held(snack.letter(), -38), half: 32 }), diary: () => capySits({ holds: held(snack.diary(), -36), half: 38 }), cactus: () => capySits({ holds: held(plant.roundCactus(), -10, 0.8), half: 19 }) };
const lightWith = { strawberry: () => lightSits({ holds: held(snack.strawberry(), -46, 1.05), half: 21 }), boba: (tea) => lightSits({ holds: held(snack.boba(tea), -44), half: 19, look: HAPPY }), diary: () => lightSits({ holds: held(snack.diary(), -44), half: 38, look: HAPPY }) };
const roonWith = {
  pear: () => roonSits({ holds: held(snack.pear(), -46), half: 27 }), boba: (tea, options) => roonSits({ holds: held(snack.boba(tea), -36), half: 19, ...options }), letter: () => roonSits({ holds: held(snack.letter(), -44), half: 32, look: HAPPY }),
  diary: () => roonSits({ holds: held(snack.diary(), -44), half: 38 }), lollipop: () => roonSits({ holds: held(snack.yellowLollipop(), -50), half: 12, look: HAPPY }), cactus: () => roonSits({ holds: held(plant.bunnyCactus(), -18, 0.72), half: 18, look: HAPPY }),
};

const pandaWith = {
  peach: () => pandaSits({ holds: held(snack.peach(), -46), half: 28 }), bamboo: () => pandaSits({ holds: held(snack.bamboo(), -46, 1.15), half: 14, look: HAPPY, eats: true }), boba: (tea, options) => pandaSits({ holds: held(snack.boba(tea), -36), half: 19, ...options }),
  letter: () => pandaSits({ holds: held(snack.letter(), -44), half: 32, look: HAPPY }), diary: () => pandaSits({ holds: held(snack.diary(), -44), half: 38 }), cactus: () => pandaSits({ holds: held(plant.sunCactus(), -18, 0.78), half: 18, look: HAPPY }),
};

// ---------- things in the scenes ----------

const shadow = spot(120, 224, 108, 10, '#6b4a3c26');
const breathes = (art) => `<g class="breath">${art}</g>`;
const steams = put(116, 162, `<g class="steam">${snack.steam()}</g>`, { size: 0.55 });
const night = put(120, 54, snack.moon()) + [[28, 44, 0.6], [52, 92, 0.4], [212, 38, 0.55], [196, 88, 0.42], [66, 18, 0.35]].map(([x, y, size]) => put(x, y, snack.star(), { size })).join('');
const hearts = put(26, 62, snack.heart(), { size: 0.65, turn: -14 }) + put(214, 44, snack.heart(), { size: 0.8, turn: 12 });

/** Plants in a scene: [the plant, x, y, size] for each, the ones in the back first. */
const grow = (list) => list.map(([draw, x, y, size]) => put(x, y, draw(), { size })).join('');
/** Four plants on a shelf on the wall. */
const shelf = (plants) => grow(plants.map((draw, i) => [draw, 36 + i * 56, 51, 0.56])) + shape('M8 50H232V57H8Z', '#cfa273', 3);

/** Two friends behind a table, below a shelf with plants. Both look at what cooks in the middle. */
function dinner(left, right, cooks, paws, plants) {
  const table = shape('M4 222H236V234H4Z', '#cfa273', 3) + shape('M14 184H226L236 222H4Z', '#e8c49a', 3) + stroke('M24 206H60M184 210H222', '#cfa273', 2);
  return shelf(plants) + put(58, 196, left, { size: 0.59 }) + put(177, 196, right, { size: 0.59 }) + table + put(116, 189, cooks, { size: 0.45 }) + steams + paws;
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
const potted = (draw, size = 1.35) => () => put(64, 122, draw(), { size });

/** The horizontal line in a page: a string with only snacks, which hang from its low and its high parts. */
function vine(look, line, light, snacks) {
  const string = 'M0 6Q30 10 60 6T120 6T180 6T240 6T300 6T360 6';
  save(`vine-${look}`, 360, 24, bold(1.5, () => snacks.map((draw, i) => put(60 * i + 30, i % 2 ? 11 : 15, draw(), { size: 0.27 })).join('')) + straight(string, line, 3.4) + straight(string, light, 1.4));
}

/** Animals and plants on a string, with snacks that hang from it. The left and right ends fit together. */
function garland(look, line, light, animals, snacks, plants) {
  const string = 'M0 30Q30 34 60 30T120 30T180 30T240 30T300 30T360 30T420 30T480 30T540 30T600 30T660 30T720 30';
  const step = 720 / animals.length;
  vine(look, line, light, snacks);
  save(`${look}-garland`, 720, 46, bold(1.5, () => snacks.map((draw, i) => put(step * (i + 1) - 14, 37, draw(), { size: 0.27 })).join('')) + straight(string, line, 3.4) + straight(string, light, 1.4)
    + bold(1.5, () => animals.map((draw, i) => put(step * i + step / 2, 31, draw(), { size: 0.2, flip: i % 2 === 1 }) + put(step * i + (i ? 0 : 14), 31, plants[i](), { size: 0.27 })).join('')));
}
/** Small things all over the page, far apart. They stay away from the edges, because the picture repeats. */
function floating(look, near, far, plants) {
  const at = (width, spots, list, size) => spots.map(([x, y, turn], i) => put(x * width, y * 680, list[i % list.length], { size, turn })).join('');
  save(`${look}-scatter`, 1480, 680, at(1480, [[0.06, 0.1, -14], [0.2, 0.42, 16], [0.31, 0.12, 20], [0.4, 0.74, -10], [0.52, 0.32, 12], [0.6, 0.87, 18], [0.69, 0.1, -20], [0.77, 0.56, 8], [0.88, 0.26, -12], [0.94, 0.8, 14], [0.12, 0.82, 10], [0.28, 0.93, -18]], near, 0.6)
    + at(1480, [[0.13, 0.22, 10], [0.25, 0.68, -12], [0.36, 0.4, 8], [0.45, 0.13, -10], [0.5, 0.57, 14], [0.58, 0.62, -8], [0.64, 0.33, 10], [0.71, 0.8, -12], [0.82, 0.1, 12], [0.85, 0.7, -10], [0.95, 0.5, 8], [0.05, 0.56, -8]], plants, 0.6));
  save(`${look}-rain`, 760, 680, at(760, [[0.1, 0.24, 20], [0.3, 0.62, -30], [0.48, 0.08, 40], [0.62, 0.46, -10], [0.8, 0.78, 26], [0.92, 0.3, -24]], far, 0.42));
}
const scenes = (look, list) => Object.entries(list).forEach(([name, art]) => save(`${look}-scene-${name}`, 240, 240, art, { moves: true }));
/** Two strings across a corner, with snacks on them. */
const corner = (line, [first, second, third, fourth, fifth, sixth]) => bold(1.3, () => stroke('M0 176C60 150 150 70 178 0M0 84C36 70 70 38 84 0', line, 3)
  + put(20, 90, first(), { size: 0.62 }) + put(68, 48, second(), { size: 0.62, turn: -12 }) + put(24, 178, third(), { size: 0.72 }) + put(76, 142, fourth(), { size: 0.72, turn: -8 }) + put(128, 96, fifth(), { size: 0.72, turn: -10 }) + put(166, 44, sixth(), { size: 0.72, turn: -14 }));
/** A nap on the string: a little smaller, so that the ears are not cut off. */
const smallNap = (naps) => put(0, 0, naps(), { size: 0.9 });
/** One piece of the cactus that grows for each year in the garden. The pieces stand on each other. */
const cactusPiece = (fill) => oval(22, 16, 20, 15, fill, 3) + spot(13, 9, 5, 2.6, '#ffffff99') + stroke('M12 17v5M22 13v5M32 17v5', '#fffaf3', 2.6);
/** A plant with its middle at 0,0, to put it where a snack can be. */
const middle = (draw) => () => put(0, 38, draw());
const hanging = () => put(0, -14, plant.stringOfPearls(), { size: 0.95 });
const somePlants = [plant.roundCactus, plant.echeveria, plant.tallCactus, plant.livingStones, plant.bunnyCactus, plant.aloe, plant.moonCactus, plant.jade, plant.smallGarden, plant.zebra, plant.sunCactus, plant.pinkEcheveria].map((draw) => middle(draw)());
const milkTea = () => snack.boba(TEA.MILK);
const matcha = () => snack.boba(TEA.MATCHA);
const pinkBoba = () => snack.boba(TEA.STRAWBERRY);
const thaiTea = () => snack.boba(TEA.THAI);
const blueBoba = () => snack.boba(TEA.SEA);
const snackRow = (list) => bold(1.3, () => list.map((draw, i) => put(32 + i * 66, 54, draw(), { size: 0.82 })).join(''));

// ---------- Capy and the light capybara ----------

littles('capybara', [
  face(capyHead, 0.7, 74), food(snack.apple, 1.95, 72), whole(capyFlat, 0.45), food(milkTea, 1.35, 80), whole(capyWith.apple, 0.55), whole(() => capyLies({ hugs: snack.apple() }), 0.5),
  whole(() => capyLies(), 0.5), potted(plant.tallCactus, 1.22), face(() => lightHead(HAPPY), 0.78), food(plant.rosette, 1.9, 64), potted(plant.roundCactus), potted(plant.aloe, 1.42),
]);
save('capybara-face', 120, 100, bold(1.5, () => put(60, 58, capyHead(), { size: 0.56 })));
save('capybara-button', 120, 100, bold(1.5, () => put(60, 58, capyHead(), { size: 0.56 })));
save('capybara-snack', 56, 56, bold(1.3, () => put(28, 32, snack.apple(), { size: 0.88 })));
save('capybara-asleep', 120, 110, bold(1.5, () => put(60, 88, capyFlat(), { size: 0.43 })));
save('capybara-awake', 120, 110, bold(1.5, () => put(60, 63, capyHead(), { size: 0.62 })));
save('capybara-cactus', 44, 32, cactusPiece('#8fbf7f'));
garland('capybara', '#8a6242', '#d9b58c', [capyFlat, () => lightFlat(), capyHangs, () => lightFlat(HAPPY), capyFlat, () => lightFlat(ASLEEP)], [snack.apple, snack.star, snack.strawberry, snack.apple, snack.heart, snack.candy], [plant.roundCactus, plant.aloe, plant.tallCactus, plant.echeveria, plant.moonCactus, plant.jade]);
save('capybara-corner-br', 200, 200, put(88, 194, capyWith.apple(), { size: 0.76 }) + put(172, 196, plant.roundCactus(), { size: 0.86 }));
save('capybara-corner-tl', 200, 200, corner('#a87a52', [snack.apple, plant.rosette, plant.pinkRosette, snack.strawberry, hanging, snack.apple]));
save('capybara-row', 330, 100, bold(1.3, () => put(78, 96, capyFlat(), { size: 0.57 }) + put(218, 96, lightFlat(HAPPY), { size: 0.45 }) + put(304, 96, plant.roundCactus(), { size: 0.85 })));
save('capybara-row-2', 330, 100, snackRow([middle(plant.tallCactus), milkTea, middle(plant.echeveria), snack.strawberry, middle(plant.moonCactus)]));
floating('capybara', [snack.apple(), put(0, 0, capyHead(), { size: 0.5 }), snack.strawberry(), milkTea(), put(0, 0, lightHead(HAPPY), { size: 0.55 }), snack.iceCream(), snack.heart(), snack.cornDog(), snack.chicken(), pinkBoba(), snack.dumpling(), snack.greenApple()], [snack.star(), plant.rosette(), snack.apple(), middle(plant.roundCactus)(), snack.candy(), plant.pinkRosette()], somePlants);
scenes('capybara', {
  garden: shadow + grow([[plant.tallCactus, 36, 214, 1.2], [plant.jade, 204, 212, 1.1], [plant.bunnyCactus, 172, 214, 1.2]]) + put(110, 224, capyWith.cactus(), { size: 0.78 }) + grow([[plant.moonCactus, 22, 230, 0.75], [plant.smallGarden, 202, 230, 0.95]]),
  apple: shadow + grow([[plant.tallCactus, 200, 214, 1.3]]) + put(90, 224, capyWith.apple(), { size: 0.88 }) + put(184, 226, lightWith.strawberry(), { size: 0.34 }) + grow([[plant.roundCactus, 222, 230, 0.68]]),
  stack: shadow + breathes(put(120, 224, lightFlat(ASLEEP), { size: 0.86 }) + put(120, 126, capyFlat(), { size: 0.6 })) + grow([[plant.aloe, 24, 230, 0.75], [plant.echeveria, 214, 230, 0.8]]),
  boba: shadow + grow([[plant.tallCactus, 120, 200, 1.3]]) + put(64, 224, capyWith.boba(TEA.STRAWBERRY), { size: 0.62 }) + put(176, 224, lightWith.boba(TEA.MANGO), { size: 0.66 }) + grow([[plant.moonCactus, 16, 232, 0.6], [plant.echeveria, 120, 233, 0.62], [plant.roundCactus, 223, 232, 0.6]]),
  hotpot: dinner(capySits(behindTable), lightSits({ ...behindTable, look: HAPPY, eats: true }), snack.hotpot(), eatsHotpot(PAW.CAPY), [plant.roundCactus, plant.aloe, plant.moonCactus, plant.echeveria]),
  bbq: dinner(capySits(behindTable), roonSits({ ...behindTable, look: HAPPY, eats: true, hasTail: false }), snack.grill(), turnsMeat(PAW.CAPY) + eatsWrap(PAW.ROON), [plant.jade, plant.bunnyCactus, plant.livingStones, plant.sunCactus]),
  diary: shadow + grow([[plant.bunnyCactus, 198, 214, 1.3]]) + put(90, 224, capyWith.diary(), { size: 0.88 }) + put(184, 226, lightSits({ look: HAPPY }), { size: 0.34 }) + grow([[plant.echeveria, 222, 230, 0.68]]),
  strawberry: shadow + put(120, 224, lightWith.strawberry(), { size: 1.02 }) + hearts + grow([[plant.moonCactus, 24, 230, 0.8], [plant.roundCactus, 214, 230, 0.8]]),
  reading: shadow + grow([[plant.tallCactus, 201, 212, 1.3]]) + put(96, 224, lightWith.diary(), { size: 0.96 }) + put(188, 226, capySits(), { size: 0.32 }) + grow([[plant.zebra, 222, 230, 0.66]]),
  moon: night + shadow + put(74, 224, animal.capyFromBehind(), { size: 0.56 }) + put(174, 224, animal.lightFromBehind(), { size: 0.52 }) + grow([[plant.tallCactus, 22, 232, 0.72], [plant.roundCactus, 124, 233, 0.6], [plant.bunnyCactus, 218, 232, 0.68]]),
  letter: shadow + put(120, 224, capyWith.letter(), { size: 0.86 }) + hearts + grow([[plant.roundCactus, 24, 230, 0.8], [plant.pinkEcheveria, 214, 230, 0.8]]),
});

// ---------- Roony, the raccoon ----------

littles('raccoon', [
  face(() => roonHead(), 0.57), food(snack.pear, 1.95, 68), face(() => roonHead(HAPPY), 0.57), food(matcha, 1.35, 80), whole(roonWith.pear, 0.47, 50), food(snack.strawberry, 2.05, 60),
  whole(roonNaps, 0.47, 64), potted(plant.bunnyCactus, 1.24), face(() => roonHead(ASLEEP), 0.57), food(plant.pinkRosette, 1.9, 64), potted(plant.moonCactus), potted(plant.jade, 1.42),
]);
save('raccoon-face', 132, 108, bold(1.5, () => put(66, 60, roonHead(), { size: 0.62 })));
save('raccoon-button', 132, 108, bold(1.5, () => put(66, 60, roonHead(HAPPY), { size: 0.62 })));
save('raccoon-snack', 56, 56, bold(1.3, () => put(28, 31, snack.pear(), { size: 0.88 })));
save('raccoon-asleep', 132, 116, bold(1.5, () => put(66, 64, roonHead(ASLEEP), { size: 0.62 })));
save('raccoon-awake', 132, 116, bold(1.5, () => put(66, 64, roonHead(HAPPY), { size: 0.62 })));
save('raccoon-cactus', 44, 32, cactusPiece('#6fa57c'));
garland('raccoon', '#4b5b66', '#a9bcc8', [() => roonFlat(), () => smallNap(roonNaps), () => roonFlat(HAPPY), () => roonFlat(ASLEEP), () => roonFlat(), () => smallNap(roonNaps)], [snack.pear, snack.star, snack.strawberry, snack.pear, snack.heart, snack.blueCandy], [plant.moonCactus, plant.pinkEcheveria, plant.bunnyCactus, plant.jade, plant.roundCactus, plant.zebra]);
save('raccoon-corner-br', 200, 200, put(79, 194, roonWith.pear(), { size: 0.74 }) + put(172, 197, plant.bunnyCactus(), { size: 0.8 }));
save('raccoon-corner-tl', 200, 200, corner('#7d93a1', [snack.pear, plant.pinkRosette, plant.rosette, snack.strawberry, hanging, snack.pear]));
save('raccoon-row', 330, 100, bold(1.3, () => put(58, 94, roonFlat(), { size: 0.52 }) + put(219, 94, roonNaps(), { size: 0.52 }) + put(307, 95, plant.moonCactus(), { size: 0.8 })));
save('raccoon-row-2', 330, 100, snackRow([middle(plant.bunnyCactus), matcha, middle(plant.pinkEcheveria), snack.strawberry, middle(plant.roundCactus)]));
floating('raccoon', [snack.pear(), put(0, 0, roonHead(HAPPY), { size: 0.5 }), snack.strawberry(), matcha(), put(0, 0, roonHead(ASLEEP), { size: 0.5 }), snack.matchaIceCream(), snack.heart(), snack.potatoDog(), snack.melonIce(), blueBoba(), snack.fishCake(), snack.cheeseDog()], [snack.star(), plant.pinkRosette(), snack.pear(), middle(plant.moonCactus)(), snack.blueCandy(), plant.rosette()], somePlants);
scenes('raccoon', {
  garden: shadow + grow([[plant.tallCactus, 36, 214, 1.2], [plant.jade, 206, 212, 1.1], [plant.roundCactus, 176, 200, 1.2]]) + put(112, 224, roonWith.cactus(), { size: 0.74 }) + grow([[plant.moonCactus, 22, 230, 0.75], [plant.smallGarden, 204, 230, 0.95]]),
  pear: shadow + put(95, 224, roonWith.pear(), { size: 0.9 }) + put(196, 52, snack.star(), { size: 0.8, turn: 10 }) + put(222, 88, snack.star(), { size: 0.55, turn: -10 }) + grow([[plant.moonCactus, 212, 231, 0.85]]),
  nap: shadow + breathes(put(122, 224, roonNaps(), { size: 0.88 })) + put(176, 92, snack.sleeps()) + grow([[plant.roundCactus, 86, 98, 0.5], [plant.livingStones, 206, 233, 0.8]]),
  sweets: shadow + grow([[plant.tallCactus, 200, 200, 1.35]]) + put(92, 224, roonWith.lollipop(), { size: 0.86 }) + put(200, 226, lightWith.strawberry(), { size: 0.4 }),
  boba: shadow + grow([[plant.tallCactus, 118, 200, 1.3]]) + put(60, 224, roonWith.boba(TEA.MATCHA, { hasTail: false }), { size: 0.58 }) + put(178, 224, capyWith.boba(TEA.THAI), { size: 0.6 }) + grow([[plant.roundCactus, 16, 232, 0.6], [plant.pinkEcheveria, 118, 233, 0.62], [plant.bunnyCactus, 224, 232, 0.58]]),
  hotpot: dinner(capySits(behindTable), roonSits({ ...behindTable, eats: true, hasTail: false }), snack.hotpot(), eatsHotpot(PAW.CAPY), [plant.roundCactus, plant.aloe, plant.moonCactus, plant.echeveria]),
  bbq: dinner(lightSits(behindTable), roonSits({ ...behindTable, look: HAPPY, eats: true, hasTail: false }), snack.grill(), turnsMeat(PAW.LIGHT) + eatsWrap(PAW.ROON), [plant.jade, plant.bunnyCactus, plant.livingStones, plant.sunCactus]),
  diary: shadow + put(95, 224, roonWith.diary(), { size: 0.9 }) + put(208, 66, snack.heart(), { size: 0.7, turn: 12 }) + grow([[plant.echeveria, 212, 231, 0.85]]),
  moon: night + shadow + put(70, 224, animal.roon.fromBehind(), { size: 0.62 }) + put(178, 224, animal.capyFromBehind(), { size: 0.5 }) + grow([[plant.tallCactus, 20, 232, 0.66], [plant.bunnyCactus, 222, 232, 0.68]]),
  letter: shadow + put(95, 224, roonWith.letter(), { size: 0.9 }) + put(194, 48, snack.heart(), { size: 0.8, turn: 12 }) + put(222, 88, snack.heart(), { size: 0.55, turn: -14 }) + grow([[plant.roundCactus, 212, 231, 0.85]]),
});

// ---------- Red, the red panda ----------

littles('red-panda', [
  face(() => pandaHead(), 0.57), food(snack.peach, 1.95, 70), face(() => pandaHead(HAPPY), 0.57), food(thaiTea, 1.35, 80), whole(pandaWith.peach, 0.47, 50), food(snack.strawberry, 2.05, 60),
  whole(pandaNaps, 0.47, 64), food(snack.bamboo, 1.5, 64, 10), face(() => pandaHead(ASLEEP), 0.57), food(plant.rosette, 1.9, 64), potted(plant.sunCactus), potted(plant.zebra, 1.6),
]);
save('red-panda-face', 132, 108, bold(1.5, () => put(66, 60, pandaHead(), { size: 0.62 })));
save('red-panda-button', 132, 108, bold(1.5, () => put(66, 60, pandaHead(HAPPY), { size: 0.62 })));
save('red-panda-snack', 56, 56, bold(1.3, () => put(28, 31, snack.peach(), { size: 0.86 })));
save('red-panda-asleep', 132, 116, bold(1.5, () => put(66, 64, pandaHead(ASLEEP), { size: 0.62 })));
save('red-panda-awake', 132, 116, bold(1.5, () => put(66, 64, pandaHead(HAPPY), { size: 0.62 })));
save('red-panda-cactus', 44, 32, cactusPiece('#b4cf7c'));
garland('red-panda', '#5f7f42', '#b5cf86', [() => pandaFlat(), () => smallNap(pandaNaps), () => pandaFlat(HAPPY), () => pandaFlat(ASLEEP), () => pandaFlat(), () => smallNap(pandaNaps)], [snack.peach, snack.star, snack.strawberry, snack.peach, snack.heart, snack.candy], [plant.sunCactus, plant.zebra, plant.tallCactus, plant.echeveria, plant.bunnyCactus, plant.aloe]);
save('red-panda-corner-br', 200, 200, put(79, 194, pandaWith.peach(), { size: 0.74 }) + put(172, 197, plant.sunCactus(), { size: 0.86 }));
save('red-panda-corner-tl', 200, 200, corner('#7f9c5c', [snack.peach, plant.rosette, plant.pinkRosette, snack.strawberry, hanging, snack.peach]));
save('red-panda-row', 330, 100, bold(1.3, () => put(58, 94, pandaFlat(), { size: 0.52 }) + put(219, 94, pandaNaps(), { size: 0.52 }) + put(307, 95, plant.sunCactus(), { size: 0.8 })));
save('red-panda-row-2', 330, 100, snackRow([middle(plant.roundCactus), thaiTea, middle(plant.zebra), snack.strawberry, middle(plant.tallCactus)]));
floating('red-panda', [snack.peach(), put(0, 0, pandaHead(HAPPY), { size: 0.5 }), snack.strawberry(), thaiTea(), put(0, 0, pandaHead(ASLEEP), { size: 0.5 }), snack.iceCream(), snack.heart(), snack.cornDog(), snack.bamboo(), pinkBoba(), snack.dumpling(), snack.chicken()], [snack.star(), plant.rosette(), snack.peach(), middle(plant.sunCactus)(), snack.candy(), plant.pinkRosette()], somePlants);
scenes('red-panda', {
  garden: shadow + grow([[plant.tallCactus, 36, 214, 1.2], [plant.jade, 206, 212, 1.1], [plant.bunnyCactus, 176, 204, 1.2]]) + put(112, 224, pandaWith.cactus(), { size: 0.74 }) + grow([[plant.roundCactus, 22, 230, 0.75], [plant.smallGarden, 204, 230, 0.95]]),
  peach: shadow + put(95, 224, pandaWith.peach(), { size: 0.9 }) + put(196, 52, snack.star(), { size: 0.8, turn: 10 }) + put(222, 88, snack.star(), { size: 0.55, turn: -10 }) + grow([[plant.roundCactus, 212, 231, 0.85]]),
  nap: shadow + breathes(put(122, 224, pandaNaps(), { size: 0.88 })) + put(176, 92, snack.sleeps()) + grow([[plant.sunCactus, 86, 98, 0.5], [plant.livingStones, 206, 233, 0.8]]),
  bamboo: shadow + put(95, 224, pandaWith.bamboo(), { size: 0.9 }) + put(206, 66, snack.heart(), { size: 0.7, turn: 12 }) + grow([[plant.zebra, 212, 231, 0.9]]),
  boba: shadow + grow([[plant.tallCactus, 118, 200, 1.3]]) + put(60, 224, pandaWith.boba(TEA.THAI, { hasTail: false }), { size: 0.58 }) + put(178, 224, roonWith.boba(TEA.MATCHA, { hasTail: false }), { size: 0.58 }) + grow([[plant.sunCactus, 16, 232, 0.6], [plant.echeveria, 119, 233, 0.62], [plant.roundCactus, 223, 232, 0.6]]),
  hotpot: dinner(lightSits({ ...behindTable, look: HAPPY, eats: true }), pandaSits({ ...behindTable, eats: true, hasTail: false }), snack.hotpot(), eatsHotpot(PAW.LIGHT), [plant.roundCactus, plant.aloe, plant.moonCactus, plant.echeveria]),
  bbq: dinner(capySits(behindTable), pandaSits({ ...behindTable, look: HAPPY, eats: true, hasTail: false }), snack.grill(), turnsMeat(PAW.CAPY) + eatsWrap(PAW.RED_PANDA), [plant.jade, plant.bunnyCactus, plant.livingStones, plant.sunCactus]),
  diary: shadow + put(95, 224, pandaWith.diary(), { size: 0.9 }) + put(208, 66, snack.heart(), { size: 0.7, turn: 12 }) + grow([[plant.bunnyCactus, 212, 231, 0.82]]),
  moon: night + shadow + put(108, 224, animal.redPanda.fromBehind(), { size: 0.7 }) + grow([[plant.tallCactus, 26, 231, 0.9], [plant.roundCactus, 212, 231, 0.85]]),
  letter: shadow + put(95, 224, pandaWith.letter(), { size: 0.9 }) + put(194, 48, snack.heart(), { size: 0.8, turn: 12 }) + put(222, 88, snack.heart(), { size: 0.55, turn: -14 }) + grow([[plant.echeveria, 212, 231, 0.85]]),
});
