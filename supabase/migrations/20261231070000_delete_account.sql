-- Deletes the account of the person who asks, right away and for good. The app asks for the password first.
--
-- Everything tied to the account goes with it: logs, answers, name, photo, streak, friends, blocks, phones and reminders.
-- Foods they added to the shared Food Bank stay for everyone else, without any link to who added them.
create function public.delete_account() returns void
language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := auth.uid();
begin
  if me is null then raise exception 'Log in first' using errcode = '42501'; end if;
  -- Older versions of a food are kept to undo mistakes, and those remember who added it
  update public.food_history h set before = h.before - 'added_by' where h.before ->> 'added_by' = me::text;
  delete from auth.users u where u.id = me;
end
$$;

-- For your other devices: they stay logged in for up to an hour, and clear themselves when this says yes
create function public.account_gone() returns boolean
language sql stable security definer set search_path = ''
as $$ select auth.uid() is not null and not exists (select 1 from auth.users u where u.id = auth.uid()) $$;

revoke execute on function public.delete_account(), public.account_gone() from public, anon, authenticated;
grant execute on function public.delete_account(), public.account_gone() to authenticated;
