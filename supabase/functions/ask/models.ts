// The AI models behind LinAI. The app reads this file too, to show which one is answering, so a new model only has to be changed here.
// Not the models that read photos, so a long chat never uses up today's free photos.
export const MODEL = 'gemini-3.6-flash'
export const BACKUP = 'gemini-3.1-flash-lite' // used when MODEL is too busy or its free daily limit is used up

export const NAMES: Record<string, string> = {
  [MODEL]: 'Gemini 3.6 Flash',
  [BACKUP]: 'Gemini 3.1 Flash-Lite',
}
