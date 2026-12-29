-- The Saturday phone reminder.
--
-- A phone that wants it hands over a push address from Apple, Google, Mozilla or Microsoft. Every hour the job at the bottom
-- calls the function in supabase/functions/remind, which asks reminders_due() who it is 8 in the morning for and sends it.
-- The message itself is empty, so nothing about anyone goes through those companies. The phone writes the text (public/push.js).

-- One row. The function makes this key pair the first time it runs, and only the function can read it.
create table public.push_key (
  one boolean primary key default true check (one),
  shared text not null,
  secret jsonb not null,
  url text not null -- where the hourly job finds the function
);

create table public.push_devices (
  address text primary key check (
    char_length(address) <= 1000 and
    address ~ '^https://([a-z0-9-]+\.)*(push\.apple\.com|fcm\.googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com)/'
  ),
  user_id uuid not null references auth.users (id) on delete cascade,
  zone text not null, -- such as "Asia/Manila"
  told date, -- the last Saturday it was reminded
  hello boolean not null default false, -- send one right away, to show that it works
  made_at timestamptz not null default now()
);
create index push_devices_user on public.push_devices (user_id);

alter table public.push_key enable row level security;
alter table public.push_devices enable row level security;
revoke all on public.push_key, public.push_devices from public, anon, authenticated;

create function public.save_device(address text, zone text, hello boolean) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := auth.uid();
  good text := coalesce((select z.name from pg_catalog.pg_timezone_names z where z.name = save_device.zone limit 1), 'UTC');
begin
  if me is null then raise exception 'Log in first' using errcode = '42501'; end if;
  insert into public.push_devices as d (address, user_id, zone, hello)
  values (save_device.address, me, good, save_device.hello)
  on conflict on constraint push_devices_pkey do update
    set user_id = me, zone = good, hello = d.hello or excluded.hello, told = case when d.user_id = me then d.told end;
  -- Old phones drop out
  delete from public.push_devices d where d.user_id = me and d.address not in (
    select n.address from public.push_devices n where n.user_id = me order by n.made_at desc, n.address limit 6);
end
$$;

create function public.remove_device(address text) returns void
language sql security definer set search_path = ''
as $$ delete from public.push_devices d where d.address = remove_device.address and d.user_id = auth.uid() $$;

-- ---- only for the function ----
create function public.push_setup(shared text, secret jsonb, url text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
begin
  if push_setup.shared is not null then
    insert into public.push_key (shared, secret, url) values (push_setup.shared, push_setup.secret, push_setup.url) on conflict (one) do nothing;
  end if;
  return (select jsonb_build_object('shared', k.shared, 'secret', k.secret) from public.push_key k);
end
$$;

-- Saturday from 8 to 11 in the morning where the phone is, once. Skips people who turned the question off, already weighed in,
-- or answered that weight should stay out of the app. Marks them as told at the same moment, so nobody gets it twice.
create function public.reminders_due() returns setof text
language sql security definer set search_path = ''
as $$
  update public.push_devices d
  set told = case when d.hello then d.told else (now() at time zone d.zone)::date end, hello = false
  where d.hello or (
    extract(isodow from now() at time zone d.zone) = 6
    and extract(hour from now() at time zone d.zone) between 8 and 11
    and d.told is distinct from (now() at time zone d.zone)::date
    and not exists (
      select 1 from public.entries e
      where e.user_id = d.user_id and e.value is not null and (
        (e.path = 'set/weighAsk' and e.value = 'false'::jsonb)
        or (e.path = 'set/answers' and e.value -> 'care' = 'true'::jsonb)
        or e.path = 'day/' || to_char(now() at time zone d.zone, 'YYYY-MM-DD') || '/weight'
      )
    )
  )
  returning d.address
$$;

create function public.devices_gone(addresses text[]) returns void
language sql security definer set search_path = ''
as $$ delete from public.push_devices d where d.address = any (addresses) $$;

revoke execute on function public.save_device(text, text, boolean), public.remove_device(text), public.push_setup(text, jsonb, text), public.reminders_due(), public.devices_gone(text[]) from public, anon, authenticated;
grant execute on function public.save_device(text, text, boolean), public.remove_device(text) to authenticated;
grant execute on function public.push_setup(text, jsonb, text), public.reminders_due(), public.devices_gone(text[]) to service_role;

-- ---- every hour ----
do $$
begin
  if exists (select 1 from pg_catalog.pg_available_extensions where name = 'pg_cron') and exists (select 1 from pg_catalog.pg_available_extensions where name = 'pg_net') then
    create schema if not exists extensions;
    create extension if not exists pg_cron with schema pg_catalog;
    create extension if not exists pg_net with schema extensions;
    perform cron.schedule('saturday-reminder', '0 * * * *',
      $job$ select net.http_post(url := k.url, headers := '{"Content-Type": "application/json"}'::jsonb, body := '{"want": "send"}'::jsonb) from public.push_key k $job$);
  end if;
end
$$;
