// The database: who can see what, and what happens when two devices save the same page. Needs Docker.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createClient } from '../app/supa.js';
import { BUCKET, TABLE } from '../app/rules.js';
import { PEOPLE, PUBLISHABLE_KEY, memoryStorage, startSupabase } from './local-supabase.js';

let supa;
let mine;
let other;
const signIn = async (person) => {
  const db = createClient({ url: supa.url, publishableKey: PUBLISHABLE_KEY, storage: memoryStorage() });
  await db.signIn(person.email, person.password);
  return db;
};
before(async () => { supa = await startSupabase(); [mine, other] = await Promise.all(PEOPLE.map(signIn)); });
after(() => supa?.stop());

const newPage = async (db, body = 'locked') => db.insert(TABLE.PAGES, { id: crypto.randomUUID(), body });
const ALL = 'order=user_id';

test('each person sees and changes only their own rows', async () => {
  const page = await newPage(mine);
  await mine.insert(TABLE.VAULT, { salt: 's', locked_key: 'k' });
  assert.deepEqual(await other.select(TABLE.PAGES, ALL), []);
  assert.deepEqual(await other.select(TABLE.VAULT, ALL), []);
  assert.equal(await other.update(TABLE.PAGES, `id=eq.${page.id}`, { body: 'x' }), null);
  await other.remove(TABLE.PAGES, `id=eq.${page.id}`);
  assert.equal((await mine.select(TABLE.PAGES, `id=eq.${page.id}&order=id`)).length, 1);
  await assert.rejects(other.insert(TABLE.PAGES, { id: crypto.randomUUID(), body: 'x', user_id: PEOPLE[0].id }));
});

test('without a sign-in nothing can be read', async () => {
  for (const table of Object.values(TABLE)) {
    const res = await fetch(`${supa.url}/rest/v1/${table}`, { headers: { apikey: PUBLISHABLE_KEY } });
    assert.equal(res.status, 401, table);
  }
  assert.equal(supa.sql(`select public from storage.buckets where id = '${BUCKET}'`), 'f');
});

test('the locked key can not be deleted or added twice', async () => {
  await assert.rejects(mine.remove(TABLE.VAULT, `user_id=eq.${PEOPLE[0].id}`));
  await assert.rejects(mine.insert(TABLE.VAULT, { salt: 's2', locked_key: 'k2' }), { status: 409 });
});

test('the second device does not overwrite the first', async () => {
  const page = await newPage(mine);
  const at = `id=eq.${page.id}&version=eq.${page.version}`;
  assert.equal((await mine.update(TABLE.PAGES, at, { body: 'first', version: 2 })).body, 'first');
  assert.equal(await mine.update(TABLE.PAGES, at, { body: 'second', version: 2 }), null);
  await assert.rejects(mine.insert(TABLE.PAGES, { id: page.id, body: 'again' }), { status: 409 });
});

test('fetches more pages than fit in one answer', async () => {
  const count = 1203;
  supa.sql(`insert into public.diary_pages (id, user_id, body) select gen_random_uuid(), '${PEOPLE[1].id}', 'x' from generate_series(1, ${count})`);
  const rows = await other.select(TABLE.PAGES, 'select=id&order=id');
  assert.equal(new Set(rows.map((r) => r.id)).size, count);
});

test('a photo goes up once, comes back the same, and is private', async () => {
  const path = `${PEOPLE[0].id}/photo`;
  const bytes = crypto.getRandomValues(new Uint8Array(5000));
  await mine.upload(BUCKET, path, bytes);
  await mine.upload(BUCKET, path, bytes); // a second try after the connection was lost
  assert.deepEqual(await mine.download(BUCKET, path), bytes);
  await assert.rejects(other.download(BUCKET, path));
  await other.removeFiles(BUCKET, [path]);
  assert.equal((await mine.download(BUCKET, path)).length, bytes.length);
  await mine.removeFiles(BUCKET, [path]);
  await assert.rejects(mine.download(BUCKET, path));
});
