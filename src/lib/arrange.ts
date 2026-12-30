// How the pieces of a page are arranged: cards that come in sizes, and lists that are always as wide as the page
export type Size = 'small' | 'wide' | 'large'
export type Arranged = { order: string[]; hidden: string[]; sizes: Record<string, Size> }
export type Kind = { id: string; sizes?: Size[]; start?: boolean; size?: Size } // start: on the page until you remove it. size: the first one, when it isn't sizes[0]
export type Shown = { id: string; size: Size | null } // null = a list

export const sizeOf = (kind: Kind, arranged?: Arranged): Size | null => {
  const yours = arranged?.sizes?.[kind.id]
  return kind.sizes ? (yours && kind.sizes.includes(yours) ? yours : (kind.size ?? kind.sizes[0])) : null
}

// What is on a page, in order. Something new in the app shows up in the place it would have on a fresh page.
export function shownOn(kinds: Kind[], arranged?: Arranged): Shown[] {
  const known = new Map(kinds.map((k) => [k.id, k]))
  const hidden = new Set(arranged?.hidden)
  const ids = [...new Set(arranged?.order)].filter((id) => known.has(id) && !hidden.has(id))
  let before = -1 // where the last piece that is on from the start sits
  for (const k of kinds) {
    if (!k.start || hidden.has(k.id)) continue
    const at = ids.indexOf(k.id)
    if (at < 0) ids.splice(++before, 0, k.id)
    else before = at
  }
  return ids.map((id) => ({ id, size: sizeOf(known.get(id)!, arranged) }))
}

export function move<T>(list: T[], from: number, to: number): T[] {
  const next = [...list]
  next.splice(to, 0, ...next.splice(from, 1))
  return next
}

export const hide = (now: Arranged, id: string): Arranged => ({ ...now, order: now.order.filter((x) => x !== id), hidden: [...now.hidden.filter((x) => x !== id), id] })
export const add = (now: Arranged, id: string): Arranged => ({ ...now, order: [...now.order.filter((x) => x !== id), id], hidden: now.hidden.filter((x) => x !== id) })
