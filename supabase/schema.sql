-- Diary: the tables, in Supabase (Postgres).
--
-- Paste this whole file into Supabase → SQL Editor → New query → Run.
-- It is safe to run again: tables are only created if missing, and policies are replaced.
-- It never removes your data. Every name starts with diary, so it can share a project with other apps.
--
-- Everything you write is locked on your device before it is sent. The columns "body" and "locked_key"
-- and the files hold locked text that nobody can read here. The diary code that opens it is never sent.
--
-- Every table has a user_id, and Row Level Security (RLS) lets each signed-in person see and
-- change only their own rows. Visitors who are not signed in get nothing.

-- ---------- tables ----------

-- The key of the diary, locked with the diary code. One per person.
create table if not exists public.diary_vault (
  user_id    uuid primary key default auth.uid() references auth.users on delete cascade,
  salt       text not null,
  locked_key text not null,
  created_at timestamptz not null default now()
);

-- One row per page. The date, the title and the text are all inside "body".
create table if not exists public.diary_pages (
  id         uuid primary key,
  user_id    uuid not null default auth.uid() references auth.users on delete cascade,
  body       text not null,
  version    int not null default 1 check (version > 0), -- goes up with each change, so two devices never overwrite each other
  updated_at timestamptz not null default now()
);
create index if not exists diary_pages_user on public.diary_pages (user_id, id);

-- Your list of words and other settings, one row per person.
create table if not exists public.diary_settings (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  body    text not null,
  version int not null default 1 check (version > 0)
);

-- ---------- security: everyone sees only their own rows ----------

do $$
declare t text;
begin
  foreach t in array array['diary_vault', 'diary_pages', 'diary_settings'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "own rows" on public.%I', t);
    -- (select auth.uid()) instead of auth.uid(): Postgres runs it once per query, not once per row
    execute format('create policy "own rows" on public.%I for all to authenticated
                      using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select, insert, update on public.%I to authenticated', t);
  end loop;
end $$;
-- Only pages can be deleted by the app. Without the locked key the whole diary would be lost.
grant delete on public.diary_pages to authenticated;

-- ---------- photos ----------

-- Private: a file opens only for the person who is signed in, and what they get is still locked.
-- Each person's files are in a folder named after their user id.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('diary-files', 'diary-files', false, 20971520, array['application/octet-stream'])
  on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "diary files: own folder" on storage.objects;
create policy "diary files: own folder" on storage.objects for all to authenticated
  using (bucket_id = 'diary-files' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'diary-files' and (storage.foldername(name))[1] = (select auth.uid())::text);
