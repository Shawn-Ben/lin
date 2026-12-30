-- The streak warning: one notification in the evening, only when yesterday had a reached goal and today doesn't have one yet.
--
-- It is on for everyone who turned notifications on. "set/streakRemind" turns it off, and "set/streakTime" moves it (8 in the evening if empty).
-- It travels as one of your own reminders with the id "streak", so phones with an older version of Lin show it correctly too.

-- Finds the days with a reached goal quickly. The day is the part after "day/".
create index entries_closed on public.entries (user_id, substr(path, 5, 10)) where path like 'day/%/closed/%' and value is not null;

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
      and e.path <> 'alarm/streak' -- that name belongs to the warning below, and the same name twice would stop everyone's reminders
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
$$;
revoke execute on function public.due_now(timestamptz) from public, anon, authenticated;
