// Everything before the diary opens: the address of the database, the sign-in, the diary code of a new device,
// and the passcode each time.
// There is no "create account" on purpose: sign-ups are turned off in Supabase and people are added in its dashboard.
import * as data from './data.js';
import { makeCode, readCode, showCode } from './lock.js';
import { MIN_WORD } from './rules.js';
import { HTTP, isOffline } from './supa.js';
import { esc } from './text.js';
import { diaryTitle, field, wordField } from './ui.js';

const LINK_TYPES = ['invite', 'recovery'];
const SETUP = 'setup'; // the part of a link that has the address of the database

const page = (inner) => { document.getElementById('main').innerHTML = `<div class="signin">${inner}<p id="say" role="alert"></p></div>`; };
const say = (text) => { document.getElementById('say').textContent = text; };

/** Shows a form and resolves when `work` has succeeded. The reason is shown when it fails. */
const form = (inner, work) => new Promise((resolve) => {
  page(inner);
  document.querySelector('.signin form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const button = e.target.querySelector('button');
    button.disabled = true;
    say('');
    try { resolve(await work(new FormData(e.target))); } catch (err) { say(isOffline(err) ? 'You need internet for this.' : err.message); }
    button.disabled = false;
  });
});

// ---------- the address of the database ----------

const isConnection = (to) => /^https?:\/\/[^\s/]+\/?$/.test(to?.url ?? '') && Boolean(to.publishableKey);
/** A link that saves typing the address on another device. It has no secret: the sign-in and the diary code are still needed. */
export const setupLink = () => `${location.origin}${location.pathname}#${SETUP}=${encodeURIComponent(btoa(JSON.stringify(data.connection.load())))}`;

/** Reads what a link put after '#', and cleans the address. */
function readHash() {
  const hash = new URLSearchParams(location.hash.slice(1));
  if (!['access_token', 'error_description', SETUP].some((name) => hash.has(name))) return null;
  history.replaceState(null, '', `${location.pathname}#/`);
  return hash;
}

/** The address in a link from Add a device, or null when there is none or the link was cut. */
function readSetup(params) {
  if (!params?.has(SETUP)) return null;
  try { const to = JSON.parse(atob(params.get(SETUP))); return isConnection(to) ? to : null; } catch { return null; }
}

async function chooseConnection(link) {
  if (window.DIARY_SUPABASE) data.connection.save(window.DIARY_SUPABASE);
  if (data.connection.load()) return; // a link never changes the address of a device that has one
  const sent = readSetup(link);
  if (sent) return data.connection.save(sent);
  await form(`<h1>${diaryTitle(data.title())}</h1><p>This device does not know your diary yet. On a device you already use, choose <b>Settings → Add a device</b> and paste the link here. For the first device, fill in both fields: they are in Supabase under Project Settings.</p><form>
    ${field('Link, or Project URL', 'url', { type: 'url', required: true, attrs: 'placeholder="https://….supabase.co" autocomplete="off"' })}
    ${field('Publishable key', 'key', { attrs: 'placeholder="sb_publishable_…" autocomplete="off"', hint: 'Leave this empty when you paste a link' })}
    <button class="btn primary">Continue</button></form>`, (values) => {
    const address = values.get('url').trim();
    const to = readSetup(new URLSearchParams(address.split('#')[1])) ?? { url: address, publishableKey: values.get('key').trim() };
    if (!isConnection(to)) throw new Error('Paste the whole link, or fill in a Project URL like https://name.supabase.co and the key.');
    data.connection.save(to);
  });
}

// ---------- sign in ----------

const choosePassword = () => form(`<h1>Choose a password</h1><p>Signed in as ${esc(data.db.user.email)}.</p><form>
  ${field('Password', 'password', { type: 'password', required: true, attrs: 'minlength="8" autocomplete="new-password"', hint: 'At least 8 characters' })}
  <button class="btn primary">Save</button></form>`, (values) => data.db.setPassword(values.get('password')));

function signIn(notice) {
  const done = form(`<h1>${diaryTitle(data.title())}</h1><form>
    ${field('Email', 'email', { type: 'email', required: true, attrs: 'autocomplete="email"' })}
    ${field('Password', 'password', { type: 'password', required: true, attrs: 'autocomplete="current-password"' })}
    <button class="btn primary">Sign in</button></form><button class="link" id="forgot">Forgot password?</button>`, async (values) => {
    try {
      await data.db.signIn(values.get('email').trim(), values.get('password'));
    } catch (err) {
      throw err.status === HTTP.BAD_REQUEST ? new Error('Wrong email or password.') : err;
    }
  });
  say(notice);
  document.getElementById('forgot').addEventListener('click', async () => {
    const email = document.getElementById('f-email').value.trim();
    if (!email) return say('Type your email first.');
    try {
      await data.db.sendReset(email, location.origin + location.pathname);
      say(`If ${email} has an account, a link to choose a new password is on its way.`);
    } catch (err) {
      say(err.message);
    }
  });
  return done;
}

async function useEmailLink(link) {
  if (link?.has('error_description')) return `That link did not work: ${link.get('error_description')}`;
  if (!link?.has('access_token')) return '';
  try {
    await data.db.useLinkTokens(link);
  } catch (err) {
    return `That link did not work: ${err.message}`;
  }
  if (LINK_TYPES.includes(link.get('type'))) await choosePassword();
  return '';
}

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
  await chooseConnection(link);
  data.connect(data.connection.load());
  const notice = await useEmailLink(link);
  if (!data.db.user) await signIn(notice);
  if (await data.hasPasscode()) {
    if (!await typePasscode()) await typeCode(true);
    return;
  }
  page('<p class="loading">Looking for your diary…</p>');
  await (await data.hasDiary() ? typeCode(false) : newCode());
}
