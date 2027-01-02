import type { SettingsView } from '../components/settingsViews.ts'
import { RECIPES, type Recipe } from '../food/recipes.ts'
import { PARTS } from '../engine/exercises.ts'
import { CARD_WORDS, LISTS, nameOf, pageOf, type ListId } from '../widgets/places.ts'
import { WIDGETS } from '../widgets/info.ts'
import { plain, searchFoods, type BankFood } from './foodBank.ts'
import { allExercises } from './exercises.ts'
import type { DateKey } from './dates.ts'
import { usesWeight } from './progress.ts'
import { recapWeeks } from './recap.ts'
import type { Data, Dish, PageId, WidgetId } from './store.ts'
import { usesCalories } from './treats.ts'

export type Go =
  | { to: 'food'; food: BankFood }
  | { to: 'dish'; dish: Dish }
  | { to: 'recipe'; recipe: Recipe }
  | { to: 'exercise'; id: string }
  | { to: 'place'; id: ListId | WidgetId }
  | { to: 'page'; page: PageId | 'food-bank' }
  | { to: 'recap' }
  | { to: 'setting'; view: 'menu' | 'name' | SettingsView }
export type Hit = { key: string; name: string; note: string; go: Go }
export type Found = { title: string; hits: Hit[] }

const PAGE_NAME: Record<PageId, string> = { home: 'Home', workout: 'Workout', diet: 'Diet', friends: 'Friends' }
const SETTINGS: { view: 'menu' | 'name' | SettingsView; name: string; words: string; account?: boolean }[] = [
  { view: 'menu', name: 'Your profile', words: 'photo picture avatar log out answers questions' },
  { view: 'name', name: 'Your name', words: 'change username', account: true },
  { view: 'settings', name: 'Settings', words: 'dark light mode automatic saturday weigh in sync' },
  { view: 'theme', name: 'Theme maker', words: 'dark light mode look style font color background preset' },
  { view: 'reminders', name: 'Reminders', words: 'notifications alarm remind me streak xp warning', account: true },
  { view: 'rest', name: 'Rest timer', words: 'seconds between sets pause' },
  { view: 'bukas', name: 'Bukas', words: 'doo tasks calendar schedule', account: true },
  { view: 'blocked', name: 'Blocked people', words: 'unblock', account: true },
  { view: 'data', name: 'Your data', words: 'download export delete account privacy' },
  { view: 'privacy', name: 'Privacy', words: 'google data' },
  { view: 'model', name: 'About the 3D body', words: 'credits license anatomy' },
]

// Forgiving on purpose: "push ups", "pushup" and "Push-up" are the same thing
const loose = (text: string) => {
  const t = plain(text).replace(/[’']/g, '')
  return `${t.replaceAll('-', ' ')} ${t.replaceAll('-', '')}`
}
const single = (word: string) => (word.length > 3 && word.endsWith('s') ? word.slice(0, -1) : word)
const has = (text: string, typed: string) => {
  const all = loose(text)
  return typed.replace(/[’']/g, '').split(/[\s-]+/).filter(Boolean).every((w) => all.includes(single(w)) || (w.endsWith('s') && all.split(/[^a-z0-9]+/).includes(w.slice(0, -1))))
}

const cap = (s: string) => s[0].toUpperCase() + s.slice(1)
const rank = (name: string, wanted: string) => {
  const text = plain(name)
  return text === wanted ? 0 : text.startsWith(wanted) ? 1 : text.split(/[^a-z0-9]+/).some((w) => w.startsWith(wanted.split(/\s+/)[0])) ? 2 : 3
}

type Options = { data: Data; today: DateKey; foods: BankFood[] | null; account: boolean; here?: PageId }

// Looks through all of Lin. The kind with the best match comes first, and inside a kind the best name.
export function searchAll(typed: string, { data, today, foods, account, here }: Options): Found[] {
  const wanted = plain(typed).trim()
  if (!wanted) return []
  const fits = (name: string, words = '') => has(`${name} ${words}`, wanted)
  const bank = (what: string) => (foods ? searchFoods(foods, what, 'ready') : [])
  const eatable = bank(wanted)
  const best = (hits: Hit[]) => hits.sort((a, b) => rank(a.name, wanted) - rank(b.name, wanted))

  const place = (id: ListId | WidgetId, words: string): Hit[] => {
    const page = pageOf(data, id, here)
    return fits(nameOf(id), words) ? [{ key: `place ${id}`, name: nameOf(id), note: page ? `On ${PAGE_NAME[page]}` : 'Not on your pages. Tap to add it back.', go: { to: 'place', id } }] : []
  }
  const hidden: string[] = [...(account ? [] : ['recipes', 'asked', 'add', 'friends']), ...(usesCalories(data) ? [] : ['treat']), ...(usesWeight(data) ? [] : ['weight']), 'bank', 'recap']
  const inLin: Hit[] = [
    ...(Object.keys(PAGE_NAME) as PageId[]).flatMap((page): Hit[] => (fits(PAGE_NAME[page]) ? [{ key: page, name: PAGE_NAME[page], note: 'Page', go: { to: 'page', page } }] : [])),
    ...(fits('Food Bank', LISTS.bank.words) ? [{ key: 'food-bank', name: 'Food Bank', note: LISTS.bank.about, go: { to: 'page', page: 'food-bank' } } as Hit] : []),
    ...(fits(LISTS.recap.name, LISTS.recap.words) && recapWeeks(data, today).length ? [{ key: 'recap', name: LISTS.recap.name, note: 'Look back on your weeks', go: { to: 'recap' } } as Hit] : []),
    ...WIDGETS.filter((w) => !hidden.includes(w.id)).flatMap((w) => place(w.id, CARD_WORDS[w.id])),
    ...(Object.entries(LISTS) as [ListId, { words?: string }][]).filter(([id]) => !hidden.includes(id)).flatMap(([id, l]) => place(id, l.words ?? '')),
    ...SETTINGS.filter((s) => (account || !s.account) && fits(s.name, s.words)).map((s): Hit => ({ key: `set ${s.view}`, name: s.name, note: s.view === 'menu' || s.view === 'settings' ? 'Behind your photo' : 'In Settings', go: { to: 'setting', view: s.view } })),
  ]
  const all: Found[] = [
    { title: 'My dishes', hits: best(data.dishes.filter((d) => fits(d.name)).map((dish): Hit => ({ key: `dish ${dish.id}`, name: dish.name, note: 'Add a serving to today', go: { to: 'dish', dish } }))) },
    { title: 'Saved meals', hits: best(data.saved.filter((m) => fits(m.name, m.foods.map((f) => f.name).join(' '))).map((m): Hit => ({ key: `meal ${m.id}`, name: m.name, note: m.foods.map((f) => f.name).join(', '), go: { to: 'place', id: 'saved' } }))) },
    { title: 'Foods', hits: (eatable.length ? eatable : bank(wanted.split(/\s+/).map(single).join(' '))).map((food): Hit => ({ key: `food ${food.id}`, name: food.name, note: food.type, go: { to: 'food', food } })) },
    { title: 'Recipes', hits: account ? best(RECIPES.filter((r) => fits(r.name, r.needs.map((n) => n.any[0]).join(' '))).map((recipe): Hit => ({ key: `recipe ${recipe.name}`, name: recipe.name, note: `${recipe.minutes} min`, go: { to: 'recipe', recipe } }))) : [] },
    { title: 'Saved workouts', hits: best(data.routines.filter((r) => fits(r.name)).map((r): Hit => ({ key: `routine ${r.id}`, name: r.name, note: `${r.exercises.length} ${r.exercises.length === 1 ? 'exercise' : 'exercises'}`, go: { to: 'place', id: 'routines' } }))) },
    {
      title: 'Exercises',
      hits: best(
        allExercises(data).flatMap((e): Hit[] => {
          const part = PARTS[e.main].find((p) => p.id === e.part)
          return fits(e.name, `${e.main} ${part ? `${part.name} ${part.note ?? ''}` : ''}`) ? [{ key: `exercise ${e.id}`, name: e.name, note: cap(e.main), go: { to: 'exercise', id: e.id } }] : []
        }),
      ),
    },
    { title: 'In Lin', hits: best(inLin) },
  ]
  return all.filter((f) => f.hits.length).sort((a, b) => rank(a.hits[0].name, wanted) - rank(b.hits[0].name, wanted))
}
