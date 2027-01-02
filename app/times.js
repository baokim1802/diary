// The time at the start of a line, such as "12:39am:". The page shows it on a small sky, so you see which part of the day it was.

export const SKY = { NIGHT: 'night', SUNRISE: 'sunrise', DAY: 'day', SUNSET: 'sunset' };
/** The hour when each sky starts. Before the first one it is still night. */
const STARTS = [[5, SKY.SUNRISE], [9, SKY.DAY], [17, SKY.SUNSET], [21, SKY.NIGHT]];
export const skyAt = (hour) => STARTS.findLast(([start]) => hour >= start)?.[1] ?? SKY.NIGHT;

const NOON = 12;
const DAWN = 6; // "2h đêm" is after midnight, "10h đêm" is before it
const LATE_MORNING = 10; // "11h trưa" is before noon, "1h trưa" is after it
const morning = (hour) => hour % NOON;
const afternoon = (hour) => (hour % NOON) + NOON;
const evening = (hour) => (hour === NOON ? 0 : hour + NOON);
const night = (hour) => (hour % NOON < DAWN ? morning(hour) : afternoon(hour));
/** The hour of the day, from 0 to 23, for the word after the time. */
const HOUR_OF = { a: morning, p: afternoon, sáng: morning, trưa: (hour) => (hour < LATE_MORNING ? afternoon(hour) : hour), chiều: afternoon, tối: evening, đêm: night, khuya: night };

const CLOCK = '(?<hour>1[0-2]|0?\\d)';
const MINUTE = '(?<minute>[0-5]\\d)';
// "9am - 11am" is not one time, so it stays as it is. The : of a face like :) stays too.
const AFTER = '(?![\\p{L}\\p{N}])(?!\\s*(?:[-–—~]|to\\s|đến\\s)\\s*\\d)[:,.]*(?![()])\\s*(?:[-–—]\\s+)?';
const ENGLISH = new RegExp(`^\\s*(?<time>${CLOCK}(?::${MINUTE})?)\\s?(?<part>(?<word>[ap])\\.?m)${AFTER}`, 'iu');
const VIETNAMESE = new RegExp(`^\\s*(?<time>${CLOCK}(?:\\s?(?:h|giờ)\\s?${MINUTE}?|:${MINUTE}))\\s?(?<part>(?<word>sáng|trưa|chiều|tối|đêm|khuya))${AFTER}`, 'iu');

/**
 * Reads the time at the start of a line: { time, part, hour, minute, length }, or null. `part` is the word after the time, such as am,
 * and `length` is how many letters the time takes in the line. Without such a word it can be morning or evening, so it is not a time here.
 */
export function readTime(line) {
  const found = line.match(ENGLISH) ?? line.match(VIETNAMESE);
  if (!found) return null;
  const { time, part, word, hour, minute = '00' } = found.groups;
  return { time: time.trim(), part: part.toLowerCase(), hour: HOUR_OF[word.toLowerCase()](Number(hour)), minute, length: found[0].length };
}

export const timeHtml = ({ time, part, hour, minute }) => `<time class="sky sky-${skyAt(hour)}" datetime="${String(hour).padStart(2, '0')}:${minute}">${time} <span>${part}</span></time> `;
