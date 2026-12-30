import { accountsConnected, supabase } from './auth.ts'
import { problemFrom, ReadError, type PhotoProblem } from './readFood.ts'

export type AskProblem = PhotoProblem | 'your_limit'

export class AskError extends Error {
  problem: AskProblem
  constructor(problem: AskProblem) {
    super(problem)
    this.problem = problem
  }
}

export const ASK_PROBLEM: Partial<Record<AskProblem, string>> = {
  not_connected: 'Ask AI isn’t connected yet.',
  log_in: 'Your login has ended. Log out, log in again, and try once more.',
  offline: 'This needs the internet. Check your connection and try again.',
  busy: 'The AI is busy. Wait a minute, then try again.',
  daily_limit: 'Today’s free questions are used up for everyone. They come back tomorrow.',
  your_limit: 'You’ve asked 30 things today, which is the most for one day. Try again tomorrow.',
  not_allowed: 'The AI can’t answer that one.',
  failed: 'No answer came back. Try again.',
}
export const problemOf = (e: unknown): AskProblem => (e instanceof AskError || e instanceof ReadError ? e.problem : 'failed')

// Sends a question to the "ask" function. Only what is in `body` leaves the phone.
export async function askAi(body: Record<string, unknown>, signal: AbortSignal): Promise<unknown> {
  if (!accountsConnected) throw new AskError('not_connected')
  const { data, error } = await (await supabase()).functions.invoke('ask', { body, signal, timeout: 60_000 })
  if (!error) return data
  const said = error.context instanceof Response ? await error.context.clone().json().catch(() => null) : null
  throw new AskError(said?.error === 'your_limit' ? 'your_limit' : await problemFrom(error))
}
