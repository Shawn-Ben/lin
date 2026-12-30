import type { ReactNode } from 'react'
import type { Kind, Size } from '../lib/arrange.ts'
import type { DateKey } from '../lib/dates.ts'
import type { Data, WidgetId } from '../lib/store.ts'
import { Card } from './cards.tsx'
import { WIDGETS } from './info.ts'

// One part of a page. `body` is empty when there is nothing to show right now, like saved meals before you saved one.
export type Piece = Kind & { name: string; about: string; body: ReactNode | ((size: Size, editing: boolean) => ReactNode) }

type CardProps = { data: Data; today: DateKey; onLog: (id: WidgetId) => void; onOpen?: (id: WidgetId) => void }
// Every card can go on every page. `start` says which ones are there from the start, and how big.
export const cardPiece = (id: WidgetId, props: CardProps, start?: Size): Piece => {
  const { name, about, sizes } = WIDGETS.find((w) => w.id === id)!
  return { id, name, about, sizes, size: start, start: start !== undefined, body: (size, editing) => <Card id={id} size={size} editing={editing} onOpen={props.onLog} {...props} /> }
}
export const otherCards = (list: Piece[], props: CardProps, not: WidgetId[] = []) => WIDGETS.filter((w) => !not.includes(w.id) && !list.some((p) => p.id === w.id)).map((w) => cardPiece(w.id, props))
