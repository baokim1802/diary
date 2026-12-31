// Everything before the diary opens: the sign-in, the diary code of a new device, and the passcode each time.
import * as data from './data.js';
import { makeCode, readCode, showCode } from './lock.js';
import { field } from './parts.js';
import { MIN_WORD } from './rules.js';
import { chooseConnection, form, page, readHash, signIn } from './sign-in.js';
import { diaryTitle, wordField } from './ui.js';

// ---------- the diary code ----------

const NO_CODE = 'A diary code has 28 letters and digits.';
const codeField = (label, hint = '') => field(label, 'code', { required: true, attrs: 'autocomplete="off" autocapitalize="characters" spellcheck="false" class="code"', hint });
export function codeFrom(text) {
  const code = readCode(text);
  if (!code) throw new Error(NO_CODE);
  return code;
}

const passcodeFields = () => wordField('Passcode for this device', 'passcode', `At least ${MIN_WORD} letters or digits, and not your New Year word. The diary asks for it each time it opens here`) + wordField('The same passcode again', 'again');
/** The fields that choose a passcode with the diary code. */
export const newPasscodeFields = () => codeField('Diary code', 'Small letters are fine, and you can leave out the lines') + passcodeFields();
export function passcodeFrom(values) {
  const passcode = values.get('passcode');
  if (passcode !== values.get('again')) throw new Error('The two passcodes are not the same.');
  return passcode;
}

/** Opens the diary with the diary code and chooses a passcode: on a new device, or when the passcode is forgotten. */
function typeCode(isForgotten) {
  const done = form(`<h1>${isForgotten ? 'A new passcode' : 'Open your diary here'}</h1><p>Type your diary code, and choose a passcode for this device. After that, the passcode is enough here.</p><form>
    ${newPasscodeFields()}
    <button class="btn primary">Open my diary</button></form>${isForgotten ? '<button class="link" id="back">Back</button>' : ''}`, (values) => data.openDiary(codeFrom(values.get('code')), passcodeFrom(values)));
  document.getElementById('back')?.addEventListener('click', () => location.reload());
  return done;
}

/** Asks for the passcode. Resolves to false when it is forgotten. */
function typePasscode() {
  const opened = form(`<h1>${diaryTitle(data.title())}</h1><form>${wordField('Passcode', 'passcode')}<button class="btn primary">Open</button></form><button class="link" id="forgot">I forgot the passcode</button>`, async (values) => {
    await data.openWithPasscode(values.get('passcode'));
    return true;
  });
  document.getElementById('f-passcode').focus();
  return Promise.race([opened, new Promise((resolve) => document.getElementById('forgot').addEventListener('click', () => resolve(false)))]);
}

async function newCode() {
  const code = makeCode();
  await form(`<h1>Your diary code</h1><p>This code opens your diary on a new device. Write it down or save it in a password manager, <b>in two places</b>.</p>
    <p class="big-code">${showCode(code)}</p>
    <p>It is shown only now and is not saved anywhere. If you lose it and all your devices, <b>nobody can open the diary again</b>.</p><form>
    ${codeField('Type or paste it from where you saved it')}${passcodeFields()}
    <button class="btn primary">I saved it, open my diary</button></form>`, async (values) => {
    if (codeFrom(values.get('code')) !== code) throw new Error('This is not the same code. Check what you saved.');
    await data.createDiary(code, passcodeFrom(values));
  });
}

/** Resolves once this device may open the diary. */
export async function openDevice() {
  const link = readHash();
  const title = diaryTitle(data.title());
  await chooseConnection(data.connection, link, title, 'your diary');
  data.connect(data.connection.load());
  await signIn(data.db, link, title);
  if (await data.hasPasscode()) {
    if (!await typePasscode()) await typeCode(true);
    return;
  }
  page('<p class="loading">Looking for your diary…</p>');
  await (await data.hasDiary() ? typeCode(false) : newCode());
}
