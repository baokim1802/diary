// The Location and Address fields while you write: their lists, and where you are now.
// Your position is compared with your places on this device. It is sent only when you press Use my location and
// the address is not known yet: then OpenStreetMap is asked for the address.
import * as data from './data.js';
import { aboutAddresses, addressesOn, isSamePlace, readAddress, tidy } from './places.js';
import { esc } from './parts.js';
import { find } from './text.js';

/** The fields with a list below them, by their id. */
export const FIELD = { PLACE: 'f-title', ADDRESS: 'f-address' };
const inputOf = (id) => document.getElementById(id);
const listOf = (id) => document.getElementById(inputOf(id).getAttribute('aria-controls'));
const openField = () => Object.values(FIELD).find((id) => inputOf(id)?.getAttribute('aria-expanded') === 'true');
const rows = () => [...listOf(openField()).children];
const isMarked = (row) => row.getAttribute('aria-selected') === 'true';

export const isOpen = (id) => openField() === id;

const row = (action, name, count, about = '') => `<button type="button" role="option" aria-selected="false" tabindex="-1" data-do="${action}" data-name="${esc(name)}"><b>${esc(name)}</b><small>${count}</small>${about ? `<small>${esc(about)}</small>` : ''}</button>`;
const ROWS = {
  /** The places for what you typed, the ones you wrote from most first. A name that is not there yet comes last. */
  [FIELD.PLACE](typed) {
    const { ofPage } = data.book();
    const wanted = tidy(typed);
    const places = data.places().map(({ name, pages }) => ({ name, pages, addresses: addressesOn(pages, ofPage) }));
    const found = places.filter(({ name, addresses }) => find([name, ...addresses.map(({ address }) => address)].join(' '), wanted));
    const isNew = wanted && !places.some(({ name }) => isSamePlace(name, wanted));
    return [...found.map(({ name, pages, addresses }) => row('use-place', name, pages.length, aboutAddresses(addresses))), ...(isNew ? [row('use-place', wanted, '', 'A new place')] : [])];
  },
  /** The addresses you used at the place in the form, the most used first. */
  [FIELD.ADDRESS]: (typed) => data.addressesAt(inputOf(FIELD.PLACE).value).filter(({ address }) => find(address, tidy(typed))).map(({ address, pages }) => row('use-address', address, pages.length)),
};

/** Opens the list of a field with what fits the text you typed. */
export function openList(id, typed = '') {
  closeList();
  const list = listOf(id);
  list.innerHTML = ROWS[id](typed).join('');
  list.hidden = !list.innerHTML;
  list.scrollTop = 0;
  inputOf(id).setAttribute('aria-expanded', String(!list.hidden));
}
export function closeList() {
  const id = openField();
  if (!id) return;
  listOf(id).hidden = true;
  inputOf(id).setAttribute('aria-expanded', 'false');
  inputOf(id).removeAttribute('aria-activedescendant');
}
/** Marks the next row (1) or the one before (-1). */
function mark(step) {
  const all = rows();
  const next = all.at((all.findIndex(isMarked) + (step < 0 && !all.some(isMarked) ? 0 : step)) % all.length);
  all.forEach((row) => { row.setAttribute('aria-selected', String(row === next)); row.id = ''; });
  next.id = 'where-now';
  next.scrollIntoView({ block: 'nearest' });
  inputOf(openField()).setAttribute('aria-activedescendant', next.id);
}
const STEP = { ArrowDown: 1, ArrowUp: -1 };
/** The arrow keys, Enter and Escape in a field with a list. */
export function press(e) {
  if (STEP[e.key]) {
    e.preventDefault();
    if (!isOpen(e.target.id)) openList(e.target.id);
    if (openField()) mark(STEP[e.key]);
  } else if (openField() && e.key === 'Enter') {
    e.preventDefault(); // the page is not saved yet
    const row = rows().find(isMarked);
    if (row) row.click(); else closeList();
  } else if (openField() && e.key === 'Escape') {
    e.preventDefault();
    closeList();
  }
}

// ---------- where you are ----------

const PROBLEM = { DENIED: 1, UNKNOWN: 2, TOO_SLOW: 3 }; // the numbers that browsers use
const WHY = {
  [PROBLEM.DENIED]: 'The diary may not see your location. Allow it for this site in the settings of your browser or phone.',
  [PROBLEM.UNKNOWN]: 'Your device does not know where it is right now. Choose the location from the list.',
  [PROBLEM.TOO_SLOW]: 'Finding your location took too long. Try again, or choose it from the list.',
};
const HOW = { enableHighAccuracy: true, timeout: 12_000, maximumAge: 60_000 }; // milliseconds

/** True when you allowed it before, so the browser will not ask. */
export async function mayLocate() {
  try { return (await navigator.permissions.query({ name: 'geolocation' })).state === 'granted'; } catch { return false; }
}
/** Your position: { lat, lon, accuracy }. `accuracy` is how many meters it can be wrong. */
export const locate = () => new Promise((resolve, reject) => {
  navigator.geolocation.getCurrentPosition(({ coords }) => resolve({ lat: coords.latitude, lon: coords.longitude, accuracy: coords.accuracy }), ({ code }) => reject(new Error(WHY[code])), HOW);
});

const ADDRESS_AT = 'https://nominatim.openstreetmap.org/reverse';
const DIGITS = 5; // one meter
const MAX_WAIT = 10_000; // milliseconds
/** Asks OpenStreetMap for the address of a position. The text is empty when there is none. */
export async function addressAt({ lat, lon }) {
  const res = await fetch(`${ADDRESS_AT}?${new URLSearchParams({ format: 'jsonv2', lat: lat.toFixed(DIGITS), lon: lon.toFixed(DIGITS) })}`, { signal: AbortSignal.timeout(MAX_WAIT) });
  if (!res.ok) throw new Error(`OpenStreetMap answered with ${res.status}.`);
  return readAddress(await res.json());
}
