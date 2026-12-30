// Makes app/world.js and app/cities.js, the map that is in the app. They are in git, so this is only needed for newer data.
//   node scripts/make-map.js <folder>
// The folder needs these files:
//   ne_50m_land.geojson and ne_50m_admin_0_boundary_lines_land.geojson   https://github.com/nvkelso/natural-earth-vector (geojson/)
//   cities15000.txt and admin1CodesASCII.txt                              https://download.geonames.org/export/dump/
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { WORLD, toMap } from '../app/places.js';

const APP = new URL('../app/', import.meta.url).pathname;
const DETAIL = 3; // map steps that a line may be off. More makes the file smaller and the coast rougher
const MIN_POINTS = 3; // smaller islands are gone after the lines are made simpler
const OTHER_NAMES = { 1566083: ['Sài Gòn'] }; // GeoNames id: names people use that are not the main one

const folder = process.argv[2];
if (!folder) throw new Error('Give the folder with the map files.');
const read = (name) => readFileSync(join(folder, name), 'utf8');

// ---------- outlines ----------

function distance([x, y], [ax, ay], [bx, by]) {
  const length = (bx - ax) ** 2 + (by - ay) ** 2;
  const t = length ? Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / length)) : 0;
  return Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay));
}
/** Leaves out points that are almost on the line between their neighbours. */
function simplify(points) {
  if (points.length < 3) return points;
  let far = 0;
  let at = 0;
  for (let i = 1; i < points.length - 1; i++) {
    const d = distance(points[i], points[0], points.at(-1));
    if (d > far) { far = d; at = i; }
  }
  return far <= DETAIL ? [points[0], points.at(-1)] : [...simplify(points.slice(0, at + 1)).slice(0, -1), ...simplify(points.slice(at))];
}
/** One line as an SVG path. Each point is written as the step from the one before, which is shorter. */
function path(line, end) {
  const points = simplify(line.map(([lon, lat]) => { const { x, y } = toMap({ lon, lat: Math.max(lat, -85) }); return [Math.round(x), Math.round(y)]; }));
  if (points.every(([, y]) => y > WORLD.height) || (end && points.length <= MIN_POINTS)) return '';
  const steps = points.slice(1).map(([x, y], i) => `${x - points[i][0]} ${y - points[i][1]}`).join(' ').replaceAll(' -', '-');
  return `M${points[0].join(' ')}l${steps}${end}`;
}
const shapes = (name) => JSON.parse(read(name)).features.map((one) => one.geometry);
const rings = ({ type, coordinates }) => (type === 'Polygon' ? coordinates : coordinates.flat());
const lines = ({ type, coordinates }) => (type === 'LineString' ? [coordinates] : coordinates);
const land = shapes('ne_50m_land.geojson').flatMap(rings).map((line) => path(line, 'z')).join('');
const borders = shapes('ne_50m_admin_0_boundary_lines_land.geojson').flatMap(lines).map((line) => path(line, '')).join('');
writeFileSync(join(APP, 'world.js'), `// Made by scripts/make-map.js from Natural Earth: the outlines of the land and the borders of countries, as SVG paths.
export const LAND = '${land}';
export const BORDERS = '${borders}';
`);

// ---------- cities ----------

const regionNames = new Map(read('admin1CodesASCII.txt').trim().split('\n').map((line) => line.split('\t')).map(([code, name]) => [code, name]));
const regions = [''];
const regionAt = new Map([['', 0]]);
const cities = read('cities15000.txt').trim().split('\n').map((line) => line.split('\t')).sort((a, b) => b[14] - a[14]).flatMap((row) => {
  const [id, name, , , lat, lon, , , country, , code] = row;
  const region = regionNames.get(`${country}.${code}`) ?? '';
  if (!regionAt.has(region)) { regionAt.set(region, regions.length); regions.push(region); }
  const main = name.replaceAll('Ð', 'Đ'); // the Icelandic letter looks the same as the Vietnamese one
  return [main, ...(OTHER_NAMES[id] ?? [])].map((one) => [one, regionAt.get(region), country, Number(lat).toFixed(2), Number(lon).toFixed(2)].join('|'));
});
writeFileSync(join(APP, 'cities.js'), `// Made by scripts/make-map.js from GeoNames (geonames.org, CC BY 4.0): cities with more than 15,000 people, the largest first.
export const REGIONS = ${JSON.stringify(regions)};
// name|number of the region|country|latitude|longitude
export const CITIES = ${JSON.stringify(cities.join('\n'))};
`);
console.log(`land ${land.length}, borders ${borders.length} letters, ${cities.length} cities`);
