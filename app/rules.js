// Names and limits used by the website, the tests and the build.

import { STYLE } from './text.js';

export const TABLE = { VAULT: 'diary_vault', PAGES: 'diary_pages', SETTINGS: 'diary_settings' };
export const BUCKET = 'diary-files';

export const WEATHER = { SUNNY: 'sunny', CLOUDY: 'cloudy', LIGHT_RAIN: 'light-rain', RAINY: 'rainy', HEAVY_RAIN: 'heavy-rain', THUNDER: 'thunder', COLD: 'cold' };
export const WEATHER_LABEL = { [WEATHER.SUNNY]: 'Sunny', [WEATHER.CLOUDY]: 'Cloudy', [WEATHER.LIGHT_RAIN]: 'Light rain', [WEATHER.RAINY]: 'Rainy', [WEATHER.HEAVY_RAIN]: 'Heavy rain', [WEATHER.THUNDER]: 'Rain with thunder', [WEATHER.COLD]: 'Cold' };

export const MOOD = { LOVED: 'loved', HAPPY: 'happy', CALM: 'calm', TIRED: 'tired', SAD: 'sad', ANGRY: 'angry' };
export const MOOD_LABEL = { [MOOD.LOVED]: 'Loved', [MOOD.HAPPY]: 'Happy', [MOOD.CALM]: 'Calm', [MOOD.TIRED]: 'Tired', [MOOD.SAD]: 'Sad', [MOOD.ANGRY]: 'Angry' };

export const FILE_TYPE = { JPEG: 'image/jpeg', PNG: 'image/png', GIF: 'image/gif', WEBP: 'image/webp', SVG: 'image/svg+xml', MP3: 'audio/mpeg' };
export const isSound = (type) => type === FILE_TYPE.MP3;
export const EXTENSION = { [FILE_TYPE.JPEG]: 'jpeg', [FILE_TYPE.PNG]: 'png', [FILE_TYPE.GIF]: 'gif', [FILE_TYPE.WEBP]: 'webp', [FILE_TYPE.SVG]: 'svg', [FILE_TYPE.MP3]: 'mp3' };

/** New Year pages have a lock of their own. */
export const isSecret = (page) => page.year !== null;
export const YEAR = { MIN: 1900, MAX: 2100 };
export const MIN_WORD = 6; // letters or digits in the secret word and in the passcode

/** The colors for highlight and text until you choose your own. */
export const START_COLOR = { [STYLE.HIGHLIGHT]: '#ffe08f', [STYLE.COLOR]: '#c8102e' };

/** The title of the diary until you choose another one, and the short one that a phone always shows. */
export const TITLE = { DEFAULT: 'My Diary', PHONE: 'Diary', MAX_LETTERS: 30 };

/** The lists beside a page on a wide screen: with titles, or narrow. The page takes the rest of the screen. */
export const VIEW = { LISTS: 'lists', FULL: 'full' };
/** What the calendar shows. */
export const CALENDAR = { DIARY: 'diary', TODO: 'todo' };

/** The parts of a page that you write. Everything here is locked before it is sent. */
export const emptyPage = (date) => ({
  date, // null while the day of an old page is not known
  title: '', address: '', text: '', weather: null, mood: null, favorite: false,
  files: [], // photos and sounds: { id, type, width, height, isSecret, shown }. `shown` is the width you gave a photo on the page
  origin: null, // for old pages: { id, name, folder, choices }
  year: null, // only a New Year page has one: the year it welcomes
});
