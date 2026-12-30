// The pencil for the animal themes: shapes with a brown line that is a little shaky, as if drawn by hand.

export const LINE = '#6b4a3c';
export const DARK = '#3a2620';
export const CREAM = '#fffaf3';
export const NO_FILL = 'none';

const SHAKE = 0.75; // how far the pencil slips
const PIECE = 36; // a longer line is cut into pieces, and each piece gets its own small bend
const SMALL_OVAL = 20; // smaller ovals without a line stay smooth
const ARC = 0.5523; // how far the handles of a quarter circle reach
const NUMBERS = { M: 2, L: 2, H: 1, V: 1, C: 6, Q: 4 }; // how many numbers belong to each letter of a path

const round = (v) => Math.round(v * 10) / 10;
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const slip = ([x, y]) => [x + SHAKE * (Math.sin(y / 9 + x / 31) + Math.sin(x / 17 + 1)), y + SHAKE * (Math.sin(x / 10 - y / 29) + Math.sin(y / 15 + 2))].map(round).join(' ');

/** The part of a curve between two moments, as a curve of its own. */
function part([a, b, c, d], from, to) {
  const at = (t) => { const [p, q, r] = [mix(a, b, t), mix(b, c, t), mix(c, d, t)]; const [s, u] = [mix(p, q, t), mix(q, r, t)]; return { point: mix(s, u, t), way: [u[0] - s[0], u[1] - s[1]] }; };
  const [first, last, reach] = [at(from), at(to), to - from];
  return [first.point.map((v, i) => v + first.way[i] * reach), last.point.map((v, i) => v - last.way[i] * reach), last.point];
}

/** Redraws a path with a shaky hand. */
function shaky(d) {
  let here = [0, 0];
  let start = here;
  let out = '';
  for (const [, letter, rest] of d.matchAll(/([a-z])([^a-z]*)/gi)) {
    const kind = letter.toUpperCase();
    if (kind === 'Z') { out += 'Z'; here = start; continue; }
    const numbers = rest.match(/-?\d*\.?\d+/g).map(Number);
    const [dx, dy] = [0, 1].map((i) => () => (letter === kind ? 0 : here[i]));
    for (let i = 0; i < numbers.length; i += NUMBERS[kind]) {
      const own = numbers.slice(i, i + NUMBERS[kind]);
      const points = kind === 'H' ? [[own[0] + dx(), here[1]]] : kind === 'V' ? [[here[0], own[0] + dy()]] : own.flatMap((v, k) => (k % 2 ? [] : [[v + dx(), own[k + 1] + dy()]]));
      const end = points.at(-1);
      if (kind === 'M') { out += `M${slip(end)}`; start = end; here = end; continue; }
      const curve = points.length === 3 ? [here, ...points] : points.length === 2 ? [here, mix(here, points[0], 2 / 3), mix(end, points[0], 2 / 3), end] : [here, mix(here, end, 1 / 3), mix(here, end, 2 / 3), end];
      const long = curve.slice(1).reduce((sum, p, k) => sum + Math.hypot(p[0] - curve[k][0], p[1] - curve[k][1]), 0);
      const pieces = Math.ceil(long / PIECE) || 1;
      for (let k = 0; k < pieces; k += 1) out += `C${part(curve, k / pieces, (k + 1) / pieces).map(slip).join(' ')}`;
      here = end;
    }
  }
  return out;
}

let boldness = 1;
/** Draws with thicker lines, for pictures that are shown very small. */
export function bold(times, draw) {
  boldness = times;
  const art = draw();
  boldness = 1;
  return art;
}
const pen = (color, width) => `stroke="${color}" stroke-width="${round(width)}" stroke-linejoin="round" stroke-linecap="round"`;

/** Moves, turns and sizes a drawing. */
export const put = (x, y, art, { size = 1, turn = 0, flip = false } = {}) => `<g transform="translate(${round(x)} ${round(y)})${turn ? ` rotate(${turn})` : ''}${size !== 1 || flip ? ` scale(${flip ? -size : size} ${size})` : ''}">${art}</g>`;
/** The same drawing on the left and, mirrored, on the right. */
export const both = (art) => `${art}<g transform="scale(-1 1)">${art}</g>`;
/** A color without a line around it. */
export const paint = (d, fill) => `<path d="${shaky(d)}" fill="${fill}"/>`;
/** A shape with a line around it. */
export const shape = (d, fill, width = 3.4) => `<path d="${shaky(d)}" fill="${fill}" ${pen(LINE, width * boldness)}/>`;
const band = (d, color, width) => `<path d="${shaky(d)}" fill="${NO_FILL}" ${pen(color, width)}/>`;
export const stroke = (d, color = LINE, width = 3) => band(d, color, width * boldness);
/** A line that is not shaky, for pictures that repeat: the left and right ends must meet. */
export const straight = (d, color, width) => `<path d="${d}" fill="${NO_FILL}" ${pen(color, width)}/>`;
/** A stick, a string or a tail: a thick line with a line around it. */
export const rod = (d, fill, width) => band(d, LINE, width + 6 * boldness) + band(d, fill, width);

const ovalPath = (x, y, rx, ry) => `M${x - rx} ${y}C${x - rx} ${y - ry * ARC} ${x - rx * ARC} ${y - ry} ${x} ${y - ry}C${x + rx * ARC} ${y - ry} ${x + rx} ${y - ry * ARC} ${x + rx} ${y}C${x + rx} ${y + ry * ARC} ${x + rx * ARC} ${y + ry} ${x} ${y + ry}C${x - rx * ARC} ${y + ry} ${x - rx} ${y + ry * ARC} ${x - rx} ${y}Z`;
export const spot = (x, y, rx, ry, fill) => (rx < SMALL_OVAL ? `<ellipse cx="${round(x)}" cy="${round(y)}" rx="${round(rx)}" ry="${round(ry)}" fill="${fill}"/>` : paint(ovalPath(x, y, rx, ry), fill));
export const oval = (x, y, rx, ry, fill, width = 3.4) => shape(ovalPath(x, y, rx, ry), fill, width);
/** A round shape with a line that is not shaky. */
export const disc = (radius, fill) => `<circle r="${radius}" fill="${fill}" ${pen(LINE, 3.4)}/>`;
export const shine = (x, y, rx = 5, ry = 2.8, turn = -30) => put(x, y, spot(0, 0, rx, ry, '#ffffff99'), { turn });

/** A closed path from its right half. The left half is the mirror of it. */
export function mirrored([x0, y0], curves) {
  const right = [[x0, y0], ...curves.flat()];
  const run = (points) => points.slice(1).reduce((d, [x, y], i) => `${d}${i % 3 ? ' ' : 'C'}${x} ${y}`, '');
  return `M${x0} ${y0}${run(right)}${run(right.map(([x, y]) => [-x, y]).reverse())}Z`;
}

let clips = 0;
/** Shows a drawing only inside a shape. */
export function inside(d, art) {
  clips += 1;
  return `<clipPath id="c${clips}"><path d="${shaky(d)}"/></clipPath><g clip-path="url(#c${clips})">${art}</g>`;
}
export const insideOval = (x, y, rx, ry, art) => inside(ovalPath(x, y, rx, ry), art);

// The eyes close for a moment, and steam goes up. Both stand still for people who asked for less movement.
const MOVES = `<style>@media (prefers-reduced-motion:no-preference){.blink{transform-box:fill-box;transform-origin:center;animation:b 5.5s infinite}.steam{animation:s 4s ease-in-out infinite alternate}.breath{transform-box:fill-box;transform-origin:bottom;animation:h 3.5s ease-in-out infinite alternate}}@keyframes b{0%,94%,100%{transform:none}97%{transform:scaleY(.1)}}@keyframes s{to{transform:translateY(-7px);opacity:.35}}@keyframes h{to{transform:scale(1.015,.975)}}</style>`;
/** Makes the file. The shapes that clip get new numbers, so that a change in one drawing leaves the other files as they are. */
export function picture(width, height, art, { moves = false } = {}) {
  const ids = [...new Set(art.match(/(?<=clipPath id=")c\d+/g))];
  const numbered = art.replace(/(?<=id="|url\(#)c\d+/g, (id) => `c${ids.indexOf(id) + 1}`);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">${moves ? MOVES : ''}${numbered}</svg>\n`;
}
