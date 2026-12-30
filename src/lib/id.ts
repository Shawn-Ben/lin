// crypto.randomUUID is missing when a phone opens the app over plain Wi-Fi (http), so this makes its own
export const newId = (at = Date.now()) => at.toString(36) + Math.random().toString(36).slice(2, 8)
// An id starts with the moment it was made
export const timeOf = (id: string): number => parseInt(id.slice(0, 8), 36)
