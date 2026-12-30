-- Counts how often someone asks the AI in a day, so one person can't use up the free daily limit that everyone shares.
-- Only the number is kept, never the questions or the answers.
create table public.ai_asked (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null,
  times integer not null default 1,
  primary key (user_id, day)
);
alter table public.ai_asked enable row level security;
revoke all on public.ai_asked from public, anon, authenticated;

-- Counts one question. Says no after 30 in a day.
create function public.ask_ai() returns boolean
language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := auth.uid();
  today date := (now() at time zone 'utc')::date;
  used integer;
begin
  if me is null then raise exception 'Log in first' using errcode = '42501'; end if;
  delete from public.ai_asked a where a.user_id = me and a.day < today;
  insert into public.ai_asked (user_id, day) values (me, today)
    on conflict (user_id, day) do update set times = least(public.ai_asked.times + 1, 31)
    returning times into used;
  return used <= 30;
end
$$;
revoke execute on function public.ask_ai() from public, anon;
grant execute on function public.ask_ai() to authenticated;
