// Places: which pages belong to a place, its address, where it is in the world, and how the map is drawn on a flat screen.
import { isSecret } from './rules.js';
import { plain } from './text.js';

export const MAX_PLACE = 30; // letters. A longer title is a sentence and not a place
export const MAX_ADDRESS = 200; // letters
/** In the diary a short title is the place where you wrote. Some are not, such as a name, and they just get no spot on the map. */
export const isPlaceName = (title) => Boolean(title) && title.length <= MAX_PLACE;
export const hasPlace = (page) => isPlaceName(page.title) && Boolean(page.date) && !isSecret(page);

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

/** The same places in another order: first the ones on the map, then the ones that have only an address, and last the ones with neither. */
export function realFirst(places, addressOf) {
  const offMap = places.filter((place) => !place.spot);
  return [...places.filter((place) => place.spot), ...offMap.filter(({ name }) => addressOf(name)), ...offMap.filter(({ name }) => !addressOf(name))];
}

/** The spots with a new one for this name. Without a `spot` the place leaves the map. `isExact` marks a spot where your device was, and not one you chose on the map. */
export const withSpot = (spots, name, spot) => [...spots.filter((one) => !isSamePlace(one.name, name)), ...(spot ? [{ name, lat: spot.lat, lon: spot.lon, ...(spot.isExact && { isExact: true }) }] : [])];

/** The spots after pages got the name `to`. When it has none, it takes the spot of the first old name that has one. The old names keep theirs, for when you write them again. */
export function inheritSpot(spots, from, to) {
  const spotOf = (name) => spots.find((spot) => isSamePlace(spot.name, name));
  const old = from.map(spotOf).find(Boolean);
  return old && !spotOf(to) ? withSpot(spots, to, old) : spots;
}

// ---------- where you are ----------

const EARTH = 6_371_000; // meters from the middle to the ground
const NEAR = 150; // meters. Closer than this, you are at the place
const MAX_ROUGH = 250; // meters. A position that can be more wrong than this says too little
export const isRough = (here) => here.accuracy > MAX_ROUGH;

function metersBetween(a, b) {
  const [latA, latB, lon] = [a.lat, b.lat, b.lon - a.lon].map((degrees) => (degrees * Math.PI) / 180);
  return 2 * EARTH * Math.asin(Math.sqrt(Math.sin((latB - latA) / 2) ** 2 + Math.cos(latA) * Math.cos(latB) * Math.sin(lon / 2) ** 2));
}
/** The place where you are, or null. Only exact spots count: the spot of a city is its middle. */
export function placeNear(places, here) {
  const [first] = places.filter((place) => place.spot?.isExact).map((place) => ({ place, far: metersBetween(place.spot, here) })).sort((a, b) => a.far - b.far);
  return first && first.far <= Math.max(NEAR, here.accuracy) ? first.place : null;
}
/** The spots after you said that this place is where you are. An exact spot that is there already stays. */
export const withHere = (spots, name, here) => (spots.some((spot) => spot.isExact && isSamePlace(spot.name, name)) ? spots : withSpot(spots, name, { ...here, isExact: true }));

/** One line with the address from an answer of OpenStreetMap, or an empty text when it has none. */
export function readAddress({ address = {} }) {
  const { house_number: number, road, suburb, city, town, village, hamlet, state, postcode } = address;
  const parts = [[number, road], [suburb], [city ?? town ?? village ?? hamlet], [state, postcode]].map((part) => part.filter(Boolean).join(' ')).filter(Boolean);
  return parts.filter((part, i) => !parts[i + 1]?.startsWith(part)).join(', '); // the city of New York is in the state of New York
}

// ---------- addresses ----------

/** The first address that was written for each place, from pages with the oldest first. */
export function addressesIn(pages) {
  const first = new Map();
  for (const page of pages) if (page.address && hasPlace(page) && !first.has(keyOf(page.title))) first.set(keyOf(page.title), { name: tidy(page.title), address: page.address });
  return [...first.values()];
}
/** Looks up addresses in a list of { name, address }. A page shows its own address, or else the one of its place. */
export function addressBook(addresses) {
  const known = new Map(addresses.map(({ name, address }) => [keyOf(name), address]));
  const ofPlace = (name) => known.get(keyOf(name)) ?? '';
  return { ofPlace, ofPage: (page) => page.address || (hasPlace(page) ? ofPlace(page.title) : '') };
}
/** The addresses with a new one for this name. An empty `address` removes it. */
export const withAddress = (addresses, name, address) => [...addresses.filter((one) => !isSamePlace(one.name, name)), ...(address ? [{ name: tidy(name), address }] : [])];
/** The addresses after pages got the name `to`. When it has none, it takes the first one of the old names. */
export function inheritAddress(addresses, from, to) {
  const { ofPlace } = addressBook(addresses);
  const old = from.map(ofPlace).find(Boolean);
  return old && !ofPlace(to) ? withAddress(addresses, to, old) : addresses;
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
