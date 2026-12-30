-- Packaged foods from Open Food Facts, so the same barcode isn't asked for twice.
--
-- They stay in this table and are never mixed with the Food Bank: their licence (ODbL) asks for that.
-- Nothing here says who scanned what.

create table public.barcode_foods (
  code text primary key check (code ~ '^[0-9]{8}([0-9]{5,6})?$'),
  food jsonb check (octet_length(food::text) <= 2000), -- empty when nobody knows it
  kept_at timestamptz, -- when an answer came in. Empty while the first one is on its way.
  asked_at timestamptz not null default now()
);
create index barcode_foods_asked on public.barcode_foods (asked_at);

alter table public.barcode_foods enable row level security;
revoke all on public.barcode_foods from public, anon, authenticated;

-- What to do with a barcode: "saved" (use this answer), "ask" (go and ask Open Food Facts) or "busy" (too many questions this minute).
-- Everyone shares one limit there of 15 a minute, so Lin stops at 12.
create function public.barcode_look(which text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  found public.barcode_foods;
begin
  select * into found from public.barcode_foods b where b.code = which;
  -- A known food stays good for 30 days. Someone may add an unknown one any day, so that is asked again after a day.
  if found.kept_at > now() - (case when found.food is null then interval '1 day' else interval '30 days' end) then
    return jsonb_build_object('state', 'saved', 'food', found.food);
  end if;
  perform pg_catalog.pg_advisory_xact_lock(7306);
  if (select count(*) from public.barcode_foods b where b.asked_at > now() - interval '1 minute') >= 12 then
    return jsonb_build_object('state', case when found.food is null then 'busy' else 'saved' end, 'food', found.food);
  end if;
  insert into public.barcode_foods (code) values (which) on conflict (code) do update set asked_at = now();
  return jsonb_build_object('state', 'ask', 'food', found.food);
end
$$;

create function public.barcode_keep(which text, answer jsonb) returns void
language sql security definer set search_path = ''
as $$
  delete from public.barcode_foods b where b.asked_at < now() - interval '60 days';
  update public.barcode_foods b set food = nullif(answer, 'null'::jsonb), kept_at = now() where b.code = which;
$$;

-- Only the food-lookup function may use these
revoke execute on function public.barcode_look(text), public.barcode_keep(text, jsonb) from public, anon, authenticated;
grant execute on function public.barcode_look(text), public.barcode_keep(text, jsonb) to service_role;
