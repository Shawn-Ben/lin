// Runs on Supabase. Sends your own reminders and the Saturday weigh-in to phones that asked for them.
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

// Locks the message so only that phone can open it (RFC 8291). The push service in between sees nothing but noise.
async function seal(message: unknown, phoneKey: string, phoneSecret: string) {
  const join = (...parts: Uint8Array[]) => Uint8Array.from(parts.flatMap((p) => [...p]))
  const stretch = async (from: Uint8Array, salt: Uint8Array, info: Uint8Array, length: number) =>
    new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, await crypto.subtle.importKey('raw', from, 'HKDF', false, ['deriveBits']), length * 8))
  const curve = { name: 'ECDH', namedCurve: 'P-256' }
  const theirs = fromBase64url(phoneKey)
  const pair = await crypto.subtle.generateKey(curve, true, ['deriveBits'])
  const ours = new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey))
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: await crypto.subtle.importKey('raw', theirs, curve, false, []) }, pair.privateKey, 256))
  const start = await stretch(shared, fromBase64url(phoneSecret), join(text.encode('WebPush: info\0'), theirs, ours), 32)
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const lock = await crypto.subtle.importKey('raw', await stretch(start, salt, text.encode('Content-Encoding: aes128gcm\0'), 16), 'AES-GCM', false, ['encrypt'])
  const iv = await stretch(start, salt, text.encode('Content-Encoding: nonce\0'), 12)
  const locked = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, lock, join(text.encode(JSON.stringify(message)), new Uint8Array([2])))
  return join(salt, new Uint8Array([0, 0, 16, 0, ours.length]), ours, new Uint8Array(locked)) // 0 0 16 0 = pieces of 4096 bytes
}

type Due = { address: string; phone_key: string | null; phone_secret: string | null; kind: 'hello' | 'weigh' | 'own'; id: string; words: string | null }

async function remind(req: Request, { supabaseAdmin: admin }: { supabaseAdmin: Admin }): Promise<Response> {
  const { want } = ((await req.json().catch(() => null)) ?? {}) as { want?: unknown }
  const pair = await keys(admin)
  if (want === 'key') return Response.json({ key: pair.shared })

  const { data, error } = await admin.rpc('pushes_due')
  if (error) throw error
  const due = (data ?? []) as Due[]
  if (!due.length) return Response.json({ sent: 0 })
  const key = await crypto.subtle.importKey('jwk', pair.secret, EC, false, ['sign'])
  const answers = await Promise.all(
    due.map(async ({ address, phone_key, phone_secret, kind, id, words }) => {
      try {
        // Phones that still have an older version of Lin didn't hand over a key. They get an empty message and write the text themselves.
        const body = phone_key && phone_secret ? await seal({ kind, id, text: words }, phone_key, phone_secret) : undefined
        const topic = /^[A-Za-z0-9_-]{1,32}$/.test(id) ? { Topic: id } : undefined // a newer one replaces an older one that is still on its way
        const res = await fetch(address, {
          method: 'POST',
          headers: { Authorization: `vapid t=${await pass(address, key)}, k=${pair.shared}`, TTL: kind === 'own' ? '3600' : '14400', Urgency: 'high', ...topic, ...(body && { 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream' }) },
          body,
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
