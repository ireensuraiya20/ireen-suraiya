-- Run this whole file once in Supabase: SQL Editor > New query > paste > Run.
-- Then follow the README to create your admin login and add your email to the admins table.
--
-- How it is protected: the website talks to Supabase straight from the browser with the public
-- "anon" key, so the rules below are what keep your data safe.
--   * Visitors can only call the small functions at the bottom (send a message, read THEIR OWN chat,
--     post advice, see if you are online) and read advice that is not hidden.
--   * Only a signed-in user whose email is in the admins table can read all messages, reply or delete.

create extension if not exists pgcrypto;

create table if not exists public.messages (
  id          uuid primary key default gen_random_uuid(),
  session_id  text not null,
  sender      text not null check (sender in ('visitor','bot','owner')),
  name        text,
  body        text not null,
  page        text,
  read        boolean not null default false,
  created_at  timestamptz not null default now()
);
create index if not exists messages_session_idx on public.messages (session_id, created_at);
create index if not exists messages_created_idx on public.messages (created_at desc);

create table if not exists public.advice (
  id          uuid primary key default gen_random_uuid(),
  name        text,
  body        text not null,
  hidden      boolean not null default false,
  created_at  timestamptz not null default now()
);
create index if not exists advice_created_idx on public.advice (created_at desc);

create table if not exists public.presence (
  id         text primary key,
  last_seen  timestamptz not null default now()
);

create table if not exists public.admins (
  email text primary key
);

alter table public.messages enable row level security;
alter table public.advice   enable row level security;
alter table public.presence enable row level security;
alter table public.admins   enable row level security;

-- RLS policies also need SQL privileges for the API roles to reach the tables.
-- Policies below still restrict authenticated access to admins and public advice.
grant select, insert, update, delete on public.messages, public.advice, public.presence to authenticated;
grant select on public.advice to anon;

-- Is the signed-in user an admin?
create or replace function public.is_admin()
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1 from public.admins
    where lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

-- Admin: full access. (The admins table itself has no policies, so nobody can read it directly.)
drop policy if exists "admin all messages" on public.messages;
create policy "admin all messages" on public.messages for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin all advice" on public.advice;
create policy "admin all advice" on public.advice for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin all presence" on public.presence;
create policy "admin all presence" on public.presence for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- Everyone: read advice that is not hidden.
drop policy if exists "public read advice" on public.advice;
create policy "public read advice" on public.advice for select to anon, authenticated
  using (hidden = false);

-- ---------- Functions visitors can call ----------

create or replace function public.owner_online()
returns boolean
language sql stable security definer
set search_path = public
as $$
  select coalesce((select last_seen > now() - interval '45 seconds' from public.presence where id = 'owner'), false);
$$;

-- A visitor can only read the chat for the session id they hold.
create or replace function public.get_messages(sid text)
returns setof public.messages
language sql stable security definer
set search_path = public
as $$
  select * from public.messages
  where session_id = sid and sid ~ '^[A-Za-z0-9_-]{8,64}$'
  order by created_at asc
  limit 200;
$$;

create or replace function public.send_message(sid text, sname text, sbody text, spage text)
returns void
language plpgsql security definer
set search_path = public
as $$
begin
  if sid !~ '^[A-Za-z0-9_-]{8,64}$' then raise exception 'Invalid session'; end if;
  if sbody is null or length(btrim(sbody)) = 0 or length(sbody) > 1000 then raise exception 'Write a question first.'; end if;
  if (select count(*) from public.messages
      where session_id = sid and sender = 'visitor' and created_at > now() - interval '10 minutes') >= 12 then
    raise exception 'Too many messages. Please wait a few minutes.';
  end if;
  if (select count(*) from public.messages
      where sender = 'visitor' and created_at > now() - interval '1 minute') >= 60 then
    raise exception 'The chat is busy. Please try again in a minute.';
  end if;
  insert into public.messages (session_id, sender, name, body, page)
  values (sid, 'visitor', left(nullif(btrim(sname), ''), 60), btrim(sbody), left(spage, 200));
end;
$$;

-- The assistant's reply. Only allowed in a chat where the visitor wrote in the last minute.
create or replace function public.send_bot_message(sid text, sbody text)
returns void
language plpgsql security definer
set search_path = public
as $$
begin
  if sid !~ '^[A-Za-z0-9_-]{8,64}$' then raise exception 'Invalid session'; end if;
  if sbody is null or length(sbody) = 0 or length(sbody) > 1500 then raise exception 'Invalid reply'; end if;
  if not exists (select 1 from public.messages
                 where session_id = sid and sender = 'visitor' and created_at > now() - interval '1 minute') then
    raise exception 'No recent message to answer';
  end if;
  if (select count(*) from public.messages
      where session_id = sid and sender = 'bot' and created_at > now() - interval '1 minute') >= 3 then
    raise exception 'Too many replies';
  end if;
  insert into public.messages (session_id, sender, name, body, read)
  values (sid, 'bot', 'Assistant', sbody, true);
end;
$$;

create or replace function public.post_advice(sname text, sbody text)
returns void
language plpgsql security definer
set search_path = public
as $$
begin
  if sbody is null or length(btrim(sbody)) < 5 or length(sbody) > 1200 then raise exception 'Write a little more so the advice is useful.'; end if;
  if (select count(*) from public.advice where created_at > now() - interval '1 minute') >= 20 then
    raise exception 'Too many submissions right now. Please try again in a minute.';
  end if;
  insert into public.advice (name, body) values (left(nullif(btrim(sname), ''), 60), btrim(sbody));
end;
$$;

revoke all on function public.owner_online(), public.get_messages(text), public.send_message(text,text,text,text),
  public.send_bot_message(text,text), public.post_advice(text,text), public.is_admin() from public;
grant execute on function public.owner_online(), public.get_messages(text), public.send_message(text,text,text,text),
  public.send_bot_message(text,text), public.post_advice(text,text), public.is_admin() to anon, authenticated;

-- ---------- Add yourself as admin (edit the email, then run) ----------
-- First create your login in Authentication > Users > Add user (email + password).
-- insert into public.admins (email) values ('you@example.com');
