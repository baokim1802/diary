// Days are text like "2012-02-19", so they sort by themselves and never move with the time zone.

const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
const WEEKDAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
const WEEKDAY_TYPOS = { web: 'wed' }; // seen in the old notebook
const WEEKDAY_LETTERS = 3; // "Thu", "Thur" and "Thursday" start the same
const CENTURY = 2000; // "12" in a title is 2012
const DAY_MS = 86_400_000;
const DATE_IN_NAME = /(\d{1,2})\s*[./-]\s*(\d{1,2})\s*[./-]\s*(\d{4}|\d{2})(?!\d)/;
const FULL_DAY = /^\d{4}-\d{2}-\d{2}$/;

const two = (n) => String(n).padStart(2, '0');
const asDate = (day) => new Date(`${day}T00:00:00Z`);

/** Puts a day together. Returns null when it does not exist, such as February 30. */
export function makeDay(year, month, day) {
  const text = `${year}-${two(month)}-${two(day)}`;
  const date = asDate(text);
  return FULL_DAY.test(text) && !Number.isNaN(date.getTime()) && date.toISOString().startsWith(text) ? text : null;
}

export const isDay = (text) => FULL_DAY.test(text ?? '') && makeDay(...text.split('-').map(Number)) === text;
export const yearOf = (day) => Number(day.slice(0, 4));
export const monthOf = (day) => Number(day.slice(5, 7));
/** "2012-02-19" -> "2012-02" */
export const monthKey = (day) => day.slice(0, 7);
/** "2012-02-19" -> "02-19" */
export const yearDay = (day) => day.slice(5);
export const weekdayOf = (day) => asDate(day).getUTCDay();
export const addDays = (day, count) => new Date(asDate(day).getTime() + count * DAY_MS).toISOString().slice(0, 10);
export const daysInMonth = (year, month) => new Date(Date.UTC(year, month, 0)).getUTCDate();

const SECOND_HALF = 7; // July
/** The new year that is closest to a day: December 2026 and January 2027 both belong to 2027. */
export const newYearOf = (day) => yearOf(day) + (Number(day.slice(5, 7)) >= SECOND_HALF ? 1 : 0);
/** The day it is now where you are. */
export function today() {
  const now = new Date();
  return makeDay(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

/** Goes some months on or back: ("2012-01", -1) -> "2011-12" */
export function addMonths(key, count) {
  const [year, month] = key.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1 + count, 1)).toISOString().slice(0, 7);
}

export const showDay = (day, options = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) =>
  new Intl.DateTimeFormat('en-US', { ...options, timeZone: 'UTC' }).format(asDate(day));
export const SHORT_DAY = { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' };
export const monthName = (month, style = 'long') => showDay(`2000-${two(month)}-01`, { month: style });

// ---------- the date in the name of an old page ----------

const weekdayIn = (word) => {
  const start = word.toLowerCase().slice(0, WEEKDAY_LETTERS);
  const index = WEEKDAYS.indexOf(WEEKDAY_TYPOS[start] ?? start);
  return index < 0 ? null : index;
};

/** The month and the year a page was kept under, from its folders. The folder closest to the page wins. */
function placeOf(folders) {
  const near = folders.toReversed();
  const month = near.map((name) => MONTHS.indexOf(name.trim().toLowerCase()) + 1).find((n) => n > 0) ?? null;
  const year = near.find((name) => /^\d{4}$/.test(name.trim()));
  return { month, year: year ? Number(year) : null };
}

/**
 * Finds the day of an old page from its name ("Sun 19.2.12 ☂") and its folders (2012, February).
 * Some names have the day first and others the month first. The weekday and the folders decide.
 * Returns { date, rest, choices }. When they don't agree, `date` is null and `choices` has the days to choose from.
 * `rest` is the name without the weekday and the date.
 */
export function readName(name, folders = []) {
  const found = name.match(DATE_IN_NAME);
  if (!found) return { date: null, rest: name.trim(), choices: [] };

  const before = name.slice(0, found.index).trim();
  const weekday = weekdayIn(before);
  const after = name.slice(found.index + found[0].length).trim();
  const rest = `${weekday === null ? before : before.replace(/^\p{L}+[.,]?\s*/u, '')} ${after}`.trim().replace(/^[-–.,]\s*|\s*[-–]$/g, '').trim();

  const [first, second] = [Number(found[1]), Number(found[2])];
  const year = found[3].length === 2 ? CENTURY + Number(found[3]) : Number(found[3]);
  const place = placeOf(folders);
  const written = [...new Set([makeDay(year, second, first), makeDay(year, first, second)].filter(Boolean))];

  const agrees = (day) => (weekday === null || weekdayOf(day) === weekday)
    && (place.month === null || monthOf(day) === place.month)
    && (place.year === null || yearOf(day) === place.year);
  const sure = written.filter(agrees);
  if (sure.length === 1) return { date: sure[0], rest, choices: [] };

  // A slip in the name: the same day number in the month and the year of the folders is a good choice too.
  const kept = place.month && place.year ? [first, second].map((day) => makeDay(place.year, place.month, day)) : [];
  const otherYear = place.year ? written.map((day) => makeDay(place.year, monthOf(day), Number(day.slice(8)))) : [];
  const choices = [...new Set([...written, ...kept, ...otherYear].filter(Boolean))];
  const fits = (day) => (weekdayOf(day) === weekday) * 2 + (monthOf(day) === place.month) + (yearOf(day) === place.year);
  return { date: null, rest, choices: choices.sort((a, b) => fits(b) - fits(a)) };
}
