// The Location field while you write: the list of your places, and where you are now.
// Your position is compared with your places on this device. It is sent only when you press Use my location and
// the address is not known yet: then OpenStreetMap is asked for the address.
import * as data from './data.js';
import { isSamePlace, readAddress, tidy } from './places.js';
import { esc } from './parts.js';
import { find } from './text.js';

const list = () => document.getElementById('where-list');
const input = () => document.getElementById('f-title');
const rows = () => [...list().children];
const isMarked = (row) => row.getAttribute('aria-selected') === 'true';

export const isOpen = () => Boolean(list()) && !list().hidden;

/** Opens the list with the places for what you typed, the ones you wrote from most first. A name that is not there yet comes last. */
export function openList(typed = '') {
  const { ofPlace } = data.book();
  const wanted = tidy(typed);
  const places = data.places();
  const row = (name, about, count) => `<button type="button" role="option" aria-selected="false" tabindex="-1" data-do="use-place" data-name="${esc(name)}"><b>${esc(name)}</b><small>${count}</small><small>${esc(about)}</small></button>`;
  const found = places.filter(({ name }) => find(`${name} ${ofPlace(name)}`, wanted)).map(({ name, pages }) => row(name, ofPlace(name) || 'No address', pages.length));
  const isNew = wanted && !places.some(({ name }) => isSamePlace(name, wanted));
  list().innerHTML = found.join('') + (isNew ? row(wanted, 'A new place', '') : '');
  list().hidden = !list().innerHTML;
  list().scrollTop = 0;
  input().setAttribute('aria-expanded', String(isOpen()));
  input().removeAttribute('aria-activedescendant');
}
export function closeList() {
  if (!isOpen()) return;
  list().hidden = true;
  input().setAttribute('aria-expanded', 'false');
  input().removeAttribute('aria-activedescendant');
}
/** Marks the next row (1) or the one before (-1). */
function mark(step) {
  const all = rows();
  const next = all.at((all.findIndex(isMarked) + (step < 0 && !all.some(isMarked) ? 0 : step)) % all.length);
  all.forEach((row) => { row.setAttribute('aria-selected', String(row === next)); row.id = ''; });
  next.id = 'where-now';
  next.scrollIntoView({ block: 'nearest' });
  input().setAttribute('aria-activedescendant', next.id);
}
const STEP = { ArrowDown: 1, ArrowUp: -1 };
/** The arrow keys, Enter and Escape in the field. */
export function press(e) {
  if (STEP[e.key]) {
    e.preventDefault();
    if (!isOpen()) openList();
    if (isOpen()) mark(STEP[e.key]);
  } else if (isOpen() && e.key === 'Enter') {
    e.preventDefault(); // the page is not saved yet
    const row = rows().find(isMarked);
    if (row) row.click(); else closeList();
  } else if (isOpen() && e.key === 'Escape') {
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
