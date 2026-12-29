// Runs on Supabase. Sends the Saturday weigh-in reminder to phones that asked for it.
// Anyone may call it, because it only ever does two harmless things: hand out the public key, and send what is due right now.
// The database decides who that is and marks them as told, so calling it a hundred times still sends one reminder.
import { withSupabase } from 'npm:@supabase/server@1'

const SITE = 'https://lin-locked-in.vercel.app' // tells Apple and Google whose reminders these are

const text = new TextEncoder()
const base64url = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')
const fromBase64url = (s: string) => Uint8Array.from(atob(s.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0))
const EC = { name: 'ECDSA', namedCurve: 'P-256' }

type Keys = { shared: string; secret: JsonWebKey }
// deno-lint-ignore no-explicit-any
type Admin = any

// The key pair proves that a reminder really comes from Lin. It is made here once and never leaves Supabase.
async function keys(admin: Admin): Promise<Keys> {
  const { data, error } = await admin.rpc('push_setup', { shared: null, secret: null, url: null })
  if (error) throw error
  if (data) return data
  const pair = await crypto.subtle.generateKey(EC, true, ['sign', 'verify'])
  const secret = await crypto.subtle.exportKey('jwk', pair.privateKey)
  const shared = base64url(new Uint8Array([4, ...fromBase64url(secret.x!), ...fromBase64url(secret.y!)]))
  const made = await admin.rpc('push_setup', { shared, secret, url: `${Deno.env.get('SUPABASE_URL')}/functions/v1/remind` })
  if (made.error) throw made.error
  return made.data
}

async function pass(address: string, key: CryptoKey) {
  const part = (o: unknown) => base64url(text.encode(JSON.stringify(o)))
  const body = `${part({ typ: 'JWT', alg: 'ES256' })}.${part({ aud: new URL(address).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: SITE })}`
  return `${body}.${base64url(new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, text.encode(body))))}`
}

async function remind(req: Request, { supabaseAdmin: admin }: { supabaseAdmin: Admin }): Promise<Response> {
  const { want } = ((await req.json().catch(() => null)) ?? {}) as { want?: unknown }
  const pair = await keys(admin)
  if (want === 'key') return Response.json({ key: pair.shared })

  const { data, error } = await admin.rpc('reminders_due')
  if (error) throw error
  const due = (data ?? []) as string[]
  if (!due.length) return Response.json({ sent: 0 })
  const key = await crypto.subtle.importKey('jwk', pair.secret, EC, false, ['sign'])
  const answers = await Promise.all(
    due.map(async (address) => {
      try {
        const res = await fetch(address, {
          method: 'POST',
          headers: { Authorization: `vapid t=${await pass(address, key)}, k=${pair.shared}`, TTL: '14400', Urgency: 'high', Topic: 'weigh-in' },
          signal: AbortSignal.timeout(10_000),
        })
        if (!res.ok) console.error('push refused', new URL(address).host, res.status, (await res.text()).slice(0, 200))
        return { address, status: res.status }
      } catch (e) {
        console.error('push failed', new URL(address).host, (e as Error).name)
        return { address, status: 0 }
      }
    }),
  )
  const gone = answers.filter((a) => a.status === 404 || a.status === 410).map((a) => a.address)
  if (gone.length) await admin.rpc('devices_gone', { addresses: gone })
  return Response.json({ sent: answers.filter((a) => a.status >= 200 && a.status < 300).length })
}

export default { fetch: withSupabase({ auth: 'none' }, remind) }
