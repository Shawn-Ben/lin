// Runs on Supabase. Looks up one barcode: first in Lin's saved copies, then at Open Food Facts.
// Only the barcode is sent there, never who is asking.
import { withSupabase } from 'npm:@supabase/server@1'
import { isBarcode, toProduct, type Product } from './product.ts'

const SOURCE = 'https://world.openfoodfacts.org/api/v2/product/'
const FIELDS = 'product_name,product_name_en,brands,serving_quantity,serving_quantity_unit,product_quantity,product_quantity_unit,nutrition_data_per,nutriments'
// Open Food Facts asks apps to say who they are, like "AppName/1.0 (contact@example.com)". Set that as a secret, so no address is in this public code.
const AGENT = Deno.env.get('FOOD_LOOKUP_AGENT') ?? 'food-diary/1.0'

// deno-lint-ignore no-explicit-any
type Admin = any

async function ask(code: string): Promise<{ food: Product | null } | null> {
  try {
    const answer = await fetch(`${SOURCE}${code}.json?fields=${FIELDS}`, { headers: { 'User-Agent': AGENT }, signal: AbortSignal.timeout(10_000) })
    if (answer.status !== 404 && !answer.ok) {
      console.error('Open Food Facts said no:', answer.status)
      return null
    }
    const said = await answer.json()
    return { food: said?.product ? toProduct(said.product) : null }
  } catch (e) {
    console.error('Open Food Facts could not be reached:', (e as Error).name)
    return null
  }
}

async function lookUp(req: Request, { supabaseAdmin: admin }: { supabaseAdmin: Admin }): Promise<Response> {
  const { barcode } = ((await req.json().catch(() => null)) ?? {}) as { barcode?: unknown }
  if (typeof barcode !== 'string' || !isBarcode(barcode)) return Response.json({ error: 'failed' }, { status: 400 })

  const { data, error } = await admin.rpc('barcode_look', { which: barcode })
  if (error) throw error
  if (data.state === 'saved') return Response.json({ food: data.food })
  if (data.state === 'busy') return Response.json({ error: 'busy' }, { status: 429 })

  const answer = await ask(barcode)
  // Their site is down: an older copy is better than nothing
  if (!answer) return data.food ? Response.json({ food: data.food }) : Response.json({ error: 'busy' }, { status: 503 })
  const kept = await admin.rpc('barcode_keep', { which: barcode, answer: answer.food })
  if (kept.error) console.error('Could not keep a copy:', kept.error.message)
  return Response.json({ food: answer.food })
}

export default { fetch: withSupabase({ auth: 'user' }, lookUp) }
