-- Blocking someone in Friends. It ends the friendship, takes away any request, and neither of you can ask again.
-- The other person isn't told: to them, your name simply can't be found.

create table public.blocks (
  who uuid not null references auth.users (id) on delete cascade, -- the person who blocked
  them uuid not null references auth.users (id) on delete cascade,
  made_at timestamptz not null default now(),
  primary key (who, them),
  check (who <> them)
);
create index blocks_them on public.blocks (them);
alter table public.blocks enable row level security;
revoke all on public.blocks from public, anon, authenticated;

create function public.block_person(who uuid) returns void
language plpgsql security definer set search_path = ''
as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'Log in first' using errcode = '42501'; end if;
  if (select count(*) from public.blocks b where b.who = me) >= 500 then raise exception 'Too many' using errcode = '54000'; end if;
  insert into public.blocks (who, them) values (me, block_person.who) on conflict do nothing;
  delete from public.friendships f where (f.sender = me and f.receiver = block_person.who) or (f.sender = block_person.who and f.receiver = me);
end
$$;

create function public.unblock_person(who uuid) returns void
language sql security definer set search_path = ''
as $$ delete from public.blocks b where b.who = auth.uid() and b.them = unblock_person.who $$;

create function public.my_blocked() returns table (id uuid, name text)
language sql stable security definer set search_path = ''
as $$
  select p.id, p.name from public.blocks b join public.profiles p on p.id = b.them where b.who = auth.uid() order by b.made_at desc
$$;

-- The same as before, with two more answers: 'blocked' when you blocked them, and 'not_found' when they blocked you
create or replace function public.add_friend(wanted text) returns text
language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := auth.uid();
  friend uuid;
  existing public.friendships;
begin
  if not exists (select from public.profiles p where p.id = me) then return 'no_name'; end if;
  select p.id into friend from public.profiles p where public.name_key(p.name) = public.name_key(wanted);
  if friend is null then return 'not_found'; end if;
  if friend = me then return 'yourself'; end if;
  if exists (select from public.blocks b where b.who = me and b.them = friend) then return 'blocked'; end if;
  if exists (select from public.blocks b where b.who = friend and b.them = me) then return 'not_found'; end if;

  select * into existing from public.friendships f where (f.sender = me and f.receiver = friend) or (f.sender = friend and f.receiver = me);
  if existing.accepted_at is not null then return 'already'; end if;
  if existing.sender = me then return 'waiting'; end if;
  if existing.sender = friend then
    update public.friendships f set accepted_at = now() where f.sender = friend and f.receiver = me;
    return 'friends';
  end if;

  if (select count(*) from public.friendships f where f.sender = me and f.accepted_at is null) >= 30 then return 'too_many'; end if;
  insert into public.friendships (sender, receiver) values (me, friend);
  return 'sent';
exception when unique_violation then
  return 'waiting'; -- both people asked at the same moment
end
$$;

revoke execute on function public.block_person(uuid), public.unblock_person(uuid), public.my_blocked(), public.add_friend(text) from public, anon;
grant execute on function public.block_person(uuid), public.unblock_person(uuid), public.my_blocked(), public.add_friend(text) to authenticated;
