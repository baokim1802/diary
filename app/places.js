// Places: which pages belong to a place, where it is in the world, and how the map is drawn on a flat screen.
import { isSecret } from './rules.js';
import { plain } from './text.js';

export const MAX_PLACE = 30; // letters. A longer title is a sentence and not a place
/** In the diary a short title is the place where you wrote. Some are not, such as a name, and they just get no spot on the map. */
export const hasPlace = (page) => Boolean(page.title && page.date) && !isSecret(page) && page.title.length <= MAX_PLACE;

/** A name without extra spaces. */
export const tidy = (name) => name.normalize('NFC').replace(/\s+/g, ' ').trim();
/** "sg" and "SG " are the same place. "Da Lat" and "Đà Lạt" are two until you give them one name. */
export const isSamePlace = (a, b) => keyOf(a) === keyOf(b);
const keyOf = (name) => tidy(name).toLowerCase();

/** The places of some pages: { name, pages, spot }, most pages first. `spots` are the saved ones: { name, lat, lon }. */
export function placesOf(pages, spots) {
  const found = new Map();
  for (const page of pages.filter(hasPlace)) {
    const key = keyOf(page.title);
    if (!found.has(key)) found.set(key, { name: tidy(page.title), pages: [], spot: spots.find((spot) => isSamePlace(spot.name, key)) ?? null });
    found.get(key).pages.push(page);
  }
  return [...found.values()].sort((a, b) => b.pages.length - a.pages.length || a.name.localeCompare(b.name, 'vi'));
}

/** The spots with a new one for this name. Without a `spot` the place leaves the map. */
export const withSpot = (spots, name, spot) => [...spots.filter((one) => !isSamePlace(one.name, name)), ...(spot ? [{ name, lat: spot.lat, lon: spot.lon }] : [])];

/** The spots after pages got the name `to`. When it has none, it takes the spot of the first old name that has one. The old names keep theirs, for when you write them again. */
export function inheritSpot(spots, from, to) {
  const spotOf = (name) => spots.find((spot) => isSamePlace(spot.name, name));
  const old = from.map(spotOf).find(Boolean);
  return old && !spotOf(to) ? withSpot(spots, to, old) : spots;
}

// ---------- cities ----------

const COUNTRY = new Intl.DisplayNames(['en'], { type: 'region' });
/** Reads the list in cities.js: { name, label, lat, lon }, the largest city first. */
export const readCities = ({ REGIONS, CITIES }) => CITIES.split('\n').map((line) => {
  const [name, region, country, lat, lon] = line.split('|');
  const about = [REGIONS[region], COUNTRY.of(country)].filter(Boolean).join(', ');
  return { name, key: plain(name), about: plain(about), label: `${name}, ${about}`, lat: Number(lat), lon: Number(lon) };
});

/** Cities with exactly this name, also without accents. After a comma you can say more: "Tokyo, Japan". */
export function citiesNamed(cities, name) {
  const [first, ...more] = plain(tidy(name)).split(',').map((part) => part.trim());
  return cities.filter((city) => city.key === first && more.every((part) => city.about.includes(part)));
}
/** Cities whose name starts with what you typed. */
export function citiesLike(cities, typed, max) {
  const [first, ...more] = plain(tidy(typed)).split(',').map((part) => part.trim());
  return first ? cities.filter((city) => city.key.startsWith(first) && more.every((part) => city.about.includes(part))).slice(0, max) : [];
}

// ---------- the flat map ----------

const PER_DEGREE = 100; // steps of the map in one degree
const NORTH = 78; // the empty north would push the rest down
const SOUTH = -57; // Antarctica is left out
const stretch = (lat) => Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360)) * (180 / Math.PI);
const unstretch = (y) => (Math.atan(Math.exp((y * Math.PI) / 180)) * 360) / Math.PI - 90;
const TOP = stretch(NORTH);

/** The size of the whole map. */
export const WORLD = { width: 360 * PER_DEGREE, height: Math.round((TOP - stretch(SOUTH)) * PER_DEGREE) };
export const toMap = ({ lat, lon }) => ({ x: (lon + 180) * PER_DEGREE, y: (TOP - stretch(lat)) * PER_DEGREE });
export const toSpot = ({ x, y }) => ({ lat: unstretch(TOP - y / PER_DEGREE), lon: x / PER_DEGREE - 180 });

/** Puts pins that would cover each other in one group. `pins` are { x, y, ...} on the screen, the most important first. */
export function groupPins(pins, near) {
  const groups = [];
  for (const pin of pins) {
    const group = groups.find(({ x, y }) => Math.hypot(x - pin.x, y - pin.y) < near);
    if (group) group.pins.push(pin); else groups.push({ x: pin.x, y: pin.y, pins: [pin] });
  }
  return groups;
}
