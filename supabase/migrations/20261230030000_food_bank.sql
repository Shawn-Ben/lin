-- The Food Bank: one list of foods that everyone with an account shares.
--
-- Anyone can add, edit and remove foods, except the starter foods from USDA.
-- Because anyone can change them, nothing is ever lost: food_history keeps how each food looked before every change.

-- 2 to 60 characters with at least one letter. Only Latin letters, so lookalike letters can't be used to add a food twice.
create function public.food_text_ok(words text, longest integer) returns boolean
language sql immutable set search_path = ''
as $$ select char_length(words) between 1 and longest and words !~ '  |^ | $' and words ~ '^[A-Za-z0-9À-ÖØ-öø-ÿ ,.''’&()%/+!:½¼¾⅓⅔-]+$' $$;

create table public.foods (
  id uuid primary key default gen_random_uuid(),
  name text not null check (public.food_text_ok(name, 60) and char_length(name) >= 2 and name ~ '[A-Za-zÀ-ÖØ-öø-ÿ]'),
  type text not null check (type in (
    'Alcohol', 'Baked', 'Bread', 'Creatine', 'Dairy', 'Dessert', 'Drink', 'Egg', 'Fast food', 'Fried', 'Fruit', 'Grain', 'Grilled', 'Legumes', 'Meal', 'Meat',
    'Noodles', 'Nuts and seeds', 'Other', 'Pasta', 'Protein', 'Rice', 'Salad', 'Sauce', 'Seafood', 'Snack', 'Soup', 'Steamed', 'Vegetable', 'Vitamin', 'Yogurt')),

  -- All numbers are for one serving, such as "1 cup" = 158 g. Empty means nobody listed it, which is not the same as 0.
  serving text not null default '1 serving' check (public.food_text_ok(serving, 24)),
  amount numeric check (amount > 0 and amount <= 5000),
  unit text not null default 'g' check (unit in ('g', 'ml')),
  kcal numeric check (kcal between 0 and 5000),
  protein numeric check (protein between 0 and 500),
  carbs numeric check (carbs between 0 and 1000),
  fat numeric check (fat between 0 and 500),
  fiber numeric check (fiber between 0 and 200),
  sugar numeric check (sugar between 0 and 1000),
  sodium numeric check (sodium between 0 and 20000), -- mg
  vitamins text[] not null default '{}' check (vitamins <@ array['A', 'B1', 'B2', 'B3', 'B5', 'B6', 'B7', 'B9', 'B12', 'C', 'D', 'E', 'K'] and cardinality(vitamins) <= 13), -- the ones it is high in

  starter boolean not null default false, -- from USDA, can't be changed in the app
  added_by uuid references auth.users (id) on delete set null,
  removed_at timestamptz,

  -- The same limits as checkFood in src/engine/food.ts: per 100 g, at most 900 kcal and 105 g of protein, carbs and fat together
  check (amount is null or (coalesce(kcal, 0) <= 9 * amount + 0.5 and coalesce(protein, 0) + coalesce(carbs, 0) + coalesce(fat, 0) <= 1.05 * amount + 0.2)),
  check (num_nonnulls(kcal, protein, carbs, fat, fiber, sugar, sodium) > 0 or type in ('Vitamin', 'Creatine'))
);
-- "Adobo" and "adobo" are the same food. A removed food frees its name.
create unique index foods_name on public.foods (lower(normalize(name, nfc))) where removed_at is null;

create table public.food_history (
  id bigint generated always as identity primary key,
  food uuid not null references public.foods (id) on delete cascade,
  who uuid references auth.users (id) on delete set null,
  did text not null check (did in ('add', 'edit', 'remove', 'restore')),
  before jsonb, -- the food as it was
  at timestamptz not null default now()
);
create index food_history_who on public.food_history (who, at);
create index food_history_food on public.food_history (food);
create index foods_added_by on public.foods (added_by);

alter table public.foods enable row level security;
alter table public.food_history enable row level security;
revoke all on public.foods, public.food_history from public, anon, authenticated;


-- Everything in one answer, because the app keeps a copy to search without internet
create function public.food_bank() returns jsonb
language sql stable security definer set search_path = ''
as $$
  select coalesce(jsonb_agg(to_jsonb(f) - 'added_by' - 'removed_at' order by lower(f.name)), '[]')
  from public.foods f
  where f.removed_at is null and auth.uid() is not null
$$;

-- Stops one account from flooding or emptying the list: 200 changes a day, of which 30 can be removals
create function public.food_limit_reached(removing boolean) returns boolean
language sql stable security definer set search_path = ''
as $$
  select count(*) >= 200 or (removing and count(*) filter (where did = 'remove') >= 30)
  from public.food_history
  where who = auth.uid() and at > now() - interval '1 day'
$$;

-- Adds a food, or edits it when it has an id. Answers 'saved', 'exists', 'invalid', 'locked', 'gone' or 'too_many'.
create function public.save_food(food jsonb) returns text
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
    if old.starter then return 'locked'; end if;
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
    set (name, type, serving, amount, unit, kcal, protein, carbs, fat, fiber, sugar, sodium, vitamins)
      = (new.name, new.type, new.serving, new.amount, new.unit, new.kcal, new.protein, new.carbs, new.fat, new.fiber, new.sugar, new.sodium, new.vitamins)
    where f.id = old.id;
  end if;
  insert into public.food_history (food, who, did, before) values (new.id, me, case when old.id is null then 'add' else 'edit' end, case when old.id is not null then to_jsonb(old) end);
  return 'saved';
exception
  when unique_violation then return 'exists';
  when check_violation or not_null_violation or data_exception or invalid_parameter_value then return 'invalid';
end
$$;

-- 'removed', 'gone', 'locked' or 'too_many'. The food only gets hidden, so it can come back.
create function public.remove_food(which uuid) returns text
language plpgsql security definer set search_path = ''
as $$
declare
  old public.foods;
begin
  if auth.uid() is null then return 'gone'; end if;
  select * into old from public.foods f where f.id = which and f.removed_at is null for update;
  if not found then return 'gone'; end if;
  if old.starter then return 'locked'; end if;
  if public.food_limit_reached(true) then return 'too_many'; end if;
  update public.foods f set removed_at = now() where f.id = which;
  insert into public.food_history (food, who, did, before) values (which, auth.uid(), 'remove', to_jsonb(old));
  return 'removed';
end
$$;

-- Undo for a removal. 'restored', 'exists' (someone added the same name since), 'gone' or 'too_many'.
create function public.restore_food(which uuid) returns text
language plpgsql security definer set search_path = ''
as $$
begin
  if auth.uid() is null then return 'gone'; end if;
  if public.food_limit_reached(false) then return 'too_many'; end if;
  update public.foods f set removed_at = null where f.id = which and f.removed_at is not null;
  if not found then return 'gone'; end if;
  insert into public.food_history (food, who, did) values (which, auth.uid(), 'restore');
  return 'restored';
exception
  when unique_violation then return 'exists';
end
$$;

revoke execute on function public.food_text_ok(text, integer), public.food_bank(), public.food_limit_reached(boolean), public.save_food(jsonb), public.remove_food(uuid), public.restore_food(uuid) from public, anon, authenticated;
grant execute on function public.food_bank(), public.save_food(jsonb), public.remove_food(uuid), public.restore_food(uuid) to authenticated;
