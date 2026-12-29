import { supabase } from './auth.ts'

// Runs one of the functions in supabase/migrations. They are the only way the app reaches names, photos and friends.
export async function call<T>(name: string, args: Record<string, unknown> = {}): Promise<T> {
  const { data, error, status } = await (await supabase()).rpc(name, args)
  if (error) throw new Error(status === 0 || !navigator.onLine ? 'No connection. Check your internet and try again.' : 'That didn’t work. Try again in a moment.')
  return data as T
}
