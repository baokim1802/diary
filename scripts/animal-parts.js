// The animals of the animal themes. A whole animal stands on 0,0 and is about 190 wide. A head has its middle at 0,0.
import { CREAM, DARK, LINE, NO_FILL, both, inside, mirrored, oval, paint, put, shape, spot, stroke } from './pencil.js';
import { blush, openMouth, smile } from './snacks.js';

export const EYES = { OPEN: 'open', ASLEEP: 'asleep', HAPPY: 'happy' };
const THICK = 3.6;

function eyes(kind, x, y, r) {
  if (kind === EYES.HAPPY) return both(stroke(`M${-x - 9} ${y + 4}q9 -12 18 0`, DARK, 3.8));
  if (kind === EYES.ASLEEP) return both(stroke(`M${-x - 9} ${y}q9 8 18 0`, DARK, 3.8));
  return [-x, x].map((middle) => `<g class="blink">${spot(middle, y, r, r * 1.14, '#2f1f1a')}${spot(middle - r * 0.36, y - r * 0.48, r * 0.38, r * 0.42, '#fff')}</g>`).join('');
}
const mouth = (y, eats) => (eats ? openMouth(y) : smile(y));
/** Two arms that hold something. `half` is half the width of the thing between the paws. */
const arms = (fur, half) => both(put(25 - half, 0, shape('M-70 -64C-56 -68 -36 -61 -27 -50C-28 -39 -50 -42 -66 -48', fur, THICK)));
const feet = (x, fill) => both(oval(-x, -6, 19, 9.5, fill, THICK));
const toes = (x, y, fur) => oval(x, y, 21, 11, fur) + stroke(`M${x - 6} ${y + 9}v-7M${x + 6} ${y + 9}v-7`, LINE, 2.8);
const PANCAKE = mirrored([0, -116], [[[50, -116], [92, -104], [114, -66]], [[132, -34], [134, 0], [98, 0]], [[60, 2], [30, 1], [0, 1]]]);

// ---------- Capy, the caramel capybara with a black cat ----------

const CAPY = { fur: '#d39853', dark: '#7f4f33', line: '#4a2a1b' };
const CAPY_BODY = mirrored([0, -188], [[[42, -188], [68, -160], [80, -120]], [[95, -80], [102, -50], [92, -26]], [[80, -4], [42, 0], [0, 0]]]);
const CAPY_HEAD = mirrored([0, -122], [[[38, -122], [62, -102], [74, -68]], [[92, -26], [84, 1], [44, 1]], [[28, 2], [12, 1], [0, 1]]]);
const CAT = '#37333a';
/** The cat hides behind capy: draw it first. Its eyes are at 0,0. */
const cat = (x, y, size = 1) => put(x, y, shape('M-34 36V14C-38 -4 -36 -14 -31 -25Q-22 -23 -16 -17Q0 -21 16 -17Q22 -23 31 -25C36 -14 38 -4 34 14V36Z', CAT, 3.2)
  + both(spot(-14, -1, 8, 8, '#e3e052') + spot(-13, -1, 4.6, 5, '#211e24') + spot(-14.6, -3, 1.5, 1.6, '#fff')), { size });
const catFromBehind = (x, y, size = 1) => put(x, y, shape('M-34 36V14C-38 -4 -36 -14 -31 -25Q-22 -23 -16 -17Q0 -21 16 -17Q22 -23 31 -25C36 -14 38 -4 34 14V36Z', CAT, 3.2), { size });
const capyEars = () => both(shape('M-34 -168C-37 -187 -51 -195 -63 -189C-75 -182 -75 -164 -60 -148Z', CAPY.fur, THICK) + paint('M-44 -168C-46 -180 -53 -186 -60 -182C-68 -177 -67 -166 -58 -157Z', CAPY.dark));
const capyFace = () => both(stroke('M-50 -124.5L-38 -119', CAPY.line, 4.6)) + oval(0, -104, 27, 33, '#ecc07e', 3.2) + spot(0, -104, 22.5, 28.5, CAPY.dark) + stroke('M-7 -120L0 -113L7 -120M0 -113V-93M-11 -85L0 -93L11 -85', CAPY.line, THICK);
const capyPaws = (half) => both(put(32 - half, 0, paint('M-84 -40C-78 -62 -42 -74 -34 -58C-26 -42 -36 -27 -52 -26C-66 -26 -78 -32 -84 -40Z', CAPY.fur) + stroke('M-36 -62C-27 -44 -35 -27 -52 -26C-64 -26 -74 -30 -81 -36M-47 -27L-46 -35M-59 -27L-60 -35', LINE, 3.4)));

export const capySits = ({ holds = '', half = 32, showsPaws = true } = {}) => cat(2, -194) + capyEars() + shape(CAPY_BODY, CAPY.fur, THICK) + capyFace() + holds + (showsPaws ? capyPaws(half) : '');
export const capyHead = () => put(0, 71, cat(2, -127) + put(0, 53, capyEars(), { size: 0.95 }) + shape(CAPY_HEAD, CAPY.fur, THICK) + put(0, 43, capyFace()));
export const capyFlat = () => cat(2, -121) + put(0, 58, capyEars()) + shape(PANCAKE, CAPY.fur, THICK) + put(0, 43, capyFace()) + both(toes(-66, -5, CAPY.fur));
export const capyNaps = () => cat(60, -120, 0.95) + shape('M-30 -88C10 -128 104 -128 128 -66C142 -24 128 1 96 1H-40Z', CAPY.fur, THICK) + stroke('M84 -56C62 -50 56 -24 68 -10', LINE, 3.2) + toes(92, -5, CAPY.fur)
  + put(-46, 0, put(0, 53, capyEars(), { size: 0.95 }) + shape(CAPY_HEAD, CAPY.fur, THICK) + put(0, 43, capyFace())) + toes(-88, -4, CAPY.fur) + toes(-6, -4, CAPY.fur);
export const capyFromBehind = () => catFromBehind(2, -198) + capyEars() + shape(CAPY_BODY, CAPY.fur, THICK) + stroke('M-10 -20Q0 -30 10 -20', LINE, 3.4);

// ---------- Capy's friend, the light capybara ----------

const FRIEND = { fur: '#edcb9f', dark: '#e3bd8d', nose: '#a87655' };
const FRIEND_BODY = mirrored([0, -168], [[[46, -170], [66, -148], [70, -114]], [[74, -84], [94, -64], [92, -34]], [[90, -5], [52, 0], [0, 0]]]);
const FRIEND_HEAD = mirrored([0, -56], [[[46, -58], [66, -36], [71, -4]], [[78, 34], [54, 50], [0, 50]]]);
const friendEars = () => both(shape('M-54 -150C-66 -166 -48 -178 -36 -165', FRIEND.dark, THICK));
const friendFace = (look, eats) => shape('M-14 -124C-15 -134 15 -134 14 -124C13 -114 -13 -114 -14 -124Z', FRIEND.nose, THICK) + stroke('M0 -115v6') + mouth(-108, eats) + eyes(look, 45, -126, 5.4) + blush(-54, -105) + blush(54, -105);

export const friendSits = ({ holds = '', half = 25, look = EYES.OPEN, eats = false, showsPaws = true } = {}) => friendEars() + shape(FRIEND_BODY, FRIEND.fur, THICK) + feet(40, FRIEND.dark) + friendFace(look, eats) + holds + (showsPaws ? arms(FRIEND.fur, half) : '');
export const friendHead = (look = EYES.OPEN) => put(0, 112, friendEars()) + shape(FRIEND_HEAD, FRIEND.fur, THICK) + put(0, 116, friendFace(look));
export const friendFlat = (look = EYES.OPEN) => put(0, 51, friendEars()) + shape(PANCAKE, FRIEND.fur, THICK) + put(0, 54, friendFace(look)) + both(toes(-66, -5, FRIEND.fur));
export const friendFromBehind = () => friendEars() + shape(FRIEND_BODY, FRIEND.fur, THICK) + stroke('M-10 -20Q0 -30 10 -20', LINE, 3.4);

// ---------- Roon, the raccoon ----------

const ROON = { fur: '#d3c9c2', dark: '#a18e86' };
const ROON_HEAD = mirrored([0, -70], [[[40, -70], [65, -53], [74, -22]], [[78, -7], [89, 2], [99, 8]], [[103, 12], [99, 17], [91, 18]], [[96, 24], [98, 29], [95, 33]], [[91, 37], [85, 37], [79, 36]], [[62, 56], [34, 61], [0, 61]]]);
const ROON_BODY = mirrored([0, -96], [[[50, -96], [84, -66], [86, -34]], [[87, -6], [50, 0], [0, 0]]]);
const roonEars = () => both(shape('M-64 -24C-76 -58 -72 -82 -56 -82C-40 -80 -26 -66 -18 -54', ROON.fur, THICK) + paint('M-59 -38C-65 -58 -62 -70 -54 -70C-45 -68 -37 -60 -32 -53Z', ROON.dark));
/** A tail with rings. The path starts at the dark tip. */
const tail = (d, [x, y], width) => `<path d="${d}" fill="${NO_FILL}" stroke="${LINE}" stroke-width="${width + 7.2}" stroke-linecap="round"/><path d="${d}" fill="${NO_FILL}" stroke="${ROON.fur}" stroke-width="${width}" stroke-linecap="round"/><path d="${d}" fill="${NO_FILL}" stroke="${ROON.dark}" stroke-width="${width}" stroke-dasharray="13 15"/>${spot(x, y, width / 2, width / 2, ROON.dark)}`;
const sittingTail = () => tail('M136 -82C150 -42 122 -10 56 -25', [136, -82], 36);
const markings = () => both(paint('M1 19C-3 1 -15 -21 -38 -21C-57 -20 -68 -4 -78 11L-115 9L-60 89H1Z', CREAM)) + both(paint('M-11 19C-12 1 -25 -9 -40 -7C-56 -4 -65 12 -68 24C-70 35 -60 38 -48 37C-29 36 -12 35 -11 19Z', ROON.dark)) + paint('M-8 -81C-7 -35 -5 -15 0 3C5 -15 7 -35 8 -81Z', ROON.dark);

export const roonHead = (look = EYES.OPEN, eats = false) => put(0, -7, roonEars()) + paint(ROON_HEAD, ROON.fur) + inside(ROON_HEAD, markings()) + shape(ROON_HEAD, NO_FILL, THICK) + eyes(look, 39, 15, 7) + spot(0, 26, 7, 5.4, DARK) + spot(-2.2, 24.2, 2.2, 1.2, '#ffffff99') + mouth(35, eats) + blush(-55, 45) + blush(55, 45);
export const roonSits = ({ holds = '', half = 25, look = EYES.OPEN, eats = false, showsPaws = true, hasTail = true } = {}) => (hasTail ? sittingTail() : '') + shape(ROON_BODY, ROON.fur, THICK) + spot(0, -34, 54, 29, CREAM) + feet(42, ROON.dark) + put(0, -122, roonHead(look, eats)) + holds + (showsPaws ? arms(ROON.fur, half) : '');
export const roonNaps = () => shape('M-70 -30C-60 -96 0 -116 52 -108C104 -98 128 -62 124 -30C120 -4 90 0 30 0H-40C-60 0 -72 -8 -70 -30Z', ROON.fur, THICK) + put(-30, -74, roonHead(EYES.ASLEEP)) + tail('M-34 -7C6 -1 72 -4 108 -32', [-34, -7], 25);
export const roonFlat = (look = EYES.OPEN) => tail('M150 -58C158 -22 124 -12 60 -20', [150, -58], 30) + put(0, -62, roonHead(look)) + both(oval(-50, -5, 19, 10, ROON.dark, THICK));
export const roonFromBehind = () => shape(ROON_BODY, ROON.fur, THICK) + put(0, -122, put(0, -7, roonEars()) + shape(ROON_HEAD, ROON.fur, THICK)) + tail('M96 -62C112 -22 70 2 4 -22', [96, -62], 34);

export const PAW = { CAPY: CAPY.fur, FRIEND: FRIEND.fur, ROON: ROON.dark };
