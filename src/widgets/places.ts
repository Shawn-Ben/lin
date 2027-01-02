import { add } from '../lib/arrange.ts'
import { arrangedOn, emptyData, type Data, type PageId, type WidgetId } from '../lib/store.ts'
import { infoOf } from './info.ts'

type Place = { page: PageId; name: string; about: string; words?: string } // words: other things people may call it

// Every list on every page. The pages, "Add widgets" and the search all take the names from here.
export const LISTS = {
  recap: { page: 'home', name: 'Your week', about: 'A look back, on Sunday and Monday', words: 'weekly recap summary review' },
  streak: { page: 'home', name: 'Streak', about: 'Your days in a row', words: 'flame earlier days calendar' },
  feel: { page: 'home', name: 'How I feel', about: 'A check that fits today’s plan to how you are', words: 'mood tired sleepy energy' },
  goals: { page: 'home', name: 'Goals', about: 'Things you want to repeat, to tick off', words: 'habits to do list' },
  level: { page: 'workout', name: 'Your level', about: 'The body you can turn, with your rank', words: 'rank xp body model copper silver gold' },
  train: { page: 'workout', name: 'What to train', about: 'Your workout plan, or what fits today', words: 'choose workout plan program routine split exercise push pull legs upper lower core full body' },
  today: { page: 'workout', name: 'Today’s workout', about: 'Exercises you did today', words: 'sets log' },
  routines: { page: 'workout', name: 'Saved workouts', about: 'Exercises you do together, like push day', words: 'routine split program push pull legs' },
  'muscle-levels': { page: 'workout', name: 'Muscle levels', about: 'Every muscle with its level', words: 'chest back legs arms rank' },
  cardio: { page: 'workout', name: 'Cardio', about: 'Runs, walks and rides', words: 'running walking cycling bike jog' },
  week: { page: 'workout', name: 'This week', about: 'Workout days this week', words: 'weekly goal days' },
  progress: { page: 'workout', name: 'Your progress', about: 'A small line for every exercise', words: 'chart graph best record' },
  recent: { page: 'workout', name: 'Recent workouts', about: 'Your last six workouts', words: 'history past' },
  photo: { page: 'diet', name: 'Food photo', about: 'Read a plate, a label or a barcode, or search online', words: 'camera scan nutrition label internet brand usda' },
  bank: { page: 'diet', name: 'Food Bank', about: 'Foods shared by everyone', words: 'database foods list add edit shared' },
  dishes: { page: 'diet', name: 'My dishes', about: 'What you cook, with its numbers', words: 'homemade cooking' },
  saved: { page: 'diet', name: 'Saved meals', about: 'Meals you log again with one tap', words: 'favorites' },
  eaten: { page: 'diet', name: 'Eaten today', about: 'Everything you logged today', words: 'food log diary edit remove delete' },
  ideas: { page: 'diet', name: 'Meal ideas', about: 'What fits in what is left today', words: 'suggestions breakfast lunch dinner snack merienda' },
  recipes: { page: 'diet', name: 'Recipes', about: 'What you can cook with what is at home', words: 'cook ingredients ulam' },
  treat: { page: 'diet', name: 'Treat meal', about: 'Spread a big meal over the week', words: 'cheat feast party plan' },
  supplements: { page: 'diet', name: 'Supplements', about: 'What’s worth it, and what to skip', words: 'creatine whey vitamins' },
  add: { page: 'friends', name: 'Add a friend', about: 'Type the exact name they use in Lin', words: 'invite' },
  friends: { page: 'friends', name: 'Your friends', about: 'Everyone with their streak' },
  asked: { page: 'friends', name: 'Waiting for an answer', about: 'People you asked', words: 'requests pending' },
} as const satisfies Record<string, Place>
export type ListId = keyof typeof LISTS

export const CARD_WORDS: Record<WidgetId, string> = {
  calories: 'kcal energy eaten left',
  nutrition: 'macros carbs fat protein',
  water: 'drink glass hydration',
  protein: 'macros',
  steps: 'walking',
  workout: 'minutes active',
  sleep: 'night hours bed',
  weight: 'weigh in scale kg',
  muscles: 'volume weekly sets',
}
const CARDS_ON: Record<PageId, WidgetId[]> = { home: emptyData().layout.map((l) => l.id), workout: ['muscles', 'workout', 'steps', 'weight'], diet: ['calories', 'nutrition', 'water', 'protein'], friends: [] }
const PAGES: PageId[] = ['home', 'workout', 'diet', 'friends']

export const list = (id: ListId) => ({ id, name: LISTS[id].name, about: LISTS[id].about, start: true })
const isList = (id: string): id is ListId => id in LISTS
export const nameOf = (id: ListId | WidgetId) => (isList(id) ? LISTS[id].name : infoOf(id).name)
const usually = (id: ListId | WidgetId) => PAGES.filter((p) => (isList(id) ? LISTS[id].page === p : CARDS_ON[p].includes(id)))

// The page something is on right now, starting with the one you are looking at. null when you removed it everywhere.
export function pageOf(data: Data, id: ListId | WidgetId, here?: PageId): PageId | null {
  const there = (p: PageId) => {
    const yours = arrangedOn(data, p)
    return !yours?.hidden.includes(id) && (usually(id).includes(p) || !!yours?.order.includes(id))
  }
  return (here && there(here) ? here : PAGES.find(there)) ?? null
}
// Puts something you removed back on its page
export function putBack(data: Data, id: ListId | WidgetId): { page: PageId; data: Data } {
  const page = usually(id)[0]
  const yours = arrangedOn(data, page)
  return { page, data: yours ? { ...data, pages: { ...data.pages, [page]: add(yours, id) } } : data }
}
