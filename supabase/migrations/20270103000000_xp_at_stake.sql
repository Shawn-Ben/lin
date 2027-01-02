-- One more notification: the evening before the last day to keep your 50 XP. "set/xpRemind" turns it off.
-- It travels like one of your own reminders, so phones with an older version of Lin show it correctly too.
create or replace function public.due_now(moment timestamptz default now()) returns table (address text, kind text, id text, at timestamptz, words text)
language sql stable security definer set search_path = ''
as $$
  -- Just turned on: one right away, to show that it works
  select d.address, 'hello', 'hello', moment, null::text from public.push_devices d where d.hello
  union all
  -- The weigh-in: Saturday from 8 to 11 in the morning where the phone is, once. Skips people who turned the question or its
  -- reminder off, already weighed in, or answered that weight should stay out of the app.
  select d.address, 'weigh', 'weigh', moment, null
  from public.push_devices d
  where extract(isodow from moment at time zone d.zone) = 6
    and extract(hour from moment at time zone d.zone) between 8 and 11
    and d.told is distinct from (moment at time zone d.zone)::date
    and not exists (
      select 1 from public.entries e
      where e.user_id = d.user_id and e.value is not null and (
        (e.path in ('set/weighAsk', 'set/weighRemind') and e.value = 'false'::jsonb)
        or (e.path = 'set/answers' and e.value -> 'care' = 'true'::jsonb)
        or e.path = 'day/' || to_char(moment at time zone d.zone, 'YYYY-MM-DD') || '/weight'
      )
    )
  union all
  -- Your own. Up to 15 minutes late if something was down, but never for a time that had already passed when you saved it.
  select d.address, 'own', a.id, t.at, a.words
  from public.push_devices d
  cross join lateral (
    -- People can store anything here, so a broken time has to become empty instead of stopping everyone's reminders
    select substr(e.path, 7) as id, left(e.value ->> 'text', 80) as words, e.value -> 'days' as days, to_timestamp(e.at / 1000.0) as saved,
      case when e.value ->> 'time' ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' then (e.value ->> 'time')::time end as clock
    from public.entries e
    where e.user_id = d.user_id and e.path like 'alarm/%' and e.value is not null and e.value -> 'on' = 'true'::jsonb
      -- Those names belong to the ones below, and the same name twice would stop everyone's reminders
      and e.path not in ('alarm/streak', 'alarm/recap', 'alarm/xp') and e.path not like 'alarm/cheer-%'
    order by e.path
    limit 20
  ) a
  cross join lateral (
    -- Yesterday too, for reminders just before midnight
    select ((moment at time zone d.zone)::date - back.n + a.clock) at time zone d.zone as at, extract(isodow from (moment at time zone d.zone)::date - back.n)::int - 1 as weekday
    from (values (0), (1)) as back (n)
  ) t
  where d.phone_key is not null and d.phone_secret is not null
    and a.days @> to_jsonb(t.weekday)
    and t.at <= moment and t.at > moment - interval '15 minutes' and t.at > a.saved
    and not exists (select 1 from public.push_told s where s.address = d.address and s.id = a.id and s.at >= t.at)
  union all
  -- The streak warning, once a day. Also left out for people whose doctor should set their goals.
  select d.address, 'own', 'streak', t.at,
    'Your ' || (
      -- How far back until the first day without a reached goal
      select coalesce(min(back.n) - 1, 3660)
      from generate_series(1, 3660) as back (n)
      where to_char(here.today - back.n, 'YYYY-MM-DD') not in (
        select substr(e.path, 5, 10) from public.entries e where e.user_id = d.user_id and e.path like 'day/%/closed/%' and e.value is not null
      )
    ) || '-day streak ends at midnight'
  from public.push_devices d
  cross join lateral (select (moment at time zone d.zone)::date as today) here
  cross join lateral (
    select coalesce(max(case when e.value #>> '{}' ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' then (e.value #>> '{}')::time end), '20:00'::time) as clock,
      coalesce(max(to_timestamp(e.at / 1000.0)), '-infinity'::timestamptz) as saved
    from public.entries e
    where e.user_id = d.user_id and e.path = 'set/streakTime' and e.value is not null
  ) w
  cross join lateral (select (here.today + w.clock) at time zone d.zone as at) t
  where d.phone_key is not null and d.phone_secret is not null
    and t.at <= moment and t.at > moment - interval '15 minutes' and t.at > w.saved
    and exists (
      select 1 from public.entries e
      where e.user_id = d.user_id and e.path like 'day/%/closed/%' and e.value is not null and substr(e.path, 5, 10) = to_char(here.today - 1, 'YYYY-MM-DD')
    )
    and not exists (
      select 1 from public.entries e
      where e.user_id = d.user_id and e.path like 'day/%/closed/%' and e.value is not null and substr(e.path, 5, 10) = to_char(here.today, 'YYYY-MM-DD')
    )
    and not exists (
      select 1 from public.entries e
      where e.user_id = d.user_id and e.value is not null
        and ((e.path = 'set/streakRemind' and e.value = 'false'::jsonb) or (e.path = 'set/answers' and e.value -> 'care' = 'true'::jsonb))
    )
    -- Moving it to later the same evening doesn't send it twice
    and not exists (select 1 from public.push_told s where s.address = d.address and s.id = 'streak' and (s.at at time zone d.zone)::date = here.today)
  union all
  -- The weekly recap: Sunday at 7 in the evening where the phone is, when something was logged that week
  select d.address, 'own', 'recap', t.at, 'Your week is ready'
  from public.push_devices d
  cross join lateral (select (moment at time zone d.zone)::date as today) here
  cross join lateral (select (here.today + time '19:00') at time zone d.zone as at) t
  where d.phone_key is not null and d.phone_secret is not null
    and extract(isodow from here.today) = 7
    and t.at <= moment and t.at > moment - interval '15 minutes'
    and not exists (select 1 from public.push_told s where s.address = d.address and s.id = 'recap' and s.at >= t.at)
    and not exists (select 1 from public.entries e where e.user_id = d.user_id and e.path = 'set/recapRemind' and e.value = 'false'::jsonb)
    and exists (
      select 1 from public.entries e
      where e.user_id = d.user_id and e.path like 'day/%' and e.value is not null
        and substr(e.path, 5, 10) between to_char(here.today - 6, 'YYYY-MM-DD') and to_char(here.today, 'YYYY-MM-DD')
        and split_part(e.path, '/', 3) not in ('closed', 'feel', 'swap') -- the recap itself shows nothing for these alone
    )
  union all
  -- A cheer from a friend, once a day for each friend. It waits 15 seconds, so a tap by mistake can be taken back first.
  -- Nothing at night: those are on the Friends page in the morning.
  select d.address, 'own', c.told, c.made_at,
    case when me.streak > 0 and me.closed_on >= (moment at time zone d.zone)::date - 1
      then friend.name || ' cheered for your ' || me.streak || '-day streak'
      else friend.name || ' is cheering you on'
    end
  from (select x.*, 'cheer-' || left(md5(x.sender::text || x.day::text), 24) as told from public.cheers x where x.made_at <= moment - interval '15 seconds' and x.made_at > moment - interval '15 minutes') c
  join public.push_devices d on d.user_id = c.receiver
  join public.profiles me on me.id = c.receiver
  join public.profiles friend on friend.id = c.sender
  where d.phone_key is not null and d.phone_secret is not null
    and extract(hour from moment at time zone d.zone) between 7 and 21
    and exists (select 1 from public.friendships f where f.accepted_at is not null and ((f.sender = c.sender and f.receiver = c.receiver) or (f.sender = c.receiver and f.receiver = c.sender)))
    and not exists (select 1 from public.entries e where e.user_id = d.user_id and e.path = 'set/cheerRemind' and e.value = 'false'::jsonb)
    -- Taking it back and cheering again doesn't send it twice
    and not exists (select 1 from public.push_told s where s.address = d.address and s.id = c.told)
  union all
  -- XP at stake: the sixth evening in a row without a goal, for people with a streak to lose. Tomorrow is the last day to keep it.
  -- The same rules as src/lib/stake.ts. Nothing to lose without XP, and left out for people whose doctor should set their goals.
  select d.address, 'own', 'xp', t.at, 'One goal keeps your XP'
  from public.push_devices d
  cross join lateral (select (moment at time zone d.zone)::date as today) here
  cross join lateral (select here.today - date '2027-01-03' as free) came_out -- days before it never count as missed
  cross join lateral (
    -- At the time of the streak warning, which never comes on the same day
    select coalesce(max(case when e.value #>> '{}' ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' then (e.value #>> '{}')::time end), '20:00'::time) as clock,
      coalesce(max(to_timestamp(e.at / 1000.0)), '-infinity'::timestamptz) as saved
    from public.entries e
    where e.user_id = d.user_id and e.path = 'set/streakTime' and e.value is not null
  ) w
  cross join lateral (select (here.today + w.clock) at time zone d.zone as at) t
  where d.phone_key is not null and d.phone_secret is not null
    and t.at <= moment and t.at > moment - interval '15 minutes' and t.at > w.saved
    and not exists (
      select 1 from public.entries e
      where e.user_id = d.user_id and e.value is not null
        and ((e.path = 'set/xpRemind' and e.value = 'false'::jsonb) or (e.path = 'set/answers' and e.value -> 'care' = 'true'::jsonb))
    )
    and not exists (select 1 from public.push_told s where s.address = d.address and s.id = 'xp' and (s.at at time zone d.zone)::date = here.today)
    and exists (select 1 from public.entries e where e.user_id = d.user_id and e.path like 'day/%/sets/%' and e.value is not null)
    and exists (
      with reached as (
        -- How many days ago a goal was reached
        select back.n from generate_series(0, 1100) as back (n)
        where to_char(here.today - back.n, 'YYYY-MM-DD') in (
          select substr(e.path, 5, 10) from public.entries e where e.user_id = d.user_id and e.path like 'day/%/closed/%' and e.value is not null
        )
      ), next_to as (
        select n, lead(n) over (order by n) as before, lead(n, 2) over (order by n) as before_that from reached
      ), breaks as (
        -- Breaks of a week between that day and now. Each one already took the streak from before it.
        select x.*, (select count(*) from next_to y where y.n < x.n and least(y.before - 1, came_out.free) - y.n >= 7) as since from next_to x
      )
      select 1 from breaks b
      where b.before = b.n + 1 and b.before_that = b.n + 2 and b.since = 0
        and (select least(min(r.n), came_out.free + 1) from reached r) = 6
    )
$$;
revoke execute on function public.due_now(timestamptz) from public, anon, authenticated;
