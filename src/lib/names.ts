export const LONGEST_NAME = 24

// "é" can be typed as one character or two. This makes both the same, and removes extra spaces.
export const cleanName = (name: string) => name.normalize('NFC').trim().replace(/\s+/g, ' ')

const LETTER = 'A-Za-z0-9À-ÖØ-öø-ÿ'
const ALLOWED = new RegExp(`^[${LETTER}]+([ ._'-][${LETTER}]+)*$`)

export const TAKEN = 'Someone already uses that name. Try another one.'

// The database checks the same rules again (name_ok in supabase/migrations), so keep the two in step
export function nameProblem(name: string): string | null {
  if (!name) return 'Enter a name.'
  if (name.length < 2) return 'Use at least 2 characters.'
  if (name.length > LONGEST_NAME) return `Use ${LONGEST_NAME} characters or fewer.`
  if (!ALLOWED.test(name)) return 'Use letters and numbers. You can put a space or . _ - \' between them.'
  return null
}
