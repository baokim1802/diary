// The map: a flower on each place, the list of places, their addresses, and choosing where a place is.
// Nothing is asked from a map service. The outlines and the list of cities are files of this app.
import * as data from './data.js';
import { yearOf } from './dates.js';
import { row } from './pages.js';
import { MAX_ADDRESS, MAX_PLACE, WORLD, aboutAddresses, addressesOn, citiesLike, citiesNamed, groupPins, inheritSpot, isSamePlace, readCities, realFirst, toMap, toSpot, withAddress, withSpot } from './places.js';
import { closeSheet, empty, esc, field, openSheet, plural, toast } from './parts.js';

const MAPS = 'https://www.google.com/maps/search/?api=1&query='; // opened only when you press the link
const MAX_ZOOM = 20; // pixels for one step of the map: close enough to tell two neighbouring towns apart
const CITY_ZOOM = 0.6; // how close the map goes to one place
const ZOOM_STEP = 2; // for the + and - buttons
const WHEEL_SPEED = 0.0016;
const NEAR = 90; // pixels. Flowers that are closer than this become one, so their names do not cover each other
const ROOM = 70; // pixels to keep free around the places when the map moves to them
const DRAG = 6; // pixels. A smaller move is a press
const FLY_MS = 450;
const SMALLEST = 24; // pixels of a flower with one page
const GROW = 4.5; // pixels that a flower gets for twice as many pages
const MAX_CITIES = 12;
// Numbers of the flowers in style.css, in an order that keeps colors that look alike apart.
const FLOWERS = [8, 10, 3, 9, 0, 4, 6, 7, 2, 5, 1];

let view = null; // the middle of the map and the pixels for one step: { x, y, zoom }. null shows the whole world
let chosen = null; // the name of the place that is open in the list
let together = null; // names of places on the same spot, after you pressed their flower
let picking = null; // the name of the place whose spot you press next
let spotted = []; // the places that have a spot, kept so that moving the map stays quick
let flowers = new Map(); // the name of a place on the map -> the class of its flower
let groups = []; // the flowers that are on the map now
let cities = null;
let afterDraw = () => {};

const $ = (selector) => document.querySelector(selector);
const box = () => $('.world');
const { places } = data;
const named = (list, name) => list.find((place) => isSamePlace(place.name, name));
async function loadCities() {
  cities ??= readCities(await import('./cities.js'));
  return cities;
}

// ---------- the screen ----------

export function screen() {
  return `<div class="page map"><div class="top"><h1>Map</h1></div>
    <div class="map-parts"><div class="world" aria-label="World map"><svg preserveAspectRatio="none" aria-hidden="true"><path class="land"/><path class="borders"/></svg><div class="spots"></div>
      <p class="pick" role="status" hidden></p>
      <div class="zoom"><button class="icon" data-do="zoom-in" aria-label="Closer" title="Closer">+</button><button class="icon" data-do="zoom-out" aria-label="Farther" title="Farther">−</button><button class="icon" data-do="zoom-world" aria-label="The whole world" title="The whole world"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM1.5 8h13M8 1.5c4 4 4 9 0 13M8 1.5c-4 4-4 9 0 13"/></svg></button></div></div>
    <section class="places"></section></div></div>`;
}

/** Fills the screen after it is on the page. `drawn` is called each time the list is new, so its photos can be opened. With a `name` it opens that place. */
export async function start(drawn, name) {
  afterDraw = drawn;
  listen(box());
  if (name) openPlace(name); else draw();
  const { LAND, BORDERS } = await import('./world.js');
  $('.world .land')?.setAttribute('d', LAND);
  $('.world .borders')?.setAttribute('d', BORDERS);
}
/** Gives the places a flower in turn, so all kinds are on the map. The place you wrote from first is the first one, so a new place does not change the others. */
function chooseFlowers(list) {
  const oldestFirst = list.toSorted((a, b) => a.pages[0].date.localeCompare(b.pages[0].date) || a.name.localeCompare(b.name));
  return new Map(oldestFirst.map(({ name }, i) => [name, `flower${FLOWERS[i % FLOWERS.length]}`]));
}
function draw() {
  spotted = places().filter((place) => place.spot);
  flowers = chooseFlowers(spotted);
  drawMap();
  $('.places').innerHTML = list();
  $('.places').scrollTop = 0;
  afterDraw();
}

// ---------- the list ----------

function list() {
  const all = places();
  const open = chosen && named(all, chosen);
  if (open) return onePlace(open);
  if (!all.length) return empty('No places yet. Write one in “Location” of a page.');
  const shown = realFirst(together ? all.filter((place) => together.some((name) => isSamePlace(name, place.name))) : all, (place) => addressesOf(place).length > 0);
  const [onMap, offMap] = [shown.filter((place) => place.spot), shown.filter((place) => !place.spot)];
  const item = (place) => { const { name, pages, spot } = place; return `<li><input type="checkbox" name="place" value="${esc(name)}" aria-label="Choose ${esc(name)}"><button type="button" class="${spot ? 'place' : ''}" data-do="open-place" data-name="${esc(name)}">${esc(name)}<small>${esc(aboutAddresses(addressesOf(place)))}</small></button><small>${pages.length}</small></li>`; };
  return `<header><h2>${together ? 'On this spot' : plural(all.length, 'place')}</h2>${together ? '<button class="link" data-do="all-places">All places</button>' : ''}</header>
    ${all.some((place) => !place.spot) && !together ? '<button class="btn" data-do="find-places">Find places on the map</button>' : ''}
    <small>To correct a name on all of its pages, tick it. You can tick several that are the same place.</small>
    <form data-form="rename-places"><ul>${onMap.map(item).join('')}</ul>${offMap.length ? `<h3>Not on the map</h3><ul>${offMap.map(item).join('')}</ul>` : ''}
      <div class="new-name">${field('The right name', 'to', { required: true, attrs: `maxlength="${MAX_PLACE}" autocomplete="off" list="place-names"` })}<button class="btn primary">Change</button></div>
      <datalist id="place-names">${all.map(({ name }) => `<option value="${esc(name)}">`).join('')}</datalist></form>`;
}

const addressesOf = ({ pages }) => addressesOn(pages, data.book().ofPage);
const addressLine = (name, { address, pages }) => `<li class="address">${esc(address)}<div><small>${plural(pages.length, 'page')}</small><a href="${esc(MAPS + encodeURIComponent(address))}" target="_blank" rel="noopener noreferrer">Open in Google Maps</a><button class="link" data-do="edit-address" data-name="${esc(name)}" data-address="${esc(address)}">Change</button></div></li>`;

function onePlace({ name, pages, spot }) {
  const years = [...new Set(pages.map((page) => yearOf(page.date)))].toReversed();
  const addresses = addressesOf({ pages });
  return `<header><h2 class="place">${esc(name)}</h2><button class="link" data-do="all-places">All places</button></header>
    <small>${plural(pages.length, 'page')}${spot ? '' : ', not on the map yet'}</small>
    <div class="row"><button class="btn" data-do="choose-spot" data-name="${esc(name)}">${spot ? 'Move it' : 'Put it on the map'}</button>${spot ? `<button class="link" data-do="remove-spot" data-name="${esc(name)}">Take it off the map</button>` : ''}</div>
    <section><h3>${addresses.length > 1 ? 'Addresses' : 'Address'}</h3>${addresses.length ? `<ul class="addresses">${addresses.map((one) => addressLine(name, one)).join('')}</ul>`
      : `<p class="address">No address yet.</p><div class="row"><button class="btn" data-do="edit-address" data-name="${esc(name)}" data-address="">Add an address</button></div>`}</section>
    ${years.map((year, i) => { const here = pages.filter((page) => yearOf(page.date) === year).toReversed(); return `<details ${i ? '' : 'open'}><summary>${year}<small>${here.length}</small></summary><div class="rows">${here.map((page) => row(page, { full: true })).join('')}</div></details>`; }).join('')}`;
}

function openPlace(name) {
  chosen = name;
  const place = named(places(), name);
  draw();
  if (place?.spot) flyTo([place]);
}

// ---------- moving the map ----------

const size = () => ({ width: box().clientWidth, height: box().clientHeight });
const worldZoom = () => { const { width, height } = size(); return Math.min(width / WORLD.width, height / WORLD.height); };
const worldView = () => ({ x: WORLD.width / 2, y: WORLD.height / 2, zoom: worldZoom() });
const between = (n, min, max) => Math.max(min, Math.min(max, n));

/** Keeps the map on the screen: no closer or farther than allowed, and no empty side while the map is larger than its box. */
function inside({ x, y, zoom }) {
  const closer = between(zoom, worldZoom(), MAX_ZOOM);
  const { width, height } = size();
  const along = (at, whole, pixels) => { const half = pixels / closer / 2; return half * 2 >= whole ? whole / 2 : between(at, half, whole - half); };
  return { x: along(x, WORLD.width, width), y: along(y, WORLD.height, height), zoom: closer };
}
const now = () => view ?? worldView();
const onScreen = (point) => { const { x, y, zoom } = now(); const { width, height } = size(); return { x: (point.x - x) * zoom + width / 2, y: (point.y - y) * zoom + height / 2 }; };
const onMap = (point) => { const { x, y, zoom } = now(); const { width, height } = size(); return { x: (point.x - width / 2) / zoom + x, y: (point.y - height / 2) / zoom + y }; };

function moveTo(next) {
  view = inside(next);
  drawMap();
}
/** Goes closer or farther while the point under the finger stays where it is. */
function zoomAt(point, times) {
  const fixed = onMap(point);
  const zoom = between(now().zoom * times, worldZoom(), MAX_ZOOM);
  const { width, height } = size();
  moveTo({ x: fixed.x - (point.x - width / 2) / zoom, y: fixed.y - (point.y - height / 2) / zoom, zoom });
}
const zoomMiddle = (times) => { const { width, height } = size(); const from = now(); stopFlying(); fly({ ...from, zoom: from.zoom * times }, { x: width / 2, y: height / 2 }); };

let flying = 0;
const stopFlying = () => { cancelAnimationFrame(flying); };
function fly(to) {
  stopFlying();
  const from = now();
  const goal = inside(to);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const began = performance.now();
  const step = (time) => {
    if (!box()) return;
    const t = still ? 1 : between((time - began) / FLY_MS, 0, 1);
    const part = 1 - (1 - t) ** 3;
    const zoom = from.zoom * (goal.zoom / from.zoom) ** part;
    // The middle moves with the zoom, so the goal does not run off the screen on the way.
    const way = goal.zoom === from.zoom ? part : (1 / from.zoom - 1 / zoom) / (1 / from.zoom - 1 / goal.zoom);
    moveTo({ x: from.x + (goal.x - from.x) * way, y: from.y + (goal.y - from.y) * way, zoom });
    if (t < 1) flying = requestAnimationFrame(step);
  };
  flying = requestAnimationFrame(step);
}
/** Moves the map so that all of these places are on it. */
function flyTo(list) {
  const points = list.map((place) => toMap(place.spot));
  const [left, right, top, bottom] = [Math.min(...points.map((p) => p.x)), Math.max(...points.map((p) => p.x)), Math.min(...points.map((p) => p.y)), Math.max(...points.map((p) => p.y))];
  const { width, height } = size();
  const fits = Math.min((width - ROOM * 2) / (right - left), (height - ROOM * 2) / (bottom - top)); // Infinity for one place
  fly({ x: (left + right) / 2, y: (top + bottom) / 2, zoom: list.length === 1 ? Math.max(CITY_ZOOM, now().zoom) : fits });
}

// ---------- drawing the map ----------

function drawMap() {
  const { width, height } = size();
  if (!width) return;
  if (view) view = inside(view);
  const { x, y, zoom } = now();
  $('.world > svg').setAttribute('viewBox', `${x - width / zoom / 2} ${y - height / zoom / 2} ${width / zoom} ${height / zoom}`);
  const pins = spotted.map((place) => ({ ...onScreen(toMap(place.spot)), place }));
  groups = groupPins(pins, NEAR);
  $('.spots').innerHTML = groups.map((group, i) => {
    const count = group.pins.reduce((n, pin) => n + pin.place.pages.length, 0);
    const { name } = group.pins[0].place;
    const more = group.pins.length > 1 ? ` +${group.pins.length - 1}` : '';
    const isChosen = chosen && group.pins.some((pin) => isSamePlace(pin.place.name, chosen));
    return `<button class="spot ${flowers.get(name)}" data-do="open-spot" data-at="${i}" ${isChosen ? 'aria-current="true"' : ''} style="left: ${group.x}px; top: ${group.y}px; --size: ${Math.round(SMALLEST + GROW * Math.log2(count))}px" aria-label="${esc(name)}${more ? ` and ${group.pins.length - 1} more` : ''}, ${plural(count, 'page')}"><span>${esc(name)}${more}</span></button>`;
  }).join('');
  $('.pick').hidden = !picking;
  if (picking) $('.pick').innerHTML = `Go closer and press the spot of <b>${esc(picking)}</b>. <button class="link" data-do="stop-picking">Cancel</button>`;
}

function listen(el) {
  const fingers = new Map();
  let moved = false;
  const point = (e) => { const { left, top } = el.getBoundingClientRect(); return { x: e.clientX - left, y: e.clientY - top }; };
  const middle = () => { const all = [...fingers.values()]; return { x: all.reduce((n, p) => n + p.x, 0) / all.length, y: all.reduce((n, p) => n + p.y, 0) / all.length }; };
  const apart = () => { const [a, b] = fingers.values(); return b ? Math.hypot(a.x - b.x, a.y - b.y) : 0; };
  el.addEventListener('pointerdown', (e) => {
    if (e.target.closest('.zoom, .pick')) return;
    stopFlying();
    if (!fingers.size) moved = false;
    fingers.set(e.pointerId, point(e));
  });
  el.addEventListener('pointermove', (e) => {
    const before = fingers.get(e.pointerId);
    if (!before) return;
    const next = point(e);
    if (!moved && Math.hypot(next.x - before.x, next.y - before.y) < DRAG) return;
    if (!moved) { moved = true; for (const id of fingers.keys()) el.setPointerCapture(id); }
    const [from, wide] = [middle(), apart()];
    fingers.set(e.pointerId, next);
    const to = middle();
    const { x, y, zoom } = now();
    moveTo({ x: x - (to.x - from.x) / zoom, y: y - (to.y - from.y) / zoom, zoom });
    if (wide && apart()) zoomAt(to, apart() / wide);
  });
  for (const name of ['pointerup', 'pointercancel', 'pointerleave']) el.addEventListener(name, (e) => fingers.delete(e.pointerId));
  el.addEventListener('wheel', (e) => { e.preventDefault(); stopFlying(); zoomAt(point(e), Math.exp(-e.deltaY * WHEEL_SPEED)); }, { passive: false });
  el.addEventListener('click', (e) => {
    if (!picking || moved || e.target.closest('.zoom, .pick')) return;
    e.stopPropagation(); // a flower under the finger does not open now
    saveSpot(picking, toSpot(onMap(point(e)))).catch((err) => toast(err.message, true));
  });
  new ResizeObserver(() => { if (el.isConnected) drawMap(); }).observe(el);
}

// ---------- where a place is ----------

async function saveSpot(name, spot) {
  const { places: spots, visited } = data.settings;
  await data.saveSettings({ places: withSpot(spots, name, spot), ...(!spot && { visited: visited.filter((one) => !isSamePlace(one.name, name)) }) });
  picking = null;
  closeSheet();
  if (spot) openPlace(name); else draw();
  toast(spot ? `${name} is on the map.` : `${name} is not on the map any more.`);
}

/** The pages that get a new name. A page that has exactly this name already is left out. */
export const pagesToRename = (names, to) => places().filter((place) => names.some((name) => isSamePlace(name, place.name))).flatMap((place) => place.pages).filter((page) => page.title !== to);
/** The new name takes the spot of an old one on the map when it has none, and all spots where you were. */
export async function renameSpots(names, to) {
  const { places: spots, visited } = data.settings;
  const isOld = (spot) => names.some((name) => isSamePlace(name, spot.name));
  const places = inheritSpot(spots, names, to);
  if (places !== spots || visited.some(isOld)) await data.saveSettings({ places, visited: visited.map((spot) => (isOld(spot) ? { ...spot, name: to } : spot)) });
  chosen = null;
  together = null;
}

const NOWHERE = ''; // the choice to leave a place off the map
async function findSheet() {
  const all = await loadCities();
  const open = places().filter((place) => !place.spot).map((place) => ({ ...place, found: citiesNamed(all, place.name) }));
  const [known, unknown] = [open.filter((place) => place.found.length), open.filter((place) => !place.found.length)];
  const options = (found) => found.map((city) => `<option value="${city.lat},${city.lon}">${esc(city.label)}</option>`).join('');
  openSheet('Find places on the map', `${known.length ? `<p>Check that each place is the right one.</p><form data-form="find-places" class="found">${known.map(({ name, pages, found }, i) => `<div><label for="found-${i}"><b>${esc(name)}</b> <small>${plural(pages.length, 'page')}</small></label><select id="found-${i}" name="${esc(name)}">${options(found)}<option value="${NOWHERE}">Leave it off the map</option></select></div>`).join('')}<footer><button class="btn primary">Put them on the map</button></footer></form>` : ''}
    ${unknown.length ? `<h3>Not in the list of cities</h3><p>${unknown.map(({ name }) => esc(name)).join(', ')}</p><small>If it is a short name, correct it in the list of places. For a small town, open it and press its spot on the map. The others can stay as they are.</small>` : ''}`);
}

async function spotSheet(name) {
  await loadCities();
  openSheet(`Where is ${name}?`, `${field('City', 'city', { value: name, attrs: 'autocomplete="off"' })}<div class="cities" data-name="${esc(name)}"></div>
    <footer><button class="btn" data-do="pick-spot" data-name="${esc(name)}">Press it on the map</button></footer>`);
  showCities(name);
}
/** The cities for what you typed in the sheet. */
export function showCities(typed) {
  const { name } = $('.cities').dataset;
  $('.cities').innerHTML = citiesLike(cities, typed, MAX_CITIES).map((city) => `<button class="chip" data-do="use-city" data-name="${esc(name)}" data-lat="${city.lat}" data-lon="${city.lon}">${esc(city.label)}</button>`).join('') || '<small>No city with this name. Try another name, or press the spot on the map.</small>';
}

// ---------- the addresses of a place ----------

/** The pages of a place that have this address themselves, and the older ones that only show it. */
function pagesWith(name, address) {
  const all = named(places(), name)?.pages ?? [];
  return { own: address ? all.filter((page) => page.address === address) : [], older: data.book().ofPlace(name) === address ? all.filter((page) => !page.address) : [] };
}
function addressSheet(name, address) {
  const { own, older } = pagesWith(name, address);
  const about = !address ? `All pages from ${name} will show it.`
    : own.length && older.length ? `${plural(own.length, 'page')} from ${name} ${own.length === 1 ? 'has' : 'have'} this address. ${plural(older.length, 'older page')} without an address ${older.length === 1 ? 'shows' : 'show'} it too.`
      : `It changes on ${plural(own.length + older.length, 'page')} from ${name}.`;
  const button = (action, label) => `<button type="button" class="btn" data-do="${action}" data-name="${esc(name)}" data-address="${esc(address)}">${label}</button>`;
  openSheet(address ? 'Change the address' : `The address of ${name}`, `<p>${esc(about)}</p>
    <form data-form="place-address" data-name="${esc(name)}" data-address="${esc(address)}">${field('Address', 'place-address', { value: address, required: true, attrs: `maxlength="${MAX_ADDRESS}" autocomplete="off"` })}<footer>${address ? button('remove-address', own.length && older.length ? 'Remove from all' : 'Remove it') : ''}${own.length && older.length ? button('remove-older', `Remove from the older ${older.length === 1 ? 'page' : 'pages'}`) : ''}<button class="btn primary">Save</button></footer></form>`);
}
/** Gives the address `to` to everything at a place that has the address `from`. An empty one removes it. */
async function saveAddress(name, from, to) {
  if (to === from) return closeSheet();
  const { own } = pagesWith(name, from);
  const drafts = new Set(await data.draftIds());
  const list = own.filter((page) => !drafts.has(page.id));
  const { done, problem } = await data.changePages(list, () => ({ address: to }));
  if (problem) throw problem;
  const isShared = data.book().ofPlace(name) === from; // the older pages show it
  const isHere = (spot) => isSamePlace(spot.name, name) && spot.address === from;
  const { visited } = data.settings;
  if (isShared || visited.some(isHere)) await data.saveSettings({ ...(isShared && { addresses: withAddress(data.addresses(), name, to) }), visited: visited.map((spot) => (isHere(spot) ? { ...spot, address: to } : spot)) });
  closeSheet();
  draw();
  const left = own.length - done;
  if (left) throw new Error(`${plural(left, 'page')} still ${left === 1 ? 'has' : 'have'} the old address, because of text that is not saved yet or a change on another device.`);
  toast(to ? 'The address is saved.' : 'The address is removed.');
}
async function removeOlder(name) {
  await data.saveSettings({ addresses: withAddress(data.addresses(), name, '') });
  closeSheet();
  draw();
  toast('Only the pages with this address of their own still show it.');
}

// ---------- what buttons do ----------

export const actions = {
  'zoom-in': () => zoomMiddle(ZOOM_STEP),
  'zoom-out': () => zoomMiddle(1 / ZOOM_STEP),
  'zoom-world': () => fly(worldView()),
  'open-place': ({ name }) => openPlace(name),
  'open-spot'({ at }) {
    const here = groups[at].pins.map((pin) => pin.place);
    if (here.length === 1) return openPlace(here[0].name);
    const points = here.map((place) => toMap(place.spot));
    const isOneSpot = points.every((p) => Math.hypot(p.x - points[0].x, p.y - points[0].y) * MAX_ZOOM < NEAR);
    if (!isOneSpot) return flyTo(here);
    chosen = null;
    together = here.map((place) => place.name);
    draw();
  },
  'all-places'() { chosen = null; together = null; draw(); },
  'find-places': findSheet,
  'choose-spot': ({ name }) => spotSheet(name),
  'use-city': ({ name, lat, lon }) => saveSpot(name, { lat: Number(lat), lon: Number(lon) }),
  'remove-spot': ({ name }) => saveSpot(name, null),
  'edit-address': ({ name, address }) => addressSheet(name, address),
  'remove-address': ({ name, address }) => saveAddress(name, address, ''),
  'remove-older': ({ name }) => removeOlder(name),
  'pick-spot'({ name }) { picking = name; closeSheet(); drawMap(); box().scrollIntoView({ block: 'nearest' }); },
  'stop-picking'() { picking = null; drawMap(); },
};
export const forms = {
  async 'find-places'(values) {
    let next = data.settings.places;
    for (const [name, spot] of values) if (spot !== NOWHERE) { const [lat, lon] = spot.split(',').map(Number); next = withSpot(next, name, { lat, lon }); }
    if (next !== data.settings.places) await data.saveSettings({ places: next });
    closeSheet();
    draw();
  },
  async 'place-address'(values, form) {
    const address = values.get('place-address').normalize('NFC').trim();
    if (!address) throw new Error('Write the address first.');
    await saveAddress(form.dataset.name, form.dataset.address, address);
  },
};
