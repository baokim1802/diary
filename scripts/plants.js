// The cactus and succulents that every animal theme can use. A plant in a pot stands on 0,0 and is about 75 high.
import { CREAM, LINE, NO_FILL, both, insideOval, oval, paint, put, rod, shape, shine, spot, stroke } from './pencil.js';

const GREEN = '#8fbf7f';
const DEEP = '#6fa57c';
const LIME = '#b4cf7c';
const MINT = '#a9d3bd';
const RIB = '#4f8260';
const PINK = '#f59aa6';
const CORAL = '#f0776b';
const YELLOW = '#fcc457';
const SOIL = '#8a6048';
const PEBBLE = '#e8d3b8';

const POT = { CLAY: '#e39a6f', CREAM: '#fff1da', BLUE: '#9cc9da', PINK: '#f8bcc0', YELLOW: '#fbd583' };

// ---------- pots and small parts ----------

const pot = (fill) => shape('M-18 -21L-13 -1Q-12 0 -10 0H10Q12 0 13 -1L18 -21Z', fill) + stroke('M-10 -13L-8 -6', '#ffffff99', 3) + shape('M-22 -29H22V-20H-22Z', fill);
/** A low, wide pot for plants that stay close to the ground. */
const dish = (fill) => shape('M-27 -17C-26 -4 -20 0 -14 0H14C20 0 26 -4 27 -17Z', fill) + stroke('M-19 -10Q-17 -5 -13 -4', '#ffffff99', 3) + shape('M-31 -24H31V-16H-31Z', fill);
/** Spines: small crosses in a light color. */
const spines = (places) => stroke(places.map(([x, y]) => `M${x - 2} ${y - 2}l4 4M${x + 2} ${y - 2}l-4 4`).join(''), CREAM, 1.8);
const bloom = (x, y, fill = PINK, size = 1) => put(x, y, [0, 72, 144, 216, 288].map((turn) => put(0, 0, shape('M0 0C-7 -4 -6 -13 0 -13C6 -13 7 -4 0 0Z', fill, 2.6), { turn })).join('') + spot(0, 0, 3.4, 3.4, '#ffe08a'), { size });
/** Leaves that all grow from one point: [turn, size] for each, the ones in the back first. */
const fan = (leaf, leaves) => leaves.map(([turn, size]) => put(0, 0, leaf, { turn, size })).join('');

// ---------- cactus ----------

const ball = (y, rx, ry, fill, rib) => oval(0, y, rx, ry, fill) + insideOval(0, y, rx, ry, stroke(`M0 ${y - ry}V${y + ry}`, rib, 2.4) + both(stroke(`M3 ${y - ry}Q${rx * 0.85} ${y} 3 ${y + ry}`, rib, 2.4))) + oval(0, y, rx, ry, NO_FILL);
export const roundCactus = (color = POT.CLAY, flower = PINK) => ball(-46, 25, 23, GREEN, RIB) + spines([[-19, -48], [19, -48], [-7, -58], [7, -58], [-7, -38], [7, -38]]) + bloom(0, -69, flower, 0.95) + pot(color);
export const tallCactus = (color = POT.BLUE) => rod('M0 -44H-15Q-21 -44 -21 -50V-60', DEEP, 10) + rod('M0 -36H15Q21 -36 21 -42V-56', DEEP, 10) + rod('M0 -24V-76', DEEP, 19) + stroke('M-3.5 -76V-30M3.5 -78V-30', RIB, 2) + spines([[-21, -53], [21, -48], [0, -70], [0, -56], [0, -42]]) + bloom(3, -88, YELLOW, 0.72) + pot(color);
export const bunnyCactus = (color = POT.PINK) => put(-11, -58, oval(0, -13, 10.5, 16, LIME) + spines([[-3, -18], [4, -11], [-3, -5]]), { turn: -20 }) + put(12, -58, oval(0, -11, 9.5, 14, LIME) + spines([[3, -15], [-3, -8]]), { turn: 24 })
  + oval(0, -43, 19, 21, LIME) + spines([[-9, -50], [2, -54], [10, -46], [-3, -42], [-11, -37], [7, -35]]) + bloom(-17, -87, CORAL, 0.55) + pot(color);
export const moonCactus = (color = POT.CREAM, top = CORAL) => rod('M0 -24V-46', DEEP, 17) + stroke('M-3 -44V-30M4 -44V-30', RIB, 2) + ball(-61, 20, 17, top, '#ffffff8c') + spines([[-14, -61], [14, -61], [0, -72]]) + pot(color);
export const sunCactus = () => moonCactus(POT.BLUE, YELLOW);

// ---------- succulents ----------

const PETAL = 'M0 2C-13 -5 -13 -20 0 -29C13 -20 13 -5 0 2Z';
const petal = (fill, tip) => shape(PETAL, fill, 2.4) + paint('M-4.5 -21Q0 -19 4.5 -21L0 -26Z', tip);
const ring = (count, start, size, fill, tip) => fan(petal(fill, tip), Array.from({ length: count }, (_, i) => [start + (360 / count) * i, size]));
/** A succulent like a rose, seen from above, with its middle at 0,0. */
export const rosette = (fill = MINT, inner = '#c9e6d2', tip = PINK) => ring(8, 0, 1, fill, tip) + ring(6, 22, 0.72, fill, tip) + ring(4, 0, 0.44, inner, tip);
export const pinkRosette = () => rosette('#f7b9b4', '#fcd9d0', CORAL);
const rosettePot = (draw, color) => put(0, -45, draw(), { size: 0.98 }) + pot(color);
export const echeveria = (color = POT.CLAY) => rosettePot(rosette, color);
export const pinkEcheveria = (color = POT.CREAM) => rosettePot(pinkRosette, color);
const ALOE = 'M-7 0C-9 -22 -5 -40 0 -54C5 -40 9 -22 7 0Z';
export const aloe = (color = POT.YELLOW) => put(0, -24, fan(shape(ALOE, GREEN, 3) + stroke('M-2 -14v-3M2 -23v-3M-1 -33v-3', CREAM, 2), [[-62, 0.72], [62, 0.72], [-36, 0.94], [36, 0.94], [-13, 1.08], [14, 1.02]])) + pot(color);
const ZEBRA = 'M-8 0C-10 -16 -5 -30 0 -40C5 -30 10 -16 8 0Z';
export const zebra = (color = POT.PINK) => put(0, -23, fan(shape(ZEBRA, DEEP, 3) + stroke('M-5 -9H5M-5 -17H5M-3 -25H3', CREAM, 2.4), [[-72, 0.8], [72, 0.8], [-44, 1], [44, 1], [-20, 1.1], [20, 1.1], [0, 1.02]])) + pot(color);
const jadeLeaf = (x, y, turn, size = 1) => put(x, y, shape('M0 2C-10 -2 -10 -17 0 -19C10 -17 10 -2 0 2Z', '#9ccb8a', 2.8) + shine(-2, -12, 2.6, 1.5, -60), { turn, size });
export const jade = (color = POT.BLUE) => rod('M0 -24V-46M0 -36L-13 -50M0 -38L14 -52', '#b98a63', 4) + [[-13, -48, -80], [-15, -50, -30], [-11, -50, 26], [14, -50, 80], [15, -52, 30], [10, -52, -26], [0, -48, -48], [0, -48, 48], [0, -52, 0, 1.15]].map((leaf) => jadeLeaf(...leaf)).join('') + pot(color);
const stone = (x, y, fill, size) => put(x, y, shape('M0 6C-20 8 -21 -16 -10 -17Q-3 -17 0 -11Q3 -17 10 -17C21 -16 20 8 0 6Z', fill, 3) + stroke('M0 -11V-3', LINE, 2.6) + stroke('M-11 -10h3M-13 -5h2M8 -10h3M11 -5h2', '#ffffffb3', 2.2), { size });
/** Living stones: small round succulents that look like pebbles. */
export const livingStones = (color = POT.CLAY) => spot(0, -23, 27, 6, SOIL) + bloom(-13, -47, YELLOW, 0.72) + stone(-13, -29, '#b9c98f', 0.9) + stone(14, -29, '#e9b9a0', 0.84) + stone(1, -24, MINT, 0.72) + dish(color);
/** Three kinds of plants together in one low pot. */
export const smallGarden = (color = POT.CREAM) => spot(0, -23, 27, 6, PEBBLE) + rod('M-15 -22V-46', GREEN, 13) + spines([[-15, -44], [-15, -34]]) + bloom(-15, -54, PINK, 0.55) + put(14, -22, fan(shape(ZEBRA, DEEP, 3.4) + stroke('M-5 -12H5M-4 -21H4', CREAM, 2.8), [[-42, 0.62], [42, 0.62], [0, 0.74]])) + put(0, -26, rosette(), { size: 0.46 }) + dish(color);

const pearls = (x, from, count) => Array.from({ length: count }, (_, i) => oval(x + (i % 2 ? 1 : -1), from + i * 9, 5, 5, i % 2 ? GREEN : LIME, 2)).join('');
/** A pot on strings with a plant that hangs down. The strings start at 0,0 and the plant ends near y = 84. */
export const stringOfPearls = (color = POT.CLAY) => stroke('M0 0L-18 32M0 0L18 32', LINE, 2) + oval(0, 34, 17, 9, GREEN) + put(0, 64, pot(color)) + pearls(-21, 34, 5) + pearls(-10, 35, 2) + pearls(1, 34, 2) + pearls(12, 35, 3) + pearls(22, 34, 6);
