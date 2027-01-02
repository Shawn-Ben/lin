import { motion } from 'motion/react'
import { Avatar } from '../components/Avatar.tsx'
import { Find } from '../components/Find.tsx'
import { Arrange, Check, ChevronLeft } from '../components/Icons.tsx'
import type { DateKey } from '../lib/dates.ts'
import { goTo, leaveDay, type Page } from '../lib/page.ts'
import { useProfile } from '../lib/profile.ts'
import type { Go } from '../lib/search.ts'
import type { Data } from '../lib/store.ts'
import './Top.css'

const TITLE: Record<Exclude<Page, 'home' | 'day'>, string> = { workout: 'Workout', diet: 'Diet', 'food-bank': 'Food Bank', friends: 'Friends' }

function greeting() {
  const hour = new Date().getHours()
  return hour < 5 ? 'Up late' : hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'
}

type Props = { data: Data; today: DateKey; page: Page; about?: string; editing: boolean; onEdit: ((on: boolean) => void) | null; onGo: ((go: Go) => void) | null; onProfile: () => void }

// The first row of every page. Your photo keeps the same place in the corner while the page under it changes.
export function Top({ data, today, page, about, editing, onEdit, onGo, onProfile }: Props) {
  const { profile } = useProfile()
  const title = (
    <motion.div key={page} className="top-title" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22, ease: 'easeOut' }}>
      {page === 'home' ? (
        <>
          <p>{greeting()}</p>
          <h1 className="small">{profile.name || 'there'}</h1>
        </>
      ) : page === 'day' ? (
        <>
          <p>Fix or add to</p>
          <h1 className="small">{about}</h1>
        </>
      ) : (
        <h1>{TITLE[page]}</h1>
      )}
    </motion.div>
  )
  return (
    <header className="top">
      {(page === 'food-bank' || page === 'day') && (
        <button type="button" className="round" aria-label={page === 'day' ? 'Back to today' : 'Back to Diet'} onClick={() => (page === 'day' ? leaveDay() : goTo('diet'))}>
          <ChevronLeft />
        </button>
      )}
      {onGo ? (
        <Find data={data} today={today} here={page === 'food-bank' || page === 'day' ? undefined : page} onGo={onGo} onOpen={() => editing && onEdit?.(false)}>
          {title}
        </Find>
      ) : (
        title
      )}
      {onEdit && (
        <button type="button" className="round" aria-label={editing ? 'Finish arranging widgets' : 'Arrange widgets'} aria-pressed={editing} onClick={() => onEdit(!editing)}>
          {editing ? <Check /> : <Arrange />}
        </button>
      )}
      <button type="button" className="top-me" aria-label="Your profile and settings" aria-haspopup="dialog" onClick={onProfile}>
        <Avatar name={profile.name} photo={profile.photo} size={46} />
      </button>
    </header>
  )
}
