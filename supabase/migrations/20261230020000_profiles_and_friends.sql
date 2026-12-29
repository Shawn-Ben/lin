-- Names, profile photos and friendships.
--
-- The app can't read or change these tables directly. It can only call the functions below,
-- and each one looks at auth.uid() to know who is asking.

-- Two names are the same when only capital letters differ: "Shawn" and "shawn"
create function public.name_key(name text) returns text
language sql immutable set search_path = ''
as $$ select lower(normalize(name, nfc)) $$;

-- 2 to 24 letters or numbers. Single spaces and . _ - ' may stand between them.
-- Only Latin letters (with accents like ñ), so nobody can copy a name with lookalike letters from another alphabet.
create function public.name_ok(name text) returns boolean
language sql immutable set search_path = ''
as $$ select char_length(name) between 2 and 24 and name ~ '^[A-Za-z0-9À-ÖØ-öø-ÿ]+([ ._''-][A-Za-z0-9À-ÖØ-öø-ÿ]+)*$' $$;

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null check (public.name_ok(name)),
  photo text check (photo ~ '^data:image/jpeg;base64,[A-Za-z0-9+/=]+$' and length(photo) <= 120000), -- a small square JPEG
  streak integer not null default 0 check (streak between 0 and 100000),
  closed_on date, -- the last day a goal was reached
  created_at timestamptz not null default now()
);
create unique index profiles_name_key on public.profiles (public.name_key(name));

create table public.friendships (
  sender uuid not null references public.profiles (id) on delete cascade,
  receiver uuid not null references public.profiles (id) on delete cascade,
  accepted_at timestamptz, -- empty while the request is waiting
  created_at timestamptz not null default now(),
  primary key (sender, receiver),
  check (sender <> receiver)
);
-- One friendship per pair, no matter who asked
create unique index friendships_pair on public.friendships (least(sender, receiver), greatest(sender, receiver));
create index friendships_receiver on public.friendships (receiver);

alter table public.profiles enable row level security;
alter table public.friendships enable row level security;
revoke all on public.profiles, public.friendships from public, anon, authenticated;


-- 'free', 'taken' or 'invalid'. Your own name counts as free, so you can change its capital letters.
create function public.name_status(wanted text) returns text
language sql stable security definer set search_path = ''
as $$
  select case
    when wanted is null or not public.name_ok(wanted) then 'invalid'
    when exists (select from public.profiles p where public.name_key(p.name) = public.name_key(wanted) and p.id is distinct from auth.uid()) then 'taken'
    else 'free'
  end
$$;

create function public.my_profile() returns table (name text, photo text)
language sql stable security definer set search_path = ''
as $$ select p.name, p.photo from public.profiles p where p.id = auth.uid() $$;

-- 'saved', 'taken' or 'invalid'. The unique index decides, so two people can't take the same name at the same moment.
create function public.save_name(wanted text) returns text
language plpgsql security definer set search_path = ''
as $$
begin
  if wanted is null or not public.name_ok(wanted) then return 'invalid'; end if;
  insert into public.profiles (id, name) values (auth.uid(), normalize(wanted, nfc))
    on conflict (id) do update set name = excluded.name;
  return 'saved';
exception when unique_violation then
  return 'taken';
end
$$;

-- Send null to remove the photo
create function public.save_photo(picture text) returns void
language sql security definer set search_path = ''
as $$ update public.profiles set photo = picture where id = auth.uid() $$;

-- Logs aren't synced between devices yet, so the newest and longest streak wins. An empty second device can't reset it.
create function public.share_streak(days integer, last_day date) returns void
language sql security definer set search_path = ''
as $$
  update public.profiles p set streak = days, closed_on = last_day
  where p.id = auth.uid()
    and last_day between current_date - 2 and current_date + 1 -- "today" can be a day off in another time zone
    and (p.closed_on is null or last_day > p.closed_on or (last_day = p.closed_on and days > p.streak))
$$;

-- Everyone you are connected to. Someone you only asked shows you nothing but the name you typed.
create function public.my_people() returns table (id uuid, name text, photo text, streak integer, closed_on date, state text)
language sql stable security definer set search_path = ''
as $$
  select p.id, p.name,
    case when f.accepted_at is not null or f.receiver = auth.uid() then p.photo end,
    case when f.accepted_at is not null then p.streak end,
    case when f.accepted_at is not null then p.closed_on end,
    case when f.accepted_at is not null then 'friend' when f.receiver = auth.uid() then 'asked_me' else 'asked_by_me' end
  from public.friendships f
  join public.profiles p on p.id = case when f.sender = auth.uid() then f.receiver else f.sender end
  where auth.uid() in (f.sender, f.receiver)
  order by f.created_at
$$;

-- 'sent', 'friends' (they had already asked you), 'already', 'waiting', 'yourself', 'not_found', 'too_many' or 'no_name'
create function public.add_friend(wanted text) returns text
language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := auth.uid();
  them uuid;
  existing public.friendships;
begin
  if not exists (select from public.profiles p where p.id = me) then return 'no_name'; end if;
  select p.id into them from public.profiles p where public.name_key(p.name) = public.name_key(wanted);
  if them is null then return 'not_found'; end if;
  if them = me then return 'yourself'; end if;

  select * into existing from public.friendships f where (f.sender = me and f.receiver = them) or (f.sender = them and f.receiver = me);
  if existing.accepted_at is not null then return 'already'; end if;
  if existing.sender = me then return 'waiting'; end if;
  if existing.sender = them then
    update public.friendships f set accepted_at = now() where f.sender = them and f.receiver = me;
    return 'friends';
  end if;

  if (select count(*) from public.friendships f where f.sender = me and f.accepted_at is null) >= 30 then return 'too_many'; end if;
  insert into public.friendships (sender, receiver) values (me, them);
  return 'sent';
exception when unique_violation then
  return 'waiting'; -- both people asked at the same moment
end
$$;

-- Only the person who was asked can answer
create function public.answer_friend(who uuid, yes boolean) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if yes then
    update public.friendships f set accepted_at = now() where f.sender = who and f.receiver = auth.uid() and f.accepted_at is null;
  else
    delete from public.friendships f where f.sender = who and f.receiver = auth.uid() and f.accepted_at is null;
  end if;
end
$$;

-- Ends a friendship, or takes back a request you sent
create function public.remove_friend(who uuid) returns void
language sql security definer set search_path = ''
as $$
  delete from public.friendships f
  where (f.sender = auth.uid() and f.receiver = who) or (f.sender = who and f.receiver = auth.uid() and f.accepted_at is not null)
$$;


-- Logged-in people can use the functions. Only the name check also works while signing up.
revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function public.my_profile(), public.save_name(text), public.save_photo(text), public.share_streak(integer, date), public.my_people(), public.add_friend(text), public.answer_friend(uuid, boolean), public.remove_friend(uuid) to authenticated;
grant execute on function public.name_status(text) to anon, authenticated;
