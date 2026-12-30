// Names and limits used by the website, the tests and the build.

export const TABLE = { VAULT: 'diary_vault', PAGES: 'diary_pages', SETTINGS: 'diary_settings' };
export const BUCKET = 'diary-files';

export const WEATHER = { SUNNY: 'sunny', CLOUDY: 'cloudy', RAINY: 'rainy', COLD: 'cold' };
export const WEATHER_LABEL = { [WEATHER.SUNNY]: ['☀️', 'Sunny'], [WEATHER.CLOUDY]: ['☁️', 'Cloudy'], [WEATHER.RAINY]: ['☔', 'Rainy'], [WEATHER.COLD]: ['❄️', 'Cold'] };

export const MOOD = { LOVED: 'loved', HAPPY: 'happy', CALM: 'calm', TIRED: 'tired', SAD: 'sad', ANGRY: 'angry' };
export const MOOD_LABEL = { [MOOD.LOVED]: ['🥰', 'Loved'], [MOOD.HAPPY]: ['😊', 'Happy'], [MOOD.CALM]: ['😌', 'Calm'], [MOOD.TIRED]: ['😴', 'Tired'], [MOOD.SAD]: ['😢', 'Sad'], [MOOD.ANGRY]: ['😠', 'Angry'] };

export const FILE_TYPE = { JPEG: 'image/jpeg', PNG: 'image/png', GIF: 'image/gif', WEBP: 'image/webp', SVG: 'image/svg+xml', MP3: 'audio/mpeg' };
export const isSound = (type) => type === FILE_TYPE.MP3;
export const EXTENSION = { [FILE_TYPE.JPEG]: 'jpeg', [FILE_TYPE.PNG]: 'png', [FILE_TYPE.GIF]: 'gif', [FILE_TYPE.WEBP]: 'webp', [FILE_TYPE.SVG]: 'svg', [FILE_TYPE.MP3]: 'mp3' };

/** New Year pages have a lock of their own. */
export const isSecret = (page) => page.year !== null;
export const YEAR = { MIN: 1900, MAX: 2100 };
export const MIN_WORD = 6; // letters or digits in the secret word and in the passcode

/** The title of the diary until you choose another one, and the short one that a phone always shows. */
export const TITLE = { DEFAULT: 'My Diary', PHONE: 'Diary', MAX_LETTERS: 30 };

/** The themes. The pictures of a theme start with its name. */
export const LOOK = { ROSE: 'rose', CAPYBARA: 'capybara', RACCOON: 'raccoon', RED_PANDA: 'red-panda' };

/** The fonts for titles, buttons and what you write. fonts.css has a rule for each. */
export const FONT = { GARAMOND: 'garamond', LORA: 'lora', PLAYFAIR: 'playfair', NUNITO: 'nunito', QUICKSAND: 'quicksand', PATRICK_HAND: 'patrick-hand', MALI: 'mali', DANCING_SCRIPT: 'dancing-script' };

/** The lists beside a page on a wide screen: with titles, or narrow. The page takes the rest of the screen. */
export const VIEW = { LISTS: 'lists', FULL: 'full' };

/** The parts of a page that you write. Everything here is locked before it is sent. */
export const emptyPage = (date) => ({
  date, // null while the day of an old page is not known
  title: '', address: '', text: '', weather: null, mood: null, favorite: false,
  files: [], // photos and sounds: { id, type, width, height, isSecret, shown }. `shown` is the width you gave a photo on the page
  origin: null, // for old pages: { id, name, folder, choices }
  year: null, // only a New Year page has one: the year it welcomes
});
