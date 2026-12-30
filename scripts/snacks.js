// The snacks and small things that every animal theme can use. Each one has its middle near 0,0 and is about 55 high.
import { CREAM, DARK, LINE, NO_FILL, both, disc, inside, insideOval, mirrored, oval, paint, put, rod, shape, shine, spot, stroke } from './pencil.js';

const RED = '#ee6a5f';
const GREEN = '#93bd6e';
const PINK = '#f59aa6';
const BLUE = '#8cc3d8';
const YELLOW = '#fcc457';
const BERRY = '#f0626b';
const CRUST = '#dfa04f';
const CRUMB = '#a9642a';
const KETCHUP = '#e2574c';
const WAFER = '#e6b36e';
const WAFER_LINE = '#b98044';
const STICK = '#ecc893';
const PEARL = '#4b3027';
const MEAT = '#f3a29a';

const dots = (places, rx, ry, fill) => places.map(([x, y]) => spot(x, y, rx, ry, fill)).join('');

// ---------- fruit ----------

const leaf = (size) => put(3, -20, shape('M0 0C2 -13 14 -18 25 -14C22 -3 12 3 0 0Z', GREEN, 3), { size, turn: -6 });
export const apple = (fill = RED) => shape('M0 -15C8 -23 27 -20 27 1C27 18 14 26 6 24Q0 22 -6 24C-14 26 -27 18 -27 1C-27 -20 -8 -23 0 -15Z', fill) + shine(-15, -6, 6, 3.4, -55) + stroke('M0 -15Q-1 -22 3 -28') + leaf(0.8);
export const greenApple = () => apple('#a9cc6d');
export const pear = () => oval(0, 2, 27, 24.5, '#e9c671') + shine(-13, -8, 6.5, 3.2, -40) + dots([[-4, -6], [7, -9], [15, 1], [3, 5], [-9, 8], [10, 14], [-2, 17], [-17, 4], [18, 10]], 1.3, 1.3, '#b98d3e') + stroke('M-8 -19Q0 -14 8 -19', LINE, 2.6) + stroke('M0 -18Q0 -26 4 -31', LINE, 3.6);
export const peach = () => shape('M0 -14C10 -24 28 -17 28 3C28 17 14 25 0 27C-14 25 -28 17 -28 3C-28 -17 -10 -24 0 -14Z', '#fbb9a0') + spot(12, 7, 12, 11, '#f58f8a99') + shine(-15, -8, 6, 3.2, -45) + stroke('M0 -14C-10 -7 -13 3 -10 12', LINE, 2.6) + stroke('M0 -14Q0 -21 3 -26') + leaf(0.8);
export const strawberry = () => shape('M0 27C-15 20 -24 3 -21 -8C-17 -18 17 -18 21 -8C24 3 15 20 0 27Z', BERRY) + dots([[-10, -1], [0, 3], [10, -1], [-5, 11], [6, 11], [0, 19]], 1.5, 2.2, '#ffe6a6') + shape('M-17 -12Q-9 -21 0 -15Q9 -21 17 -12Q9 -6 4 -9Q0 -3 -4 -9Q-9 -6 -17 -12Z', GREEN, 2.8) + stroke('M0 -16v-6');

const bambooLeaf = (x, y, turn, size = 1) => put(x, y, shape('M0 0C7 -9 21 -9 31 0C21 7 7 7 0 0Z', GREEN, 2.8), { turn, size });
export const bamboo = () => bambooLeaf(2, 6, -28, 0.8) + bambooLeaf(-2, 14, -152, 0.72) + rod('M0 30V-10', '#b5cf86', 7.5) + stroke('M-5 17H5M-5 3H5', LINE, 2.4) + bambooLeaf(0, -9, -142) + bambooLeaf(0, -9, -38) + bambooLeaf(0, -8, -90, 0.9);

// ---------- boba ----------

export const TEA = {
  MILK: { tea: '#d9ab80', top: '#f3dcc0', straw: '#f3a1a8' }, MATCHA: { tea: '#a9c77d', top: '#e4efcb', straw: '#f3a1a8' }, STRAWBERRY: { tea: '#f6a9ae', top: '#fde3e0', straw: GREEN },
  MANGO: { tea: YELLOW, top: '#fff0c2', straw: BERRY }, THAI: { tea: '#f2935a', top: '#fbd8b4', straw: '#f3a1a8' }, SEA: { tea: '#92c9de', top: '#e2f3f6', straw: '#f3a1a8' },
};
const CUP = 'M-20 -20L-15 25Q-14 31 -8 31H8Q14 31 15 25L20 -20Z';
export const boba = ({ tea, top, straw }) => rod('M3 -30L10 -56', straw, 5) + shape(CUP, tea)
  + inside(CUP, paint('M-24 -20H24V-7Q12 -1 0 -7Q-12 -13 -24 -7Z', top) + dots([[-9, 25], [-1, 26], [7, 25], [-6, 18.5], [3, 19], [10, 18]], 3.9, 3.7, PEARL) + paint('M-14 -16L-11 12L-7 12L-9 -16Z', '#ffffff55'))
  + shape(CUP, NO_FILL) + shape('M-22 -20C-21 -38 21 -38 22 -20Z', '#ffffffb0') + shape('M-24 -22H24V-17H-24Z', CREAM, 2.8);

// ---------- sweets ----------

export const candy = (fill = PINK, stripe = '#fff3ee') => both(shape('M14 0L31 -14Q28 -4 33 0Q28 5 31 14Z', fill, 3)) + oval(0, 0, 18, 15.5, fill) + insideOval(0, 0, 18, 15.5, stroke('M-8 -18Q0 0 -8 18M6 -18Q14 0 6 18', stripe, 5)) + oval(0, 0, 18, 15.5, NO_FILL) + shine(-9, -7, 4, 2.2);
export const blueCandy = () => candy(BLUE);
export const lollipop = (fill = PINK, swirl = '#fff3ee') => rod('M0 14V44', CREAM, 3) + oval(0, 0, 21, 21, fill) + stroke('M0 0C5 -5 9 3 2 7C-7 11 -14 0 -7 -8C1 -16 16 -9 15 4C14 13 6 17 0 17', swirl, 4) + shine(-11, -12, 4, 2);
export const yellowLollipop = () => lollipop(YELLOW, '#fff4d6');
const sprinkles = [[-7, -22, 20, BERRY], [5, -26, -30, BLUE], [8, -17, 50, GREEN], [-12, -6, 10, BERRY], [7, -6, -20, BLUE]].map(([x, y, turn, color]) => put(x, y, stroke('M-2 0H2', color, 2.8), { turn })).join('');
export const iceCream = () => shape('M-17 0L0 42L17 0Z', WAFER) + stroke('M-9 3L6 27M1 3L10 15M9 3L-6 27M-1 3L-10 15', WAFER_LINE, 2) + shape('M-21 -2C-22 -20 22 -20 21 -2C20 5 14 3 11 1C7 7 0 6 -3 2C-8 8 -20 6 -21 -2Z', '#f8b4bb') + shape('M-16 -14C-18 -36 18 -36 16 -14C12 -9 6 -14 3 -11C-2 -8 -6 -13 -9 -11C-13 -9 -16 -11 -16 -14Z', '#fff0cf') + sprinkles + oval(1, -34, 5.5, 5.5, BERRY, 2.8);
export const matchaIceCream = () => shape('M-15 4L-9 38H9L15 4Z', WAFER) + stroke('M-13 14H13M-11 25H11', WAFER_LINE, 2) + shape('M-21 4C-26 -7 -16 -12 -13 -12C-17 -20 -8 -25 -5 -25C-6 -34 4 -38 9 -40C8 -32 14 -28 9 -23C17 -21 17 -14 13 -11C21 -10 25 -2 20 4Z', '#c3d89a') + stroke('M-13 -11Q0 -5 11 -11M-5 -24Q2 -20 8 -23', LINE, 2.4);
const ICE = 'M-17 24V-14C-17 -36 17 -36 17 -14V24Q17 27 13 27H-13Q-17 27 -17 24Z';
export const melonIce = () => rod('M0 24V42', STICK, 5) + shape(ICE, '#f27f7d') + inside(ICE, paint('M-20 14H20V30H-20Z', GREEN) + paint('M-20 10H20V15H-20Z', CREAM)) + shape(ICE, NO_FILL) + dots([[-7, -12], [6, -8], [-3, 2]], 1.8, 2.6, PEARL) + shine(-9, -20, 4, 2, -60);

// ---------- warm food ----------

export const chicken = () => shape('M-15 12L-27 23C-33 20 -39 26 -35 31C-37 37 -29 40 -26 35C-21 36 -18 31 -20 28L-9 18Z', CREAM, 3) + shape('M-17 14C-26 2 -18 -20 2 -25C24 -29 36 -10 29 6C22 22 0 26 -17 14Z', '#dc964a') + shine(-4, -13, 7, 3.4) + stroke('M14 -14q5 3 6 8M4 4q5 1 8 -3M16 6l4 -3', CRUMB, 2.6);
const DOG = 'M-14 -18C-14 -40 14 -40 14 -18V16C14 28 -14 28 -14 16Z';
const onStick = () => rod('M0 24V46', STICK, 3);
export const cornDog = () => onStick() + shape(DOG, CRUST) + dots([[-9, -14], [9, -25], [10, 6], [-10, 16], [4, 20]], 1.6, 1.4, CRUMB) + stroke('M-9 -24L9 -17L-9 -9L9 -2L-9 6L9 13', KETCHUP, 3.6) + shine(-6, -29, 4, 2);
export const potatoDog = () => onStick() + shape(DOG, CRUST) + [[-9, -27, -8], [5, -30, 10], [14, -19, 4], [-14, -13, 6], [0, -15, -6], [13, -4, -8], [-13, 3, -5], [1, 1, 8], [-8, 17, 6], [12, 13, 6]].map(([x, y, turn]) => put(x, y, shape('M-6 -5.5H6V5.5H-6Z', '#f7d38b', 2.4), { turn })).join('') + stroke('M-9 -21Q0 -26 9 -11Q12 -5 1 -6Q-10 -7 -7 -3Q-4 2 9 8', KETCHUP, 3.4);
export const cheeseDog = () => onStick() + shape('M-14 -14V16C-14 28 14 28 14 16V-14Z', CRUST) + oval(0, -14, 14, 7, '#f0c27c', 3) + shape('M-9 -14C-9 -20 9 -20 9 -14C9 -9 9 3 5.5 3C2 3 3 -7 0 -7C-3 -7 -1 11 -5 11C-9 11 -9 -8 -9 -14Z', '#fff0b8', 2.6) + dots([[-9, 18], [9, 12], [4, 19]], 1.6, 1.4, CRUMB);
export const dumpling = () => shape('M-22 10C-24 -8 -12 -16 0 -16C12 -16 24 -8 22 10Q0 17 -22 10Z', '#fff3dc') + stroke('M-13 -8q2 5 6 4M-4 -13q1 6 4 6M7 -12q-1 6 -5 7M15 -6q-4 4 -7 2', LINE, 2.4);
export const fishCake = () => shape('M0 -15Q5 -19 8 -13Q15 -13 14 -6Q19 -1 14 5Q15 12 8 12Q4 18 0 14Q-5 18 -8 12Q-15 12 -14 5Q-19 -1 -14 -6Q-15 -13 -8 -13Q-5 -19 0 -15Z', CREAM, 2.8) + stroke('M1 0C4 -4 8 1 4 5C-2 9 -9 4 -7 -2C-5 -9 5 -10 9 -4', '#f38a95', 3);
const mushroom = () => shape('M-7 0V11Q0 16 7 11V0Z', CREAM, 2.8) + shape('M-18 2C-18 -20 18 -20 18 2Q0 8 -18 2Z', '#b98258', 2.8) + stroke('M-6 -8L6 -4M5 -10L-5 -2', CREAM, 2.8);
const shrimp = () => shape('M-16 8C-20 -14 4 -22 15 -10C20 -3 16 4 10 3C4 -5 -4 0 -4 8C-5 15 -14 15 -16 8Z', '#f8a582', 2.8) + stroke('M-14 -2l9 5M-6 -12l4 9M6 -14l-1 9', '#fff', 2.4) + shape('M10 3L20 9L15 -1L24 -2L15 -9Z', '#f07f5e', 2.6);
const corn = () => oval(0, 0, 14, 12, '#ffd873', 2.8) + oval(0, 0, 5.5, 4.5, CREAM, 2) + stroke('M0 -9v3M8 -5l-2 2M9 3l-3 -1M4 9l-1 -3M-4 9l1 -3M-9 3l3 -1M-8 -5l2 2', '#d79a35', 2);
const bokChoy = () => shape('M-4 12C-10 4 -7 -2 -4 -4H4C7 -2 10 4 4 12Q0 15 -4 12Z', '#f2f6df', 2.6) + shape('M0 2C-9 0 -19 -8 -14 -17C-9 -21 -4 -19 0 -14C4 -19 9 -21 14 -17C19 -8 9 0 0 2Z', GREEN, 2.8);
export const beefRoll = () => shape('M-13 5C-15 -8 -4 -13 3 -11C13 -9 16 2 10 8C2 14 -11 13 -13 5Z', '#f29a94', 2.8) + stroke('M0 0C4 -4 8 1 4 4C-2 8 -8 3 -6 -2C-3 -8 6 -8 9 -2', CREAM, 2.8);
const tofu = () => shape('M-12 -5L1 -11L13 -5V6L0 13L-12 6Z', CREAM, 2.6) + stroke('M-12 -5L0 1L13 -5M0 1V12', LINE, 2.2);
const chili = () => shape('M-11 -5C-4 6 6 8 15 4C8 14 -10 12 -15 -1Z', KETCHUP, 2.6) + stroke('M-13 -3L-18 -8', '#6f9a4d', 3.6);
export const porkBelly = () => shape('M-24 -5Q-12 -12 0 -6Q12 0 24 -7L25 5Q12 12 0 6Q-12 0 -24 7Z', MEAT, 2.8) + stroke('M-22 0Q-11 -6 0 0Q12 6 23 -1', CREAM, 3.6) + stroke('M-22 4Q-11 -1 0 4', '#c9685f', 2);
const galbi = () => shape('M-22 -8Q0 -14 22 -8V7Q0 13 -22 7Z', '#b9694c', 2.8) + [-12, 1, 13].map((x) => oval(x, -1, 4, 3.4, CREAM, 2)).join('') + stroke('M-18 7l3 -4M-5 9l3 -4M8 9l3 -4', '#7d402c', 2.2);
const garlic = () => shape('M0 -8C6 -4 9 3 5 8Q0 11 -5 8C-9 3 -6 -4 0 -8Z', '#fff0cf', 2.4);
export const lettuceWrap = () => shape('M-24 4C-32 -6 -22 -18 -13 -13C-9 -23 9 -23 13 -13C22 -18 32 -6 24 4C20 20 -20 20 -24 4Z', '#a5cc7c') + shape('M-12 -3Q0 -12 12 -3Q8 7 -8 6Z', '#c4735a', 2.6) + oval(2, -4, 4.5, 3, CREAM, 2) + stroke('M-20 0Q0 14 20 0', LINE, 2.6);
const bowl = (food, fill = '#fff') => oval(0, 0, 25, 11, CREAM, 3) + food + shape('M-25 0C-23 18 -12 21 0 21C12 21 23 18 25 0Q14 11 0 11Q-14 11 -25 0Z', fill, 3);
export const kimchi = () => bowl(shape('M-18 -1C-14 -14 -3 -9 0 -13C6 -10 16 -12 18 -1Q0 8 -18 -1Z', '#e8674c', 2.6) + stroke('M-9 -5q5 -4 8 1M4 -5q5 -3 8 1', '#fbd0a8', 2.6));
export const rice = () => bowl(shape('M-20 -1C-19 -19 19 -19 20 -1Q0 9 -20 -1Z', CREAM, 2.8) + stroke('M-7 -8l3 -1M4 -11l3 1M9 -4l3 -1M-2 -4l3 1', '#d9cdbd', 2.2), '#8fbcd0');

export const steam = () => stroke('M0 0C-9 -10 9 -17 0 -28M20 6C12 -3 28 -9 20 -19M-20 6C-28 -3 -12 -9 -20 -19', '#d9c3b3', 3.6);
const POT = [0, 0, 103, 35];
const bubbles = (places, color) => places.map(([x, y]) => stroke(`M${x - 4} ${y}q4 -6 8 0`, color, 2.6)).join('');
/** A pot with spicy soup on the left and mild soup on the right. The top is at y = -43 and the feet at y = 90. */
export const hotpot = () => shape('M-86 52H86L96 84Q96 90 90 90H-90Q-96 90 -96 84Z', '#f6cfa9') + oval(0, 72, 9, 8, CREAM, 3) + stroke('M0 72V66', LINE, 2.8) + both(rod('M112 2C140 -4 140 26 108 24', '#dfe0df', 5.5))
  + shape('M-116 0C-114 46 -88 60 0 60C88 60 114 46 116 0Z', '#c8cbcb') + stroke('M-96 34Q-84 44 -66 47', '#fff', 4) + oval(0, 0, 117, 43, '#e6e7e5')
  + insideOval(...POT, spot(...POT, '#fae7bd') + paint('M-110 -40H0C44 -14 -44 14 0 40H-110Z', '#e8694a') + bubbles([[-88, 2], [-30, 24], [-52, -24], [-18, -6]], '#f8a07e') + bubbles([[92, 2], [34, 25], [52, -26]], '#fffaf0') + rod('M0 -40C44 -14 -44 14 0 40', '#e6e7e5', 6)) + oval(...POT, NO_FILL, 3)
  + put(-70, -12, beefRoll(), { size: 0.95 }) + put(-38, -12, mushroom(), { size: 0.85 }) + put(-62, 13, chili(), { size: 0.95 }) + put(-33, 12, beefRoll(), { size: 0.9, turn: 20 }) + put(34, -14, fishCake(), { size: 0.9 }) + put(66, -13, bokChoy()) + put(34, 13, corn(), { size: 0.95 }) + put(62, 12, shrimp(), { size: 0.85 }) + put(84, -1, tofu(), { size: 0.7 });
const GRILL = [0, 0, 99, 35];
/** A round grill with meat on it. The top is at y = -44 and the bottom at y = 74. */
export const grill = () => shape('M-104 6C-102 54 -74 70 -60 74H60C74 70 102 54 104 6Z', '#b9aca4') + stroke('M-84 40Q-74 54 -58 60', '#dcd2cb', 4) + oval(0, 0, 117, 44, '#e0c9a0')
  + insideOval(...GRILL, spot(...GRILL, '#7a6a63') + spot(0, 4, 70, 22, '#f08a4b8c') + [-24, -12, 0, 12, 24].map((y) => stroke(`M-100 ${y}H100`, '#a4948b', 3)).join('')) + oval(...GRILL, NO_FILL, 3)
  + put(-52, -12, porkBelly()) + put(-46, 12, porkBelly(), { turn: 4 }) + put(10, -15, galbi(), { size: 0.95, turn: -4 }) + put(16, 12, galbi(), { size: 0.95, turn: 3 }) + put(60, -12, mushroom(), { size: 0.8 }) + put(56, 12, garlic(), { size: 0.9, turn: 20 }) + put(72, 8, garlic(), { size: 0.9, turn: -20 }) + put(-18, 0, garlic(), { size: 0.75 });
/** Chopsticks that come up from a paw at 0,0 and hold a piece of food. */
export const chopsticks = (food, color = WAFER) => rod('M0 0L-40 -58', color, 3) + rod('M8 -3L-30 -62', color, 3) + put(-36, -62, food, { size: 0.95 });

// ---------- other small things ----------

export const heart = (fill = '#f38a95') => shape(mirrored([0, 17], [[[9, 10], [21, 2], [21, -8]], [[21, -21], [5, -23], [0, -11]]]), fill) + shine(-12, -9, 3.6, 2);
export const star = () => shape('M0 -18Q3 -7 6 -6L18 -4Q10 3 9 6L11 17L0 11L-11 17L-9 6Q-10 3 -18 -4L-6 -6Q-3 -7 0 -18Z', '#ffd873');
export const letter = () => shape('M-32 -21H32V21H-32Z', '#fff6ea') + stroke('M-32 -21L0 5L32 -21') + put(0, 6, heart(), { size: 0.5 });
export const diary = () => shape('M0 -15C-12 -22 -30 -22 -40 -18V16C-30 11 -12 11 0 18C12 11 30 11 40 16V-18C30 -22 12 -22 0 -15Z', '#f59aa6') + shape('M0 -12C-12 -18 -26 -18 -34 -15V11C-26 7 -12 7 0 13C12 7 26 7 34 11V-15C26 -18 12 -18 0 -12Z', '#fffdf8', 2.8) + stroke('M0 -12V13') + stroke('M-27 -9Q-17 -10 -8 -7M-27 -2Q-17 -3 -8 0M8 -7Q17 -10 27 -9', '#d9b9a4', 2.4) + put(18, 1, heart(), { size: 0.3 });
export const sleeps = (color = '#b79a86') => [[0, 0, 1], [18, -20, 0.75], [32, -36, 0.55]].map(([x, y, size]) => put(x, y, stroke('M-6 -7H6L-6 7H6', color, 3.4), { size })).join('');
export const moon = () => disc(50, '#ffe7a3') + spot(-17, -15, 9, 7.5, '#f5cf77') + spot(16, 9, 12, 9.5, '#f5cf77') + spot(-10, 22, 6, 5, '#f5cf77');
export const paw = (x, y, fill) => oval(x, y, 14, 10, fill, 3.6);
export const blush = (x, y) => stroke(`M${x - 9} ${y + 3}l4 -7M${x - 2} ${y + 3}l4 -7M${x + 5} ${y + 3}l4 -7`, '#f08f86', 2.8);
export const openMouth = (y) => shape(`M-8 ${y}Q0 ${y + 3} 8 ${y}Q7 ${y + 12} 0 ${y + 12}Q-7 ${y + 12} -8 ${y}Z`, '#c8564f', 2.8) + spot(0, y + 9, 3.6, 2.2, '#f8a9a2');
export const smile = (y) => stroke(`M-8 ${y}q4 5.6 8 0q4 5.6 8 0`, DARK);
