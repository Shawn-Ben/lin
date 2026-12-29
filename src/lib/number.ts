// Reads what someone typed. "7,5" is 7.5 and "1,500" is 1500. Returns null when it isn't a number.
export function parseNumber(text: string): number | null {
  const plain = text.trim().replace(/,(?=\d{3}$)/, '').replace(',', '.')
  const n = Number(plain)
  return plain === '' || !Number.isFinite(n) ? null : n
}
export const show = (n: number, digits = 1) => n.toLocaleString('en-US', { maximumFractionDigits: digits })
