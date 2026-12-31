// Runs on Supabase. Searches for food by name: first in Lin's saved answers, then at Open Food Facts and USDA FoodData Central.
// Only the words are sent there, never who is asking.
//
// USDA needs a free key from https://fdc.nal.usda.gov/api-key-signup, saved as the secret USDA_API_KEY.
// Without it, this only searches Open Food Facts.
import { withSupabase } from 'npm:@supabase/server@1'
import { fromOff, fromUsda, toWords, type OnlineFood, type Source } from './search.ts'

const OFF = 'https://search.openfoodfacts.org/search'
const FIELDS = 'code,product_name,product_name_en,brands,serving_quantity,serving_quantity_unit,product_quantity,product_quantity_unit,nutrition_data_per,nutriments'
const AGENT = Deno.env.get('FOOD_LOOKUP_AGENT') ?? 'food-diary/1.0' // see food-lookup
const USDA = 'https://api.nal.usda.gov/fdc/v1/foods/search'
const KEY = Deno.env.get('USDA_API_KEY')

async function json(answer: Response): Promise<unknown> {
  if (!answer.ok) throw new Error(`status ${answer.status}`)
  return await answer.json()
}

async function askOff(words: string): Promise<OnlineFood[]> {
  const where = new URLSearchParams({ q: words, page_size: '40', langs: 'en', fields: FIELDS }) // many have no numbers, so ask for more than needed
  return fromOff(await json(await fetch(`${OFF}?${where}`, { headers: { 'User-Agent': AGENT }, signal: AbortSignal.timeout(12_000) })))
}

async function askUsda(words: string): Promise<OnlineFood[]> {
  const ask = (dataType: string[], pageSize: number) =>
    fetch(USDA, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Api-Key': KEY! }, body: JSON.stringify({ query: words, dataType, pageSize }), signal: AbortSignal.timeout(12_000) }).then(json)
  // Two questions, because the packaged foods would push plain ones like "egg" off the list
  const [plain, packaged] = await Promise.all([ask(['Foundation', 'SR Legacy', 'Survey (FNDDS)'], 10), ask(['Branded'], 10)])
  return [...fromUsda(plain, 8), ...fromUsda(packaged, 5)]
}

// deno-lint-ignore no-explicit-any
type Admin = any

// null = they can't be asked right now
async function look(admin: Admin, place: Source, words: string): Promise<OnlineFood[] | null> {
  const { data, error } = await admin.rpc('search_look', { place, wanted: words })
  if (error) throw error
  if (data.state !== 'ask') return data.state === 'saved' ? data.foods : null
  try {
    const foods = await (place === 'off' ? askOff : askUsda)(words)
    const kept = await admin.rpc('search_keep', { place, wanted: words, answer: foods })
    if (kept.error) console.error('Could not keep a copy:', kept.error.message)
    return foods
  } catch (e) {
    console.error(place, 'could not be searched:', (e as Error).message)
    return data.foods // an older copy is better than nothing
  }
}

async function search(req: Request, { supabaseAdmin: admin }: { supabaseAdmin: Admin }): Promise<Response> {
  const words = toWords((await req.json().catch(() => null))?.words)
  if (!words) return Response.json({ error: 'failed' }, { status: 400 })
  const places: Source[] = KEY ? ['usda', 'off'] : ['off']
  const found = await Promise.all(places.map((place) => look(admin, place, words)))
  if (found.every((f) => !f)) return Response.json({ error: 'busy' }, { status: 503 })
  return Response.json({ foods: found.flatMap((f) => f ?? []), missing: places.filter((_, i) => !found[i]) })
}

export default { fetch: withSupabase({ auth: 'user' }, search) }
