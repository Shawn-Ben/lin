import { AnimatePresence, motion } from 'motion/react'
import type { ReactNode, RefObject } from 'react'
import { settle } from '../lib/motion.ts'
import { goTo, type Page } from '../lib/page.ts'
import { DietIcon, FriendsIcon, HomeIcon, Plus, WorkoutIcon } from './Icons.tsx'
import './Dock.css'

type Props = { page: Page; hidden: boolean; plus: RefObject<HTMLButtonElement | null>; requests: number; cheers: number; onAdd: () => void; about: string | null }

// The bottom bar from Bukas in Lin's colors: Home, Workout, +, Diet, Friends
export function Dock({ page, hidden, plus, requests, cheers, onAdd, about }: Props) {
  const here = page === 'food-bank' ? 'diet' : page === 'day' ? 'home' : page
  const log = about ? `Log for ${about}` : 'Log'
  const friendNews = [requests && `${requests} ${requests === 1 ? 'request' : 'requests'} waiting`, cheers && `${cheers} new ${cheers === 1 ? 'cheer' : 'cheers'}`].filter(Boolean) as string[]
  const link = (id: Exclude<Page, 'day'>, name: string, icon: ReactNode, news: string[] = [], waiting = 0) => (
    <button type="button" aria-label={[name, ...news].join(', ')} title={name} aria-current={here === id ? 'page' : undefined} onClick={() => goTo(id)}>
      {icon}
      {waiting > 0 && <i className="badge">{waiting > 9 ? '9+' : waiting}</i>}
    </button>
  )
  return (
    <AnimatePresence initial={false}>
      {!hidden && (
        <motion.div className="dock" initial={{ y: 150 }} animate={{ y: 0 }} exit={{ y: 150 }} transition={settle}>
          <nav className="tray" aria-label="Pages">
            {link('home', 'Home', <HomeIcon />)}
            {link('workout', 'Workout', <WorkoutIcon />)}
            <button ref={plus} type="button" className="add" aria-label={log} title={log} aria-haspopup="dialog" onClick={onAdd}>
              <Plus />
            </button>
            {link('diet', 'Diet', <DietIcon />)}
            {link('friends', 'Friends', <FriendsIcon />, friendNews, requests + cheers)}
          </nav>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
