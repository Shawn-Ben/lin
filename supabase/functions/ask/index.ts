// Runs on Supabase, not in the app. Answers a question, or makes up recipes from food someone has at home, with Google's Gemini.
// The app sends no name, photo, weight or health answers. Nothing is saved here except how many questions someone asked today,
// and `store: false` asks Google not to keep the request in its history.
import { withSupabase } from 'npm:@supabase/server@1'
import { textOf, toQuestion } from './ask.ts'

// Not the models that read photos, so a long chat never uses up today's free photos
const MODEL = 'gemini-3.6-flash'
const BACKUP = 'gemini-3.1-flash-lite' // used when MODEL is too busy or its free daily limit is used up
const ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/interactions'
const TOTAL_TIME = 54_000 // the app stops waiting after 60 seconds
const MODEL_TIME = 25_000

const SAFETY = [{ type: 'sexually_explicit', threshold: 'block_medium_and_above' }]
const BLOCKED = ['safety', 'prohibited_content', 'blocklist']

type Problem = 'not_connected' | 'busy' | 'daily_limit' | 'your_limit' | 'not_allowed' | 'not_food' | 'failed'
const fail = (error: Problem, status: number) => Response.json({ error }, { status })

// deno-lint-ignore no-explicit-any
async function answer(req: Request, { supabase }: { supabase: any }): Promise<Response> {
  const key = Deno.env.get('GEMINI_API_KEY')
  if (!key) return fail('not_connected', 503)
  const question = toQuestion(await req.json().catch(() => null))
  if (!question) return fail('failed', 400)

  const { data: allowed, error } = await supabase.rpc('ask_ai')
  if (error) throw error
  if (!allowed) return fail('your_limit', 429)

  const start = Date.now()
  const ask = async (model: string, until: number): Promise<Response | null> => {
    try {
      return await fetch(ENDPOINT, {
        method: 'POST',
        signal: AbortSignal.timeout(Math.max(1, start + until - Date.now())),
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key, 'Api-Revision': '2026-05-20' },
        body: JSON.stringify({ model, store: false, safety_settings: SAFETY, ...question.request }),
      })
    } catch {
      return null // too slow, or Google can't be reached
    }
  }
  let got = await ask(MODEL, MODEL_TIME)
  if (!got || got.status === 429 || got.status >= 500) {
    console.warn(`${MODEL} can't answer now (${got?.status ?? 'no answer'}), using ${BACKUP}`)
    got = await ask(BACKUP, TOTAL_TIME)
    if (!got) return fail('busy', 503)
  }

  const result = await got.json().catch(() => null)
  if (!got.ok) {
    const { code, message } = result?.error ?? {}
    if (BLOCKED.includes(code)) return fail('not_allowed', 422)
    console.error('Gemini said no:', got.status, code, message)
    if (got.status === 429) return code === 'quota_exceeded' ? fail('daily_limit', 429) : fail('busy', 429)
    if (got.status === 401 || got.status === 403) return fail('not_connected', 503)
    return got.status >= 500 ? fail('busy', 503) : fail('failed', 502)
  }
  const text = textOf(result)
  if (!text) {
    console.error('Gemini gave no usable answer:', result?.status, result?.errors)
    return fail('failed', 502)
  }
  if (question.kind === 'chat') return Response.json({ text })
  try {
    const { shows, recipes } = JSON.parse(text)
    if (shows === 'sexual') return fail('not_allowed', 422)
    if (shows === 'unrelated') return fail('not_food', 422)
    return Response.json({ recipes })
  } catch {
    return fail('failed', 502)
  }
}

export default { fetch: withSupabase({ auth: 'user' }, answer) }
