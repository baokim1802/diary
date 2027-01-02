// The lock, the dates, the import and backup form, the search and the dictation helper.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as cityFile from '../app/cities.js';
import { addMonths, daysInMonth, isDay, makeDay, newYearOf, weekOf } from '../app/dates.js';
import { CHANGE, MAX_LETTERS, compare, fixDictation } from '../app/fix.js';
import { OPENS, changeCode, createVault, lock, lockForDevice, lockWithWord, makeCode, newYearKey, openWithWord, readCode, showCode, unlock } from '../app/lock.js';
import { backupNames, backupText, placeFiles, readFolder } from '../app/notes.js';
import { readName } from '../app/old-names.js';
import { esc } from '../app/parts.js';
import { WORLD, aboutAddresses, addressBook, addressesOn, citiesLike, citiesNamed, groupPins, hasPlace, inheritSpot, isRough, placesOf, readAddress, readCities, realFirst, spotNear, toMap, toSpot, withAddress, withSpot } from '../app/places.js';
import { FILE_TYPE, WEATHER, emptyPage } from '../app/rules.js';
import { addBelow, insert, plainOf, readLines, split, toggleStyle, vine, writeLines } from '../app/marks.js';
import { STYLE, countWords, fileMark, find, fromWriting, snippet, toHtml, toWriting } from '../app/text.js';
import { SKY, readTime, skyAt } from '../app/times.js';
import { createZip } from '../app/zip.js';

const LINE = 'Hôm nay trời mưa, đi ăn phở với bạn 🌧️';
const PASSCODE = '246810';
/** The diary key, opened the way a new device does it. */
const openVault = async (vault, code) => openWithWord(await lockForDevice(vault, code, PASSCODE), PASSCODE, OPENS.DEVICE);
const newDiary = async (code) => { const vault = await createVault(code); return { vault, key: await openVault(vault, code) }; };

test('the code opens the diary, also when it is typed in another way', async () => {
  const code = makeCode();
  const { key, vault } = await newDiary(code);
  const body = await lock(key, 'page-1', { text: LINE });
  assert.ok(!body.includes('mưa') && !JSON.stringify(vault).includes(code));
  const typed = showCode(code).toLowerCase().replaceAll('0', 'o').replaceAll('1', 'l').replaceAll('-', ' ');
  assert.equal(readCode(typed), code);
  assert.deepEqual(await unlock(await openVault(vault, readCode(typed)), 'page-1', body), { text: LINE });
});

test('nothing opens with another code, under another id, or after a change', async () => {
  const { key, vault } = await newDiary(makeCode());
  const body = await lock(key, 'page-1', { text: LINE });
  await assert.rejects(openVault(vault, makeCode()));
  await assert.rejects(unlock(key, 'page-2', body));
  const bytes = Buffer.from(body, 'base64');
  bytes[bytes.length - 1] ^= 1;
  await assert.rejects(unlock(key, 'page-1', bytes.toString('base64')));
  assert.notEqual(await lock(key, 'page-1', { text: LINE }), body); // the same text never looks the same
  assert.equal(key.extractable, false);
  assert.equal(readCode('ABCD'), null);
});

test('a new code opens the same diary and the old one stops', async () => {
  const [before, after] = [makeCode(), makeCode()];
  const { key, vault } = await newDiary(before);
  const body = await lock(key, 'a', { text: LINE });
  const changed = await changeCode(vault, before, after);
  assert.equal((await unlock(await openVault(changed, after), 'a', body)).text, LINE);
  await assert.rejects(openVault(changed, before));
  await assert.rejects(changeCode(vault, after, before));
});

test('a device keeps the diary key only locked with the passcode', async () => {
  const code = makeCode();
  const { key, vault } = await newDiary(code);
  const body = await lock(key, 'a', { text: LINE });
  const saved = await lockForDevice(vault, code, PASSCODE);
  assert.deepEqual(Object.keys(saved).sort(), ['lockedKey', 'rounds', 'salt']);
  assert.ok(!JSON.stringify(saved).includes(PASSCODE));
  assert.equal((await unlock(await openWithWord(saved, PASSCODE, OPENS.DEVICE), 'a', body)).text, LINE);
  await assert.rejects(openWithWord(saved, '246811', OPENS.DEVICE));
  await assert.rejects(openWithWord(saved, PASSCODE, OPENS.NEW_YEAR));
  await assert.rejects(lockForDevice(vault, makeCode(), PASSCODE));
  // A forgotten passcode is replaced with the diary code, and opens the same diary.
  const again = await lockForDevice(vault, code, 'another code');
  assert.equal((await unlock(await openWithWord(again, 'another code', OPENS.DEVICE), 'a', body)).text, LINE);
});

test('New Year pages have a key of their own, for the secret word and the code', async () => {
  const [before, after] = [makeCode(), makeCode()];
  const { key, vault } = await newDiary(before);
  const body = await lock(key, 'a', { text: LINE });
  const first = await newYearKey(vault, before);
  const entry = await lockWithWord(first.newYear, 'hoa hồng', OPENS.NEW_YEAR);
  const secret = await openWithWord(entry, ' hoa hồng '.normalize('NFD'), OPENS.NEW_YEAR);
  const letter = await lock(secret, 'b', { text: LINE });
  await assert.rejects(unlock(key, 'b', letter)); // the diary key does not open it
  await assert.rejects(openWithWord(entry, 'hoa hong', OPENS.NEW_YEAR));
  await assert.rejects(newYearKey(vault, after));

  // The code still opens the diary, gives the same second key again, and both stay when the code changes.
  const changed = await changeCode(first.changed, before, after);
  assert.equal((await unlock(await openVault(changed, after), 'a', body)).text, LINE);
  const again = await newYearKey(changed, after);
  assert.equal(again.changed, null);
  assert.equal((await unlock(await openWithWord(await lockWithWord(again.newYear, 'another word', OPENS.NEW_YEAR), 'another word', OPENS.NEW_YEAR), 'b', letter)).text, LINE);
});

test('the new year a day belongs to', () => {
  assert.deepEqual(['2026-12-31', '2027-01-01', '2027-02-10', '2026-07-01'].map(newYearOf), [2027, 2027, 2027, 2027]);
});

test('the day of an old page', () => {
  const day = (name, ...folders) => readName(name, folders);
  assert.deepEqual(day('Sun 19.2.12', '2012', 'February'), { date: '2012-02-19', rest: '', choices: [] });
  assert.equal(day('Thu 2.8.12', '2012', 'August').date, '2012-08-02'); // day first
  assert.equal(day('Thu 8.2.12', '2012', 'August').date, '2012-08-02'); // month first
  assert.equal(day('Web 5.6.13 ☂ ĐL', '2013', 'June').rest, '☂ ĐL');
  assert.equal(day('Tue 21.5. 13 ☀', '2013', 'May').date, '2013-05-21');
  assert.equal(day('Fri 5.5.12').date, null); // May 5, 2012 was a Saturday
  const slip = day('Mon 7.1.12', '2013', 'January');
  assert.equal(slip.date, null);
  assert.equal(slip.choices[0], '2013-01-07');
  assert.deepEqual(day('I ♥ U', '2012', 'August'), { date: null, rest: 'I ♥ U', choices: [] });
  assert.equal(makeDay(2013, 2, 30), null);
  assert.ok(!isDay('2013-02-30') && !isDay(undefined) && isDay('2012-02-29'));
  assert.equal(addMonths('2012-01', -1), '2011-12');
  assert.equal(daysInMonth(2012, 2), 29);
});

const file = (path, content) => Object.defineProperty(new File([content], path.split('/').at(-1)), 'webkitRelativePath', { value: path });

test('reads a page from OneNote', async () => {
  const { found, others, attachments } = await readFolder([
    file('Old/Diary/2012/February/Sun 19.2.12 ☂ - ĐL.md', '---\nonenote-id: 1-abc!2\n---\nđi chơi \\>\\_\\< *vui*  \n![](Sun%2019.2.12%20image%201.jpeg)\nvề'),
    file('Old/Sun 19.2.12 image 1.jpeg', 'x'), file('Old/.obsidian/readme.md', 'no'), file('Old/Welcome.md', 'This is your new vault'),
  ]);
  assert.equal(found.length, 1);
  assert.deepEqual(others.map((one) => one.page.origin.name), ['Welcome']);
  const [{ page, embeds }] = found;
  assert.equal(page.date, '2012-02-19');
  assert.equal(page.weather, WEATHER.RAINY);
  assert.equal(page.title, 'ĐL');
  assert.equal(page.origin.id, '1-abc!2');
  assert.ok(attachments.has(embeds[0]));
  const text = placeFiles(page.text, ['f1']);
  assert.ok(text.startsWith('đi chơi >') && text.includes('_vui_') && text.includes(fileMark('f1')) && text.endsWith('về'));
  assert.ok(!placeFiles(page.text, [null]).includes('file:'));
});

test('a backup can be imported again without a loss', async () => {
  const page = { ...emptyPage('2012-02-19'), id: 'aaaaaaaa-1', title: 'Đà Lạt: "vui"', address: '1 Trần Phú, "Phường 3": Đà Lạt', text: `một\n${fileMark('f1')}\nhai`, weather: WEATHER.SUNNY, mood: 'happy', favorite: true, files: [{ id: 'f1', type: FILE_TYPE.JPEG, shown: 320 }, { id: 'f2', type: FILE_TYPE.PNG }] };
  const { path, files } = backupNames(page);
  const { found, attachments } = await readFolder([file(path, backupText(page)), ...files.map((f) => file(f.path, 'x'))]);
  const [{ page: back, embeds, sizes }] = found;
  for (const name of ['date', 'title', 'address', 'weather', 'mood', 'favorite']) assert.equal(back[name], page[name], name);
  assert.equal(back.origin.id, page.id);
  assert.equal(embeds.filter((name) => attachments.has(name)).length, 2);
  assert.deepEqual(sizes, [320, null]);
  assert.equal(placeFiles(back.text, ['f1', 'f2']), `${page.text}\n${fileMark('f2')}`);
});

test('a backup keeps the styles and the code as they are', async () => {
  const text = '=={#ffe08f}vàng== ||ẩn||\n---\n```\n/*x*/ C:\\\\a \\<b\n  hai\n```';
  const page = { ...emptyPage('2012-02-19'), id: 'aaaaaaaa-1', text };
  const [{ page: back }] = (await readFolder([file(backupNames(page).path, backupText(page))])).found;
  assert.equal(back.text, text);
});

test('a New Year page stays one in a backup, also without a day', async () => {
  for (const date of ['2026-12-31', null]) {
    const page = { ...emptyPage(date), id: 'bbbbbbbb-1', title: 'Chào', text: 'năm mới', mood: 'happy', year: 2027 };
    const { path } = backupNames(page);
    assert.ok(path.startsWith('New Year/2027 Chào'));
    const [{ page: back }] = (await readFolder([file(path, backupText(page))])).found;
    for (const name of ['date', 'title', 'mood', 'text', 'year']) assert.equal(back[name], page[name], name);
  }
});

test('shows text safely and keeps faces', () => {
  const html = toHtml('<img src=x onerror=1> **đậm** ==sáng== _nghiêng_ ^_^ T_T\n- một\n- hai\n[x](javascript:alert(1)) https://a.vn/b', () => '');
  assert.ok(!html.includes('<img') && !html.includes('href="javascript'));
  assert.ok(html.includes('<b>đậm</b>') && html.includes('<mark>sáng</mark>') && html.includes('<i>nghiêng</i>') && html.includes('^_^ T_T'));
  assert.ok(html.includes('<ul><li>một</li><li>hai</li></ul>') && html.includes('href="https://a.vn/b"'));
  assert.equal(esc(null), '');
});

test('shows the styles of the text, and a line', () => {
  const show = (text) => toHtml(text, (id) => `<${id}>`);
  assert.equal(show('++một++ ~~hai~~ `**ba**`'), '<p><u>một</u> <s>hai</s> <code>**ba**</code></p>');
  assert.ok(show('=={#ffe08f}vàng== %%{#c8102e}đỏ%%').includes('background: #ffe08f') && show('%%{#c8102e}đỏ%% 100%%').includes('<span class="colored" data-color="#c8102e" style="--color: #c8102e">đỏ</span> 100%%'));
  assert.ok(!show('%%{#c81"02e}x%%').includes('style='));
  assert.equal(show('a\n---\nb'), '<p>a</p><hr><p>b</p>');
  assert.equal(show(`\`\`\`\n<b> **x**\n\n  y${fileMark('f1')}\n\`\`\`\nz`), '<pre><code>&lt;b&gt; **x**\n\n  y</code></pre><div class="photos"><f1></div><p>z</p>');
  assert.equal(show('```\nkhông đóng'), '<p>```<br>không đóng</p>');
  assert.equal(show('(___ ___) C++ và C++'), '<p>(___ ___) C++ và C++</p>');
  assert.ok(show('[https://a.vn](https://a.vn)').split('<a ').length === 2 && show('**https://a.vn**').includes('>https://a.vn</a></b>'));
});

test('a time at the start of a line is on the sky of its hour', () => {
  const hourOf = (line) => { const found = readTime(line); return found && `${found.hour}:${found.minute}`; };
  for (const [line, hour] of [['12:39am: a', '0:39'], ['12pm a', '12:00'], ['9 PM, a', '21:00'], ['11:59 p.m. a', '23:59'], ['1h sáng: a', '1:00'], ['8h30 sáng', '8:30'], ['12h trưa', '12:00'], ['1h trưa', '13:00'], ['3 giờ chiều', '15:00'], ['9h tối', '21:00'], ['12h đêm', '0:00'], ['2h khuya', '2:00'], ['10:15 đêm', '22:15']]) assert.equal(hourOf(line), hour, line);
  for (const line of ['9:30: a', '9h: a', '13:05pm', '9:75am', '100am', '9amazing', '9am-11:30am: a', '9am to 5pm', 'at 9am']) assert.equal(readTime(line), null, line);
  assert.deepEqual([0, 4, 5, 8, 9, 16, 17, 20, 21, 23].map(skyAt), [SKY.NIGHT, SKY.NIGHT, SKY.SUNRISE, SKY.SUNRISE, SKY.DAY, SKY.DAY, SKY.SUNSET, SKY.SUNSET, SKY.NIGHT, SKY.NIGHT]);

  const show = (text) => toHtml(text, (id) => `<${id}>`);
  const late = '<time class="sky sky-night" datetime="00:39">12:39 <span>am</span></time> ';
  assert.equal(show('12:39am: mưa\n**12:39am:** mưa\n**12:39am: mưa** to'), `<p>${late}mưa<br>${late}mưa<br>${late}<b>mưa</b> to</p>`);
  assert.equal(show('- 12:39am: _mưa_'), `<ul><li>${late}<i>mưa</i></li></ul>`);
  assert.equal(show(`${fileMark('f1')}12:39am`), `<div class="photos"><f1></div><p>${late}</p>`);
  assert.ok(show('12:39am :) vui').endsWith('</time> :) vui</p>'));
  for (const text of ['||12:39am: a||', '`12:39am`', '```\n12:39am: a\n```', '| 12:39am | a |', 'lúc 12:39am']) assert.ok(!show(text).includes('<time'), text);
});

test('hidden words are never shown before you press them, also not in previews', () => {
  const show = (text) => toHtml(text, () => '');
  assert.ok(show('||bí mật||').includes('class="veiled"') && show('| ||x|| | y |').includes('<td>y</td>'));
  assert.ok(show('**a ||b** c||').includes('<span>b** c</span></span>'));
  assert.equal(show('||a|b||').includes('veiled'), false); // a row of a table with empty cells
  const text = 'hôm nay ||bí mật|| vui';
  assert.equal(snippet(text), 'hôm nay ••• vui');
  assert.ok(!snippet(text, 'bí mật').includes('bí') && countWords(text) === 5);
});

test('the text box gives back the same text', () => {
  const same = ['', 'a\n\n b ', '- **một** ++hai++\n| a | **b** |', '=={#ffe08f}x== %%{#c8102e}y%% ==z==', '---\n```js\n**a**\n\n  b\n```\nc', '```\nkhông đóng', '[**x**](https://a.vn/_b_) https://a.vn/C++ ^_^ T_T (___ ___)'];
  for (const text of same) assert.equal(writeLines(readLines(text)), text);
  assert.ok(toHtml(writeLines(readLines('| a | ||b|| |')), () => '').match(/^<table><tr><td>\s*a\s*<\/td><td>\s*<span class="veiled"[^>]*><span>b<\/span><\/span>\s*<\/td><\/tr><\/table>$/));
});

/** What the page shows for some pieces, and that the text box reads the same pieces again. */
function showRuns(...pieces) {
  const text = writeLines([{ runs: pieces.map(([words, ...styles]) => ({ text: words, styles: Object.fromEntries(styles.map((style) => [style, true])) })) }]);
  assert.equal(writeLines(readLines(text)), text);
  return toHtml(text, () => '').replace(/<span class="veiled"[^>]*>/g, '<hidden>');
}
test('a style can be on a part of a word, and a space stays outside', () => {
  assert.equal(showRuns(['hel', STYLE.BOLD], ['lo']), '<p><b>hel</b>lo</p>');
  assert.equal(showRuns(['a'], ['b', STYLE.ITALIC], ['c']), '<p>a<i>b</i>c</p>');
  assert.equal(showRuns(['xin '], ['chào ', STYLE.BOLD], ['em']), '<p>xin <b>chào</b> em</p>');
  assert.equal(showRuns(['a** b', STYLE.BOLD]), '<p><b>a** b</b></p>');
});
test('what is hidden stays hidden, also with a | in it or beside it', () => {
  for (const words of ['a|b', 'a || b', '|', '||x']) assert.equal(showRuns(['c|| '], [words, STYLE.HIDDEN], [' || d']), `<p>c|| <hidden><span>${words}</span></span> || d</p>`);
});

test('the style buttons', () => {
  /** [ and ] stand for the selection in the text that you see. */
  const press = (marked, style, options) => {
    const spots = [];
    const lines = readLines(marked).map((line, number) => {
      let at = 0;
      return { ...line, runs: line.runs.map((run) => {
        const text = run.text.replace(/[[\]]/g, (sign, index) => { spots.push({ line: number, at: at + index - spots.filter((spot) => spot.line === number && spot.at >= at).length }); return ''; });
        at += text.length;
        return { ...run, text };
      }) };
    });
    return writeLines(toggleStyle(lines, ...spots, style, options).lines);
  };
  const same = (list) => list.forEach(([before, style, after, options]) => assert.equal(press(before, style, options), after, before));
  const red = { value: '#ff0000' };
  same([
    ['xin [chào] em', STYLE.BOLD, 'xin **chào** em'], ['xin **[chào]** em', STYLE.BOLD, 'xin chào em'], ['ch[]ào', STYLE.BOLD, '**chào**'], ['**xin [chào] em**', STYLE.BOLD, '**xin** chào **em**'],
    ['- [a\n- b]', STYLE.BOLD, '- **a**\n- **b**'], ['- **[a**\n- b]', STYLE.BOLD, '- **a**\n- **b**'], ['| [a | b] |', STYLE.BOLD, '| **a** | **b** |'],
    ['[a\nb]', STYLE.CODE, '```\na\nb\n```'], ['```\n[a]\nb\n```', STYLE.CODE, 'a\nb'], ['```\n[a]\n```', STYLE.BOLD, '```\na\n```'],
    ['[a]', STYLE.COLOR, '%%{#ff0000}a%%', red], ['%%{#112233}[a]%%', STYLE.COLOR, 'a', red], ['%%{#112233}a [b]%%', STYLE.COLOR, '%%{#112233}a%% %%{#ff0000}b%%', { ...red, isNew: true }],
  ]);
  const photo = readLines('a [photo 1] b');
  assert.equal(writeLines(toggleStyle(photo, { line: 0, at: 0 }, { line: 0, at: 13 }, STYLE.BOLD).lines), '**a** [photo 1] **b**');
  const next = toggleStyle(readLines('a '), { line: 0, at: 2 }, { line: 0, at: 2 }, STYLE.BOLD); // for what you type next
  assert.deepEqual([next.start, writeLines(next.lines)], [{ line: 0, at: 3 }, 'a ']);
  assert.equal(writeLines([{ runs: next.lines[0].runs.map((run) => (run.styles[STYLE.BOLD] ? { ...run, text: `${run.text}b` } : run)) }]), 'a **b**');
});

test('adding the vine, and pasting', () => {
  const lines = readLines('một\nhai');
  const added = addBelow(lines, { line: 0, at: 1 }, [vine()]);
  assert.deepEqual([writeLines(added.lines), added.start], ['một\n---\nhai', { line: 2, at: 0 }]);
  assert.equal(writeLines(addBelow(readLines(''), { line: 0, at: 0 }, [vine()]).lines), '---\n');
  const [start, end] = [{ line: 0, at: 1 }, { line: 1, at: 1 }];
  assert.deepEqual(Object.values(split(lines, start, end)).map(writeLines), ['m', 'ột\nh', 'ai']);
  const paste = (text) => { const { lines: all, start: spot } = insert(lines, start, end, readLines(text)); return [writeLines(all), plainOf(all[spot.line]).slice(0, spot.at)]; };
  assert.deepEqual(paste('X'), ['mXai', 'mX']);
  assert.deepEqual(paste('**X**\nY'), ['m⁠**X**\nYai', 'Y']);
  assert.deepEqual(paste('---'), ['m\n---\nai', '']);
  assert.deepEqual(paste(''), ['mai', 'm']);
});

test('search with and without accents', () => {
  assert.ok(find(LINE, 'di an pho') && find(LINE, 'TRỜI MƯA') && find(LINE, 'troi'));
  assert.equal(find(LINE, 'mùa'), null);
  assert.ok(snippet(LINE, 'pho').includes('<mark>phở</mark>'));
  assert.ok(snippet(LINE.normalize('NFD'), 'phở').includes('<mark>phở</mark>'));
});

test('photos have a readable place while you write', () => {
  const files = [{ id: 'a' }, { id: 'b' }];
  const text = `x\n${fileMark('b')}\ny`;
  assert.equal(toWriting(text, files), 'x\n[photo 2]\ny');
  assert.equal(fromWriting(toWriting(text, files), files), text);
  assert.equal(fromWriting('[photo 9]', files), '');
  assert.equal(toWriting(text, [{ id: 'a' }]), 'x\n\ny');
});

test('the zip has the files', async () => {
  const zip = createZip();
  zip.add('2012/tháng hai.md', new TextEncoder().encode(LINE));
  zip.add('b.bin', new Uint8Array([1, 2, 3]));
  const bytes = Buffer.from(await zip.finish().arrayBuffer());
  assert.equal(bytes.readUInt32LE(bytes.length - 22), 0x06054b50);
  assert.equal(bytes.readUInt16LE(bytes.length - 12), 2);
  assert.ok(bytes.includes(Buffer.from(LINE)));
});

test('the dictation helper sends the text and the list, and refuses half answers', async (t) => {
  let sent;
  const reply = (body, status = 200) => t.mock.method(globalThis, 'fetch', async (url, options) => { sent = { url, ...options, body: JSON.parse(options.body) }; return Response.json(body, { status }); });
  const answer = (text) => ({ stop_reason: 'end_turn', content: [{ type: 'thinking', thinking: '' }, { type: 'text', text: JSON.stringify({ corrected: text }) }] });

  reply(answer('Hôm nay đi Redlands.'));
  assert.equal(await fixDictation('Hôm nay đi rét len.', [{ word: 'Redlands', heard: 'rét len' }, { word: 'Kim', heard: '' }], 'k'), 'Hôm nay đi Redlands.');
  const message = sent.body.messages[0].content;
  assert.ok(message.includes('- Redlands (dictation may write: rét len)') && message.includes('- Kim\n') && message.includes('Hôm nay đi rét len.'));
  assert.equal(sent.headers['x-api-key'], 'k');

  reply({ stop_reason: 'max_tokens', content: [{ type: 'text', text: '{"corr' }] });
  await assert.rejects(fixDictation('a', [], 'k'), /unchanged/);
  reply({ stop_reason: 'refusal', content: [] });
  await assert.rejects(fixDictation('a', [], 'k'), /declined/);
  reply(answer(' '));
  await assert.rejects(fixDictation('a', [], 'k'), /empty/);
  reply({ error: { message: 'invalid x-api-key' } }, 401);
  await assert.rejects(fixDictation('a', [], 'k'), /key for the dictation helper/);
  await assert.rejects(fixDictation('a'.repeat(MAX_LETTERS + 1), [], 'k'), /too long/);
});

test('shows which words changed', () => {
  const parts = compare('đi rét len chơi', 'đi Redlands chơi');
  assert.equal(parts.filter((p) => p.kind !== CHANGE.NEW).map((p) => p.text).join(''), 'đi rét len chơi');
  assert.equal(parts.filter((p) => p.kind !== CHANGE.GONE).map((p) => p.text).join(''), 'đi Redlands chơi');
  assert.deepEqual(compare('', ''), []);
});

const written = (title, more) => ({ ...emptyPage('2017-04-03'), title, ...more });

test('the places of the pages', () => {
  const spots = [{ name: 'Đà Lạt', lat: 11.95, lon: 108.44 }];
  const list = placesOf([written('sg'), written('SG '), written('đà  lạt'), written(''), written('x'.repeat(31)), written('Redlands', { year: 2017 }), written('Chino', { date: null })], spots);
  assert.deepEqual(list.map(({ name, pages, spot }) => [name, pages.length, spot?.lat ?? null]), [['sg', 2, null], ['đà lạt', 1, 11.95]]);
  assert.ok(!hasPlace(written('Redlands', { year: 2017 }))); // a New Year page never shows where it was written
});

test('a new name keeps the spot', () => {
  const [old, right] = [{ name: 'ĐL', lat: 1, lon: 2 }, { name: 'Đà Lạt', lat: 3, lon: 4 }];
  assert.deepEqual(inheritSpot([old], ['x', 'ĐL'], 'Đà Lạt'), [old, { ...right, lat: 1, lon: 2 }]);
  const both = [old, right];
  assert.equal(inheritSpot(both, ['ĐL'], 'Đà Lạt'), both);
  assert.deepEqual(inheritSpot([], ['ĐL'], 'Đà Lạt'), []);
  assert.deepEqual(withSpot(both, 'đl', null), [right]);
  assert.deepEqual(withSpot([old], 'ĐL', { lat: 5, lon: 6 }), [{ name: 'ĐL', lat: 5, lon: 6 }]);
});

test('knows the place where you are', () => {
  const home = { lat: 34.0556, lon: -117.1825 };
  const visited = [{ name: 'Nhà', address: '', ...home }, { name: 'Cafe', address: '1 Main St', lat: 34.0556, lon: -117.1812 }, { name: 'Cafe', address: '2 Pine St', lat: 34.07, lon: -117.1812 }];
  const at = (lat, lon, accuracy = 20) => spotNear(visited, { lat, lon, accuracy })?.name ?? null;
  assert.equal(at(34.0556, -117.1825), 'Nhà');
  assert.equal(at(34.0565, -117.1825), 'Nhà'); // about 100 meters north
  assert.equal(at(34.0556, -117.1815), 'Cafe'); // the closer one of two
  assert.equal(at(34.0576, -117.1825), null); // about 220 meters
  assert.equal(at(34.0576, -117.1825, 240), 'Nhà');
  assert.equal(spotNear(visited, { lat: 34.07, lon: -117.1812, accuracy: 20 }).address, '2 Pine St'); // the same place at another address
  assert.equal(spotNear([], { ...home, accuracy: 5 }), null);
  assert.ok(isRough({ accuracy: 2000 }) && !isRough({ accuracy: 30 }));
});

test('reads an address from OpenStreetMap', () => {
  assert.equal(readAddress({ address: { house_number: '350', road: '5th Avenue', suburb: 'Manhattan', city: 'New York', state: 'New York', postcode: '10118' } }), '350 5th Avenue, Manhattan, New York 10118');
  assert.equal(readAddress({ address: { house_number: '1', road: 'Công trường Công xã Paris', suburb: 'Phường Sài Gòn', city: 'Thành phố Hồ Chí Minh', postcode: '71016' } }), '1 Công trường Công xã Paris, Phường Sài Gòn, Thành phố Hồ Chí Minh, 71016');
  assert.equal(readAddress({ address: { road: 'Main Street', town: 'Oak', state: 'Texas' } }), 'Main Street, Oak, Texas');
  assert.equal(readAddress({ error: 'Unable to geocode' }), '');
});

test('an exact spot stays exact under a new name, and not when you move it', () => {
  const [here, there] = [{ lat: 1, lon: 2 }, { lat: 3, lon: 4 }];
  const exact = [{ name: 'Nhà', ...here, isExact: true }];
  assert.deepEqual(inheritSpot(exact, ['Nhà'], 'Home'), [...exact, { name: 'Home', ...here, isExact: true }]);
  assert.deepEqual(withSpot(exact, 'Nhà', there), [{ name: 'Nhà', ...there }]); // moved by hand
});

test('places that are on the map come first, and the ones without an address last', () => {
  const place = (name, spot = null) => ({ name, spot });
  const list = [place('máy bay'), place('Redlands', {}), place('Nhà'), place('Chino', {}), place('Physics class')];
  assert.deepEqual(realFirst(list, ({ name }) => name === 'Nhà').map(({ name }) => name), ['Redlands', 'Chino', 'Nhà', 'máy bay', 'Physics class']);
  assert.deepEqual(realFirst([], () => false), []);
});

test('a page shows its own address, and an older one without it the address of its place', () => {
  const { ofPlace, ofPage } = addressBook([{ name: 'Đà Lạt', address: '1 Trần Phú' }]);
  assert.equal(ofPlace(' đà  lạt '), '1 Trần Phú');
  assert.equal(ofPlace('Da Lat'), '');
  assert.equal(ofPage(written('Đà Lạt')), '1 Trần Phú');
  assert.equal(ofPage(written('Đà Lạt', { address: '2 Hồ Tùng Mậu' })), '2 Hồ Tùng Mậu');
  assert.equal(ofPage(written('Chino')), '');
  assert.equal(ofPage(written('Đà Lạt', { year: 2017 })), ''); // a New Year page never shows where it was written
  assert.equal(ofPage(written('x'.repeat(31), { address: 'here' })), 'here');
});

test('the addresses of places', () => {
  const first = withAddress([], ' Nhà ', 'first');
  assert.deepEqual(first, [{ name: 'Nhà', address: 'first' }]);
  assert.deepEqual(withAddress(first, 'NHÀ', 'new'), [{ name: 'NHÀ', address: 'new' }]);
  assert.deepEqual(withAddress(first, 'nhà', ''), []);
});

test('the addresses you used at a place, the most used first', () => {
  const on = (date, address = '') => ({ ...written('San Diego', { address }), date });
  const { ofPage } = addressBook([{ name: 'San Diego', address: 'old' }]);
  const pages = [on('2026-01-01', 'hotel'), on('2026-01-02', 'beach'), on('2026-01-03', 'hotel'), on('2026-01-04', 'park')];
  const names = (list, of = (page) => page.address) => addressesOn(list, of).map(({ address, pages: { length } }) => [address, length]);
  assert.deepEqual(names(pages), [['hotel', 2], ['park', 1], ['beach', 1]]); // of two that are used as much, the newest
  assert.deepEqual(names([...pages, on('2025-01-01')]), names(pages)); // a page without an address does not count
  assert.deepEqual(names([on('2025-01-01'), on('2025-01-02')], ofPage), [['old', 2]]);
  assert.deepEqual(names([]), []);
  assert.deepEqual([[], pages.slice(0, 1), pages].map((list) => aboutAddresses(addressesOn(list, ofPage))), ['No address', 'hotel', '3 addresses']);
});

test('finds cities by name', () => {
  const cities = readCities(cityFile);
  const labels = (name) => citiesNamed(cities, name).map((city) => city.label);
  assert.equal(labels('Redlands')[0], 'Redlands, California, United States');
  assert.deepEqual(labels('da lat'), labels('Đà Lạt'));
  assert.equal(labels('Sài Gòn').length, 1);
  assert.deepEqual(labels('Lake Arrowhead'), ['Lake Arrowhead, California, United States']);
  assert.deepEqual(labels('Tokyo, Japan'), ['Tokyo, Tokyo, Japan']);
  assert.deepEqual([...labels('ĐL'), ...labels('')], []);
  assert.ok(citiesLike(cities, 'san d', 5).some((city) => city.name === 'San Diego'));
  assert.deepEqual(citiesLike(cities, ' ', 5), []);
});

test('the flat map', () => {
  const spot = { lat: 34.06, lon: -117.18 };
  const back = toSpot(toMap(spot));
  assert.ok(Math.abs(back.lat - spot.lat) < 1e-6 && Math.abs(back.lon - spot.lon) < 1e-6);
  const { x, y } = toMap(spot);
  assert.ok(x > 0 && x < WORLD.width / 2 && y > 0 && y < WORLD.height / 2);
  const groups = groupPins([{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 100, y: 0 }], 50);
  assert.deepEqual(groups.map((group) => group.pins.length), [2, 1]);
});

test('a week starts on Monday', () => {
  assert.deepEqual(weekOf('2027-01-03'), ['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03']);
  assert.equal(weekOf('2026-12-28')[0], '2026-12-28');
});
