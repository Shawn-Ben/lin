import { supabase } from './auth.ts'

export class NoConnection extends Error {
  constructor() {
    super('No connection. Check your internet and try again.')
  }
}

// Runs one of the functions in supabase/migrations. They are the only way the app reaches names, photos and friends.
export async function call<T>(name: string, args: Record<string, unknown> = {}): Promise<T> {
  const { data, error, status } = await (await supabase()).rpc(name, args)
  if (error) throw status === 0 || !navigator.onLine ? new NoConnection() : new Error('That didn’t work. Try again in a moment.')
  return data as T
}
