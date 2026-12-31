// Reads the day of an old page from its name.
import { makeDay, monthOf, weekdayOf, yearOf } from './dates.js';

const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
const WEEKDAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
const WEEKDAY_TYPOS = { web: 'wed' }; // seen in the old notebook
const WEEKDAY_LETTERS = 3; // "Thu", "Thur" and "Thursday" start the same
const CENTURY = 2000; // "12" in a title is 2012
const DATE_IN_NAME = /(\d{1,2})\s*[./-]\s*(\d{1,2})\s*[./-]\s*(\d{4}|\d{2})(?!\d)/;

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
