-- Your own reminders: any text, any time, any days.
--
-- They are synced like everything else, as "alarm/<id>": { "text": "Log my dinner", "days": [0, 1], "time": "19:00", "on": true }, Monday = 0.
-- Every minute the job at the bottom looks whether something is due, and only then calls the function in supabase/functions/remind.
-- That one locks the text with the phone's own key, so Apple, Google, Mozilla and Microsoft can pass it on but not read it.

alter table public.push_devices
  add column phone_key text check (phone_key ~ '^[A-Za-z0-9_-]{87}$'),
  add column phone_secret text check (phone_secret ~ '^[A-Za-z0-9_-]{22}$');

-- Which reminder went to which phone, so nobody gets one twice
create table public.push_told (
  address text not null references public.push_devices (address) on delete cascade,
  id text not null,
  at timestamptz not null, -- the moment it was for
  primary key (address, id)
);
alter table public.push_told enable row level security;
revoke all on public.push_told from public, anon, authenticated;

create index entries_alarms on public.entries (user_id) where path like 'alarm/%' and value is not null;

-- Phones now hand over their key too. Older versions of the app don't send it, and keep what is there.
drop function public.save_device(text, text, boolean);
create function public.save_device(address text, zone text, hello boolean, phone_key text default null, phone_secret text default null) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := auth.uid();
  good text := coalesce((select z.name from pg_catalog.pg_timezone_names z where z.name = save_device.zone limit 1), 'UTC');
begin
  if me is null then raise exception 'Log in first' using errcode = '42501'; end if;
  insert into public.push_devices as d (address, user_id, zone, hello, phone_key, phone_secret)
  values (save_device.address, me, good, save_device.hello, save_device.phone_key, save_device.phone_secret)
  on conflict on constraint push_devices_pkey do update
    set user_id = me, zone = good, hello = d.hello or excluded.hello, told = case when d.user_id = me then d.told end,
        phone_key = coalesce(excluded.phone_key, d.phone_key), phone_secret = coalesce(excluded.phone_secret, d.phone_secret);
  -- Old phones drop out
  delete from public.push_devices d where d.user_id = me and d.address not in (
    select n.address from public.push_devices n where n.user_id = me order by n.made_at desc, n.address limit 6);
end
$$;

-- ---- only for the job and the function ----

-- What has to go out at this moment. Only looks, changes nothing.
create function public.due_now(moment timestamptz default now()) returns table (address text, kind text, id text, at timestamptz, words text)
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
$$;

-- Hands out what is due and marks it as told in the same moment
create function public.pushes_due(moment timestamptz default now()) returns table (address text, phone_key text, phone_secret text, kind text, id text, words text)
language plpgsql security definer set search_path = ''
as $$
#variable_conflict use_column
begin
  -- One at a time, so two calls can't both hand out the same reminder
  perform pg_catalog.pg_advisory_xact_lock(7305);
  delete from public.push_told s where s.at < moment - interval '2 days';
  return query
  with due as materialized (select * from public.due_now(moment)),
  marked as (
    update public.push_devices d
    set hello = false, told = case when exists (select 1 from due where due.address = d.address and due.kind = 'weigh') then (moment at time zone d.zone)::date else d.told end
    where d.address in (select due.address from due where due.kind <> 'own')
  ),
  noted as (
    insert into public.push_told (address, id, at) select due.address, due.id, due.at from due where due.kind = 'own'
    on conflict on constraint push_told_pkey do update set at = excluded.at
  )
  select d.address, d.phone_key, d.phone_secret, due.kind, due.id, due.words from due join public.push_devices d on d.address = due.address;
end
$$;
drop function public.reminders_due();

revoke execute on function public.save_device(text, text, boolean, text, text), public.due_now(timestamptz), public.pushes_due(timestamptz) from public, anon, authenticated;
grant execute on function public.save_device(text, text, boolean, text, text) to authenticated;
grant execute on function public.pushes_due(timestamptz) to service_role;

-- ---- every minute ----
do $$
begin
  if exists (select 1 from pg_catalog.pg_extension where extname = 'pg_cron') and exists (select 1 from pg_catalog.pg_extension where extname = 'pg_net') then
    perform cron.unschedule(j.jobid) from cron.job j where j.jobname = 'saturday-reminder';
    perform cron.schedule('reminders', '* * * * *',
      $job$ select net.http_post(url := k.url, headers := '{"Content-Type": "application/json"}'::jsonb, body := '{"want": "send"}'::jsonb, timeout_milliseconds := 60000) from public.push_key k where exists (select 1 from public.due_now()) $job$);
    -- The job writes a line in its log every minute, so a week of them is enough
    perform cron.schedule('tidy-reminder-log', '17 3 * * *', $job$ delete from cron.job_run_details where end_time < now() - interval '7 days' $job$);
  end if;
end
$$;
