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
const lyingEar = (x, y, turn) => put(x, y, oval(0, 0, 18, 17, CAPY.fur, THICK) + spot(-1, 0, 10.5, 9.5, CAPY.dark), { turn });
const lyingFoot = (x, y, turn) => put(x, y, oval(0, 0, 14, 19, CAPY.fur, THICK) + stroke('M13 -6h-7M13 5h-7', LINE, 2.8), { turn });
const lyingPaw = (x, y, turn) => put(x, y, shape('M-20 -9C-6 -14 15 -13 16 0C15 13 -6 14 -20 9', CAPY.fur, THICK) + stroke('M15 -4h-8M15 4h-8', LINE, 2.8), { turn });
/** Capy lies on his side, with his head on the left. He can hug something between his paws. */
export const capyLies = ({ hugs = '' } = {}) => cat(32, -146, 0.95) + lyingEar(-91, -112, 45) + lyingEar(-95, -14, -45) + lyingFoot(97, -89, -16) + lyingFoot(98, -37, 12)
  + shape('M-112 -62C-112 -98 -86 -123 -50 -123C-28 -123 -14 -134 16 -135C66 -137 100 -108 100 -66C100 -23 70 0 28 0H-50C-88 0 -112 -26 -112 -62Z', CAPY.fur, THICK)
  + put(-44, -61, put(0, 110, capyFace()), { size: 0.82, turn: -90 })
  + (hugs ? put(29, -62, hugs, { size: 0.95, turn: -80 }) + lyingPaw(24, -96, 24) + lyingPaw(24, -26, -24) : lyingPaw(30, -84, 8) + lyingPaw(30, -40, -8));
/** A short round leg that hangs down from x,y. */
const hangingLeg = (x, y, turn) => put(x, y, paint('M-18 -18V6C-18 30 18 30 18 6V-18Z', CAPY.fur) + stroke('M-18 -8C-19 -2 -18 2 -18 6C-18 30 18 30 18 6C18 2 19 -2 18 -8M-6 23v-6M6 23v-6', LINE, THICK), { turn });
/** Capy lies on a string that runs through 0,0. His head is tilted a little, and two short legs hang below the string. */
export const capyHangs = () => cat(52, -116, 0.95) + put(-56, -45, put(0, 105, capyEars()), { size: 0.98, turn: -7 })
  + shape('M-50 -116C-22 -116 -4 -107 20 -104C44 -102 58 -106 78 -99C112 -87 130 -56 126 -26C122 4 96 14 58 14H-72C-112 14 -138 -10 -137 -44C-136 -86 -96 -116 -50 -116Z', CAPY.fur, THICK)
  + put(-58, -44, put(0, 104, capyFace()), { size: 0.92, turn: -7 }) + hangingLeg(4, 16, 4) + hangingLeg(82, 13, -12);
export const capyFromBehind = () => catFromBehind(2, -198) + capyEars() + shape(CAPY_BODY, CAPY.fur, THICK) + stroke('M-10 -20Q0 -30 10 -20', LINE, 3.4);

// ---------- the light capybara ----------

const LIGHT = { fur: '#edcb9f', dark: '#e3bd8d', nose: '#a87655' };
const LIGHT_BODY = mirrored([0, -168], [[[46, -170], [66, -148], [70, -114]], [[74, -84], [94, -64], [92, -34]], [[90, -5], [52, 0], [0, 0]]]);
const LIGHT_HEAD = mirrored([0, -56], [[[46, -58], [66, -36], [71, -4]], [[78, 34], [54, 50], [0, 50]]]);
const lightEars = () => both(shape('M-54 -150C-66 -166 -48 -178 -36 -165', LIGHT.dark, THICK));
const lightFace = (look, eats) => shape('M-14 -124C-15 -134 15 -134 14 -124C13 -114 -13 -114 -14 -124Z', LIGHT.nose, THICK) + stroke('M0 -115v6') + mouth(-108, eats) + eyes(look, 45, -126, 5.4) + blush(-54, -105) + blush(54, -105);

export const lightSits = ({ holds = '', half = 25, look = EYES.OPEN, eats = false, showsPaws = true } = {}) => lightEars() + shape(LIGHT_BODY, LIGHT.fur, THICK) + feet(40, LIGHT.dark) + lightFace(look, eats) + holds + (showsPaws ? arms(LIGHT.fur, half) : '');
export const lightHead = (look = EYES.OPEN) => put(0, 112, lightEars()) + shape(LIGHT_HEAD, LIGHT.fur, THICK) + put(0, 116, lightFace(look));
export const lightFlat = (look = EYES.OPEN) => put(0, 51, lightEars()) + shape(PANCAKE, LIGHT.fur, THICK) + put(0, 54, lightFace(look)) + both(toes(-66, -5, LIGHT.fur));
export const lightFromBehind = () => lightEars() + shape(LIGHT_BODY, LIGHT.fur, THICK) + stroke('M-10 -20Q0 -30 10 -20', LINE, 3.4);

// ---------- animals with a ringed tail ----------

const RINGED_BODY = mirrored([0, -96], [[[50, -96], [84, -66], [86, -34]], [[87, -6], [50, 0], [0, 0]]]);
/** The poses of an animal with a ringed tail. `ears` and `face` are drawn around the middle of the head. */
function ringTailed({ fur, dark, arm, belly, ring, tip, headShape, ears, markings, face }) {
  /** The path of a tail starts at its tip. */
  const tail = (d, [x, y], width) => {
    const line = (color, wide, more = '') => `<path d="${d}" fill="${NO_FILL}" stroke="${color}" stroke-width="${wide}" ${more}/>`;
    return line(LINE, width + 7.2, 'stroke-linecap="round"') + line(fur, width, 'stroke-linecap="round"') + line(ring, width, 'stroke-dasharray="13 15"') + spot(x, y, width / 2, width / 2, tip);
  };
  const head = (look = EYES.OPEN, eats = false) => ears + paint(headShape, fur) + inside(headShape, markings) + shape(headShape, NO_FILL, THICK) + face(look, eats);
  return {
    head,
    sits: ({ holds = '', half = 25, look = EYES.OPEN, eats = false, showsPaws = true, hasTail = true } = {}) => (hasTail ? tail('M136 -82C150 -42 122 -10 56 -25', [136, -82], 36) : '')
      + shape(RINGED_BODY, fur, THICK) + spot(0, -34, 54, 29, belly) + feet(42, dark) + put(0, -122, head(look, eats)) + holds + (showsPaws ? arms(arm, half) : ''),
    naps: () => shape('M-70 -30C-60 -96 0 -116 52 -108C104 -98 128 -62 124 -30C120 -4 90 0 30 0H-40C-60 0 -72 -8 -70 -30Z', fur, THICK) + put(-30, -74, head(EYES.ASLEEP)) + tail('M-34 -7C6 -1 72 -4 108 -32', [-34, -7], 25),
    flat: (look = EYES.OPEN) => tail('M150 -58C158 -22 124 -12 60 -20', [150, -58], 30) + put(0, -62, head(look)) + both(oval(-50, -5, 19, 10, dark, THICK)),
    fromBehind: () => shape(RINGED_BODY, fur, THICK) + put(0, -122, ears + shape(headShape, fur, THICK)) + tail('M96 -62C112 -22 70 2 4 -22', [96, -62], 34),
  };
}
const nose = (y) => spot(0, y, 7, 5.4, DARK) + spot(-2.2, y - 1.8, 2.2, 1.2, '#ffffff99');
const POINTED_EAR = 'M-64 -31C-76 -65 -72 -89 -56 -89C-40 -87 -26 -73 -18 -61';
const INSIDE_EAR = 'M-59 -45C-65 -65 -62 -77 -54 -77C-45 -75 -37 -67 -32 -60Z';

// ---------- Roony, the raccoon ----------

const ROON = { fur: '#d3c9c2', dark: '#a18e86' };
export const roon = ringTailed({
  fur: ROON.fur, dark: ROON.dark, arm: ROON.fur, belly: CREAM, ring: ROON.dark, tip: ROON.dark,
  headShape: mirrored([0, -70], [[[40, -70], [65, -53], [74, -22]], [[78, -7], [89, 2], [99, 8]], [[103, 12], [99, 17], [91, 18]], [[96, 24], [98, 29], [95, 33]], [[91, 37], [85, 37], [79, 36]], [[62, 56], [34, 61], [0, 61]]]),
  ears: both(shape(POINTED_EAR, ROON.fur, THICK) + paint(INSIDE_EAR, ROON.dark)),
  markings: both(paint('M1 19C-3 1 -15 -21 -38 -21C-57 -20 -68 -4 -78 11L-115 9L-60 89H1Z', CREAM)) + both(paint('M-11 19C-12 1 -25 -9 -40 -7C-56 -4 -65 12 -68 24C-70 35 -60 38 -48 37C-29 36 -12 35 -11 19Z', ROON.dark)) + paint('M-8 -81C-7 -35 -5 -15 0 3C5 -15 7 -35 8 -81Z', ROON.dark),
  face: (look, eats) => eyes(look, 39, 15, 7) + nose(26) + mouth(35, eats) + blush(-55, 45) + blush(55, 45),
});

// ---------- Red, the red panda ----------

const RED_PANDA = { fur: '#dd8450', dark: '#8f5843', tear: '#b9592f', ring: '#f6cfa2' };
export const redPanda = ringTailed({
  fur: RED_PANDA.fur, dark: RED_PANDA.dark, arm: RED_PANDA.dark, belly: RED_PANDA.dark, ring: RED_PANDA.ring, tip: RED_PANDA.dark,
  headShape: mirrored([0, -68], [[[44, -68], [72, -50], [81, -18]], [[85, -4], [95, 6], [101, 14]], [[103, 19], [99, 23], [93, 24]], [[86, 48], [46, 62], [0, 62]]]),
  ears: both(shape(POINTED_EAR, CREAM, THICK) + paint(INSIDE_EAR, RED_PANDA.tear)),
  markings: both(paint('M-52 26C-62 10 -84 0 -110 4V70H-30C-44 56 -50 40 -52 26Z', CREAM) + paint('M-22 -14C-26 -28 -46 -32 -56 -20C-60 -12 -50 -8 -42 -9C-34 -10 -26 -6 -22 -14Z', CREAM)
    + paint('M-55 14C-54 -3 -27 -3 -26 14C-31 34 -28 52 -14 64L-30 70C-50 62 -58 38 -55 14Z', RED_PANDA.tear)) + paint(mirrored([0, 8], [[[14, 8], [33, 18], [33, 38]], [[33, 56], [18, 66], [0, 66]]]), CREAM),
  face: (look, eats) => eyes(look, 40, 10, 7) + nose(21) + mouth(30, eats) + blush(-70, 38) + blush(70, 38),
});

export const PAW = { CAPY: CAPY.fur, LIGHT: LIGHT.fur, ROON: ROON.dark, RED_PANDA: RED_PANDA.dark };
