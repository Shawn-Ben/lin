-- Three things: editing the USDA foods, searching for food online, and undo for friends.


-- 1. Anyone can edit a USDA food, like any other food. Its first version is kept, so "Back to USDA numbers" always works.
alter table public.foods add column original jsonb; -- empty while nobody changed it
alter table public.food_history drop constraint food_history_did_check;
alter table public.food_history add constraint food_history_did_check check (did in ('add', 'edit', 'remove', 'restore', 'reset'));

-- `usda` is the name it has at USDA, and is only there after an edit. The recipes use it to find their ingredients.
create or replace function public.food_bank() returns jsonb
language sql stable security definer set search_path = ''
as $$
  select coalesce(jsonb_agg(to_jsonb(f) - 'added_by' - 'removed_at' - 'original' || case when f.original is null then '{}' else jsonb_build_object('usda', f.original -> 'name') end order by lower(f.name)), '[]')
  from public.foods f
  where f.removed_at is null and auth.uid() is not null
$$;

-- The same as before, but USDA foods are no longer locked
create or replace function public.save_food(food jsonb) returns text
language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := auth.uid();
  old public.foods;
  new public.foods;
begin
  if me is null then return 'invalid'; end if;
  if public.food_limit_reached(false) then return 'too_many'; end if;

  if food ->> 'id' is not null then
    select * into old from public.foods f where f.id = (food ->> 'id')::uuid and f.removed_at is null for update;
    if not found then return 'gone'; end if;
  end if;

  new.id := coalesce(old.id, gen_random_uuid());
  new.name := regexp_replace(btrim(normalize(food ->> 'name', nfc)), '\s+', ' ', 'g');
  new.type := food ->> 'type';
  new.serving := coalesce(nullif(regexp_replace(btrim(normalize(food ->> 'serving', nfc)), '\s+', ' ', 'g'), ''), '1 serving');
  new.amount := round((food ->> 'amount')::numeric, 1);
  new.unit := coalesce(food ->> 'unit', 'g');
  new.kcal := round((food ->> 'kcal')::numeric);
  new.protein := round((food ->> 'protein')::numeric, 1);
  new.carbs := round((food ->> 'carbs')::numeric, 1);
  new.fat := round((food ->> 'fat')::numeric, 1);
  new.fiber := round((food ->> 'fiber')::numeric, 1);
  new.sugar := round((food ->> 'sugar')::numeric, 1);
  new.sodium := round((food ->> 'sodium')::numeric);
  select coalesce(array_agg(distinct v), '{}') into new.vitamins from jsonb_array_elements_text(coalesce(food -> 'vitamins', '[]')) v;
  new.starter := false;
  new.added_by := coalesce(old.added_by, me);

  if old.id is null then
    insert into public.foods values (new.*);
  else
    update public.foods f
    set (name, type, serving, amount, unit, kcal, protein, carbs, fat, fiber, sugar, sodium, vitamins, original)
      = (new.name, new.type, new.serving, new.amount, new.unit, new.kcal, new.protein, new.carbs, new.fat, new.fiber, new.sugar, new.sodium, new.vitamins,
         case when old.starter then coalesce(old.original, to_jsonb(old) - 'id' - 'starter' - 'added_by' - 'removed_at' - 'original') end)
    where f.id = old.id;
  end if;
  insert into public.food_history (food, who, did, before) values (new.id, me, case when old.id is null then 'add' else 'edit' end, case when old.id is not null then to_jsonb(old) end);
  return 'saved';
exception
  when unique_violation then return 'exists';
  when check_violation or not_null_violation or data_exception or invalid_parameter_value then return 'invalid';
end
$$;

-- "Back to USDA numbers". 'reset', 'gone', 'exists' (another food took its old name) or 'too_many'.
create function public.reset_food(which uuid) returns text
language plpgsql security definer set search_path = ''
as $$
declare
  old public.foods;
  was public.foods;
begin
  if auth.uid() is null then return 'gone'; end if;
  select * into old from public.foods f where f.id = which and f.removed_at is null for update;
  if not found then return 'gone'; end if;
  if old.original is null then return 'reset'; end if;
  if public.food_limit_reached(false) then return 'too_many'; end if;
  was := jsonb_populate_record(old, old.original);
  update public.foods f
  set (name, type, serving, amount, unit, kcal, protein, carbs, fat, fiber, sugar, sodium, vitamins, original)
    = (was.name, was.type, was.serving, was.amount, was.unit, was.kcal, was.protein, was.carbs, was.fat, was.fiber, was.sugar, was.sodium, was.vitamins, null)
  where f.id = which;
  insert into public.food_history (food, who, did, before) values (which, auth.uid(), 'reset', to_jsonb(old));
  return 'reset';
exception
  when unique_violation then return 'exists';
end
$$;
revoke execute on function public.reset_food(uuid) from public, anon;
grant execute on function public.reset_food(uuid) to authenticated;


-- 2. Answers from the online food databases, so the same words aren't looked up twice.
--
-- They stay in this table and are never mixed with the Food Bank: the licence of Open Food Facts (ODbL) asks for that.
-- Nothing here says who searched for what.
create table public.food_searches (
  source text not null check (source in ('off', 'usda')), -- Open Food Facts, or USDA FoodData Central
  words text not null check (char_length(words) between 2 and 60),
  foods jsonb check (octet_length(foods::text) <= 20000),
  kept_at timestamptz, -- when an answer came in. Empty while the first one is on its way.
  asked_at timestamptz not null default now(),
  primary key (source, words)
);
create index food_searches_asked on public.food_searches (source, asked_at);
alter table public.food_searches enable row level security;
revoke all on public.food_searches from public, anon, authenticated;

-- "saved" (use this answer), "ask" (go and ask them) or "busy" (too many searches right now).
-- Everyone shares one limit. Open Food Facts allows 10 searches a minute, so Lin stops at 8. USDA allows 1,000 questions an hour, and each search asks two.
create function public.search_look(place text, wanted text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  found public.food_searches;
  recent integer;
begin
  select * into found from public.food_searches s where s.source = place and s.words = wanted;
  if found.kept_at > now() - (case when jsonb_array_length(found.foods) = 0 then interval '1 day' else interval '30 days' end) then
    return jsonb_build_object('state', 'saved', 'foods', found.foods);
  end if;
  perform pg_catalog.pg_advisory_xact_lock(7307);
  select count(*) into recent from public.food_searches s where s.source = place and s.asked_at > now() - (case when place = 'off' then interval '1 minute' else interval '1 hour' end);
  if recent >= (case when place = 'off' then 8 else 450 end) then
    return jsonb_build_object('state', case when found.foods is null then 'busy' else 'saved' end, 'foods', found.foods);
  end if;
  insert into public.food_searches (source, words) values (place, wanted) on conflict (source, words) do update set asked_at = now();
  return jsonb_build_object('state', 'ask', 'foods', found.foods);
end
$$;

create function public.search_keep(place text, wanted text, answer jsonb) returns void
language sql security definer set search_path = ''
as $$
  delete from public.food_searches s where s.asked_at < now() - interval '60 days';
  update public.food_searches s set foods = answer, kept_at = now() where s.source = place and s.words = wanted;
$$;

-- Only the food-search function may use these
revoke execute on function public.search_look(text, text), public.search_keep(text, text, jsonb) from public, anon, authenticated;
grant execute on function public.search_look(text, text), public.search_keep(text, text, jsonb) to service_role;


-- 3. The last friendship, request or block you ended with someone, so it can be undone within a minute
create table public.friend_undo (
  me uuid not null references auth.users (id) on delete cascade,
  them uuid not null references auth.users (id) on delete cascade,
  sent boolean, -- true = you had asked, false = they had asked, empty = there was nothing between you
  accepted_at timestamptz,
  created_at timestamptz,
  blocked boolean not null default false,
  at timestamptz not null default now(),
  primary key (me, them)
);
alter table public.friend_undo enable row level security;
revoke all on public.friend_undo from public, anon, authenticated;

-- Ends what is between you and someone, and remembers how it was
create function public.end_friendship(myself uuid, other uuid, blocking boolean) returns void
language plpgsql security definer set search_path = ''
as $$
declare was public.friendships;
begin
  delete from public.friendships f where (f.sender = myself and f.receiver = other) or (f.sender = other and f.receiver = myself) returning * into was;
  delete from public.friend_undo u where u.at < now() - interval '1 day' or (u.me = myself and u.them = other);
  if was.sender is null and not blocking then return; end if;
  insert into public.friend_undo (me, them, sent, accepted_at, created_at, blocked) values (myself, other, was.sender = myself, was.accepted_at, was.created_at, blocking);
end
$$;

create or replace function public.answer_friend(who uuid, yes boolean) returns void
language plpgsql security definer set search_path = ''
as $$
declare myself uuid := auth.uid();
begin
  if not exists (select from public.friendships f where f.sender = who and f.receiver = myself and f.accepted_at is null) then return; end if;
  if yes then
    delete from public.friend_undo u where u.me = myself and u.them = who;
    update public.friendships f set accepted_at = now() where f.sender = who and f.receiver = myself;
  else
    perform public.end_friendship(myself, who, false);
  end if;
end
$$;

create or replace function public.remove_friend(who uuid) returns void
language plpgsql security definer set search_path = ''
as $$
declare myself uuid := auth.uid();
begin
  if exists (select from public.friendships f where (f.sender = myself and f.receiver = who) or (f.sender = who and f.receiver = myself and f.accepted_at is not null)) then
    perform public.end_friendship(myself, who, false);
  end if;
end
$$;

create or replace function public.block_person(who uuid) returns void
language plpgsql security definer set search_path = ''
as $$
declare myself uuid := auth.uid();
begin
  if myself is null then raise exception 'Log in first' using errcode = '42501'; end if;
  if (select count(*) from public.blocks b where b.who = myself) >= 500 then raise exception 'Too many' using errcode = '54000'; end if;
  insert into public.blocks (who, them) values (myself, block_person.who) on conflict do nothing;
  perform public.end_friendship(myself, block_person.who, true);
end
$$;

-- Takes back your last answer, removal or block. false when it's too late, or when the other person blocked you since.
create function public.undo_friend(who uuid) returns boolean
language plpgsql security definer set search_path = ''
as $$
declare
  myself uuid := auth.uid();
  was public.friend_undo;
begin
  if myself is null or exists (select from public.blocks b where b.who = undo_friend.who and b.them = myself) then return false; end if;
  delete from public.friend_undo u where u.me = myself and u.them = undo_friend.who and u.at > now() - interval '1 minute' returning * into was;
  if was.me is not null then
    if was.blocked then delete from public.blocks b where b.who = myself and b.them = undo_friend.who; end if;
    if was.sent is not null then
      insert into public.friendships (sender, receiver, accepted_at, created_at)
      values (case when was.sent then myself else undo_friend.who end, case when was.sent then undo_friend.who else myself end, was.accepted_at, was.created_at)
      on conflict do nothing;
    end if;
    return true;
  end if;
  -- You had just said yes: it goes back to a question
  update public.friendships f set accepted_at = null where f.sender = undo_friend.who and f.receiver = myself and f.accepted_at > now() - interval '1 minute';
  return found;
end
$$;

revoke execute on function public.end_friendship(uuid, uuid, boolean) from public, anon, authenticated;
revoke execute on function public.undo_friend(uuid), public.answer_friend(uuid, boolean), public.remove_friend(uuid), public.block_person(uuid) from public, anon;
grant execute on function public.undo_friend(uuid), public.answer_friend(uuid, boolean), public.remove_friend(uuid), public.block_person(uuid) to authenticated;
