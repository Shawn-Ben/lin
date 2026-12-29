-- Everything someone logs, so all their devices match.
--
-- One row is one small thing: a food, the water of one day, a goal. `at` is when it was last changed on a device,
-- and the newest change wins. An empty value means it was removed.
-- As with the other tables, the app can only call the function below, and it only ever touches the caller's own rows.

create table public.entries (
  user_id uuid not null references auth.users (id) on delete cascade,
  path text not null check (char_length(path) between 3 and 200),
  value jsonb check (octet_length(value::text) <= 20000),
  at bigint not null, -- milliseconds since 1970
  seq bigint not null, -- counts up with every change, so a device can ask for what is new since last time
  primary key (user_id, path)
);
create index entries_seq on public.entries (user_id, seq);

alter table public.entries enable row level security;
revoke all on public.entries from public, anon, authenticated;

-- Sends up to 500 changes and gets back everything that is new since `since`.
-- changes: [{ "path": "day/2026-12-31/water", "value": 750, "at": 1798700000000 }]
create function public.sync_entries(changes jsonb, since bigint) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := auth.uid();
  latest bigint := (extract(epoch from clock_timestamp()) * 1000)::bigint + 60000; -- a phone with a wrong clock can't win forever
  top bigint;
  found jsonb;
  last_seq bigint;
  n integer;
begin
  if me is null then raise exception 'Log in first' using errcode = '42501'; end if;
  if jsonb_typeof(changes) is distinct from 'array' or jsonb_array_length(changes) > 500 then
    raise exception 'Send a list of at most 500 changes' using errcode = '22023';
  end if;
  -- One device at a time per person, so no change can slip in behind a number that was already handed out
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(me::text, 0));
  select coalesce(max(e.seq), 0) into top from public.entries e where e.user_id = me;

  if jsonb_array_length(changes) > 0 then
    if (select count(*) from public.entries e where e.user_id = me) > 200000 then
      raise exception 'This account is full' using errcode = '54000';
    end if;
    insert into public.entries as e (user_id, path, value, at, seq)
    select me, c.path, nullif(c.value, 'null'::jsonb), least(c.at, latest), top + row_number() over ()
    from jsonb_to_recordset(changes) as c (path text, value jsonb, at bigint)
    on conflict (user_id, path) do update set value = excluded.value, at = excluded.at, seq = excluded.seq
    where excluded.at > e.at
      -- The first time two devices meet, nobody knows which number is newer. The larger one of the same day is kept.
      or (excluded.at = e.at and e.path like 'day/%' and jsonb_typeof(e.value) = 'number' and jsonb_typeof(excluded.value) = 'number' and excluded.value > e.value);
    select coalesce(max(e.seq), 0) into top from public.entries e where e.user_id = me;
  end if;

  -- What changed elsewhere, and what this device sent but lost to a newer change. Its own accepted changes aren't sent back.
  select coalesce(jsonb_agg(jsonb_build_object('path', r.path, 'value', r.value, 'at', r.at) order by r.seq), '[]'::jsonb), max(r.seq), count(*)
    into found, last_seq, n
  from (
    select e.path, e.value, e.at, e.seq
    from public.entries e
    left join jsonb_to_recordset(changes) as c (path text, value jsonb) on c.path = e.path
    where e.user_id = me
      and (e.seq > since or c.path is not null)
      and (c.path is null or nullif(c.value, 'null'::jsonb) is distinct from e.value)
    order by e.seq
    limit 1000
  ) r;
  return jsonb_build_object('rows', found, 'more', n = 1000, 'since', case when n = 1000 then greatest(since, last_seq) else top end);
end
$$;

revoke execute on function public.sync_entries(jsonb, bigint) from public, anon;
grant execute on function public.sync_entries(jsonb, bigint) to authenticated;
