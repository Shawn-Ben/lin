import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { Avatar } from '../components/Avatar.tsx'
import { Flame } from '../components/Icons.tsx'
import { Sheet } from '../components/Sheet.tsx'
import { accountsConnected } from '../lib/auth.ts'
import type { DateKey } from '../lib/dates.ts'
import { addFriend, answerFriend, blockPerson, cheer, cheersFor, loadFriends, removeFriend, seeCheers, sortFriends, streakNow, takeBackCheer, undoFriend, useFriends, type Person } from '../lib/friends.ts'
import { settle } from '../lib/motion.ts'
import { cleanName, LONGEST_NAME } from '../lib/names.ts'
import { useProfile } from '../lib/profile.ts'
import { usesWeight } from '../lib/progress.ts'
import type { Data, WidgetId } from '../lib/store.ts'
import { showToast } from '../lib/toast.ts'
import { undoOnline } from '../lib/undo.ts'
import { list as inWords } from '../workout/words.ts'
import { otherCards, type Piece } from '../widgets/piece.tsx'
import { Pieces } from '../widgets/Pieces.tsx'
import { list } from '../widgets/places.ts'
import './pages.css'
import './Friends.css'

const EVERY = 60_000

type Props = { data: Data; today: DateKey; editing: boolean; onEdit: (on: boolean) => void; onLog: (id: WidgetId) => void; onName: () => void }

export function Friends({ data, today, editing, onEdit, onLog, onName }: Props) {
  const { profile, status } = useProfile()
  const { people, problem } = useFriends()
  const [open, setOpen] = useState<string | null>(null)

  // Keeps the page fresh while you are looking at it
  useEffect(() => {
    if (!accountsConnected || status !== 'ready') return
    loadFriends()
    const timer = setInterval(() => document.visibilityState === 'visible' && loadFriends(), EVERY)
    return () => clearInterval(timer)
  }, [status])

  useEffect(() => {
    if (document.visibilityState === 'visible') seeCheers()
  }, [people])

  if (!accountsConnected)
    return (
      <section className="section">
        <p className="empty">Friends need an account. Log out of the sample, then sign up to add people.</p>
      </section>
    )
  if (status === 'needs_name')
    return (
      <section className="section">
        <p className="empty">Choose a name that is only yours first. Friends add you with it.</p>
        <button type="button" className="key block" onClick={onName}>
          Choose your name
        </button>
      </section>
    )

  const friends = sortFriends(people ?? [], today)
  const asking = people?.filter((p) => p.state === 'asked_me') ?? []
  const asked = people?.filter((p) => p.state === 'asked_by_me') ?? []
  const cheers = cheersFor(friends, today)
  const shown = [...friends, ...asking].find((p) => p.id === open) ?? null

  const add = (
    <section className="section" aria-label="Add a friend">
      <AddFriend mine={profile.name} />
    </section>
  )
  const everyone = (
    <section className="section" aria-labelledby="friends-title">
      <h2 id="friends-title">Your friends</h2>
      {people === null && !problem && <p className="empty">Loading your friends…</p>}
      {people && friends.length === 0 && <p className="empty">Nobody here yet. Ask a friend for their exact name in Lin, then add them.</p>}
      <List>
        {friends.map((p) => {
          const { days, lit } = streakNow(p, today)
          return (
            <Row key={p.id}>
              <div className="friend-row">
                <button type="button" className="friend" aria-haspopup="dialog" onClick={() => setOpen(p.id)}>
                  <Avatar name={p.name} photo={p.photo} size={52} lit={lit} />
                  <span>
                    <b>{p.name}</b>
                    <small>{lit ? 'Locked in today' : 'Not yet today'}</small>
                  </span>
                  <strong className={days ? 'lit' : undefined}>
                    <Flame lit={days > 0} size={22} />
                    <span className="sr-only">Streak: </span>
                    {days}
                    <span className="sr-only"> {days === 1 ? 'day' : 'days'}</span>
                  </strong>
                </button>
                <CheerKey person={p} today={today} />
              </div>
            </Row>
          )
        })}
      </List>
    </section>
  )
  const waiting = (
    <section className="section" aria-labelledby="asked-title">
      <h2 id="asked-title">Waiting for an answer</h2>
      <List>
        {asked.map((p) => (
          <Row key={p.id}>
            <Asked person={p} />
          </Row>
        ))}
      </List>
    </section>
  )
  const pieces: Piece[] = [
    { ...list('add'), body: add },
    { ...list('friends'), body: everyone },
    { ...list('asked'), body: asked.length ? waiting : null },
  ]

  return (
    <>
      {/* These need an answer, so they stay at the top whatever you arrange */}
      {problem && !editing && (
        <section className="section">
          <div className="friends-problem" role="alert">
            <p>{people ? 'This list may be out of date. ' : ''}{problem}</p>
            <button type="button" className="key dark small" onClick={loadFriends}>
              Try again
            </button>
          </div>
        </section>
      )}
      {asking.length > 0 && !editing && (
        <section className="section" aria-labelledby="asking-title">
          <h2 id="asking-title">Wants to be friends</h2>
          <List>
            {asking.map((p) => (
              <Row key={p.id}>
                <Asking person={p} onOpen={() => setOpen(p.id)} />
              </Row>
            ))}
          </List>
        </section>
      )}

      {cheers && !editing && (
        <section className="section cheers" aria-label="Cheers">
          <span aria-hidden="true">
            {cheers.from.slice(0, 3).map((p) => (
              <Avatar key={p.id} name={p.name} photo={p.photo} size={40} />
            ))}
          </span>
          <p>
            <b>{inWords(cheers.from.length > 3 ? [...cheers.from.slice(0, 2).map((p) => p.name), `${cheers.from.length - 2} more`] : cheers.from.map((p) => p.name))}</b> cheered you on {cheers.when}
          </p>
        </section>
      )}

      <Pieces page="friends" pieces={[...pieces, ...otherCards(pieces, { data, today, onLog }, usesWeight(data) ? [] : ['weight'])]} data={data} editing={editing} onEdit={onEdit} />

      <Sheet open={shown !== null} title={shown?.name ?? ''} onClose={() => setOpen(null)}>
        {shown && <Friend person={shown} today={today} onDone={() => setOpen(null)} />}
      </Sheet>
    </>
  )
}

const List = ({ children }: { children: ReactNode }) => (
  <ul className="friends">
    <AnimatePresence initial={false}>{children}</AnimatePresence>
  </ul>
)
const Row = ({ children }: { children: ReactNode }) => (
  <motion.li layout="position" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={settle}>
    {children}
  </motion.li>
)

function AddFriend({ mine }: { mine: string }) {
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState('')

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (busy) return
    const input = e.currentTarget.querySelector('input')
    const wanted = cleanName(name)
    if (!wanted) {
      setProblem('Type your friend’s name first.')
      input?.focus()
      return
    }
    setBusy(true)
    setProblem('')
    try {
      const { said, back } = await addFriend(wanted)
      showToast(said, undoOnline(back))
      setName('')
    } catch (error) {
      setProblem((error as Error).message)
      input?.focus()
    } finally {
      setBusy(false)
    }
  }
  return (
    <form className="add-friend" onSubmit={submit} noValidate>
      <label className="field">
        <span>Add a friend by their exact name</span>
        <input
          value={name}
          maxLength={LONGEST_NAME + 6}
          autoComplete="off"
          autoCapitalize="words"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="send"
          aria-invalid={problem ? true : undefined}
          aria-describedby="add-problem"
          onChange={(e) => {
            setName(e.target.value)
            setProblem('')
          }}
        />
      </label>
      <button type="submit" className="key" disabled={busy}>
        {busy ? 'Adding…' : 'Add'}
      </button>
      <p className="problem" role="alert" id="add-problem">
        {problem}
      </p>
      {!problem && mine && (
        <p className="note">
          Your own name is <strong>{mine}</strong>.
        </p>
      )}
    </form>
  )
}

// Runs one change at a time and shows why it failed
function useAct() {
  const [busy, setBusy] = useState(false)
  const act = async (change: () => Promise<void>, done: string, back: () => Promise<void>) => {
    if (busy) return
    setBusy(true)
    try {
      await change()
      showToast(done, undoOnline(back))
    } catch (error) {
      showToast((error as Error).message)
    } finally {
      setBusy(false)
    }
  }
  return { busy, act }
}

// Goes in and stays in for the rest of the day. Tapping again takes it back.
function CheerKey({ person, today, wide = false }: { person: Person; today: DateKey; wide?: boolean }) {
  const { busy, act } = useAct()
  const [sent, setSent] = useState(false) // just now, so the flame jumps only then
  const on = person.cheered_by_me === today
  const send = () => {
    setSent(true)
    return cheer(person, today)
  }
  const back = () => takeBackCheer(person, today)
  return (
    <button
      type="button"
      className={`key dark cheer ${wide ? 'block' : 'small'}${sent && on ? ' sent' : ''}`}
      aria-pressed={on}
      aria-label={wide ? undefined : `Cheer for ${person.name}`}
      aria-disabled={busy || undefined}
      onClick={() => (on ? act(back, 'Cheer taken back', send) : act(send, `You cheered for ${person.name}`, back))}
    >
      <Flame lit={on} size={20} />
      <span>{wide ? (on ? 'You cheered today' : `Cheer for ${person.name}`) : on ? 'Cheered' : 'Cheer'}</span>
    </button>
  )
}

function Asking({ person, onOpen }: { person: Person; onOpen: () => void }) {
  const { busy, act } = useAct()
  return (
    <div className="friend">
      <button type="button" className="friend-who" aria-haspopup="dialog" aria-label={`About ${person.name}`} onClick={onOpen}>
        <Avatar name={person.name} photo={person.photo} size={52} />
        <b>{person.name}</b>
      </button>
      <span className="friend-keys">
        <button type="button" className="key dark small" disabled={busy} aria-label={`Decline ${person.name}`} onClick={() => act(() => answerFriend(person, false), 'Request declined', () => undoFriend(person))}>
          Decline
        </button>
        <button type="button" className="key small" disabled={busy} aria-label={`Accept ${person.name}`} onClick={() => act(() => answerFriend(person, true), `You and ${person.name} are friends now.`, () => undoFriend(person))}>
          Accept
        </button>
      </span>
    </div>
  )
}

function Asked({ person }: { person: Person }) {
  const { busy, act } = useAct()
  return (
    <div className="friend">
      <Avatar name={person.name} photo={null} size={52} />
      <span>
        <b>{person.name}</b>
      </span>
      <button type="button" className="key dark small" disabled={busy} aria-label={`Take back the request to ${person.name}`} onClick={() => act(() => removeFriend(person), 'Request taken back', () => undoFriend(person))}>
        Take back
      </button>
    </div>
  )
}

function Friend({ person, today, onDone }: { person: Person; today: DateKey; onDone: () => void }) {
  const [sure, setSure] = useState<'remove' | 'block' | null>(null)
  const { busy, act } = useAct()
  const { days, lit } = streakNow(person, today)
  const friend = person.state === 'friend'
  return (
    <div className="friend-sheet">
      <Avatar name={person.name} photo={person.photo} size={132} lit={friend && lit} />
      {friend ? (
        <>
          <p className={days ? 'friend-streak lit' : 'friend-streak'}>
            <Flame lit={days > 0} size={28} />
            {days ? `${days}-day streak` : 'No streak right now'}
          </p>
          <p className="note">{lit ? `${person.name} reached a goal today.` : `${person.name} hasn’t reached a goal yet today.`}</p>
          <CheerKey person={person} today={today} wide />
        </>
      ) : (
        <p className="note">{person.name} wants to be friends. Friends see each other’s name, photo and streak.</p>
      )}
      {sure ? (
        <div className="friend-sure" role="group" aria-label={sure === 'remove' ? 'Remove friend' : 'Block'}>
          <p>
            {sure === 'remove'
              ? `Remove ${person.name}? To be friends again, one of you has to ask and the other has to accept.`
              : `Block ${person.name}? ${friend ? 'You stop being friends, and they' : 'They'} can’t find you or ask you again. Lin doesn’t tell them. You can unblock them in Settings.`}
          </p>
          <button type="button" className="key dark" onClick={() => setSure(null)}>
            {sure === 'remove' ? 'Keep' : 'Cancel'}
          </button>
          <button
            type="button"
            className="key"
            disabled={busy}
            onClick={() => act(() => (sure === 'remove' ? removeFriend(person) : blockPerson(person)), `${person.name} ${sure === 'remove' ? 'removed' : 'blocked'}`, () => undoFriend(person)).then(onDone)}
          >
            {sure === 'remove' ? 'Remove' : 'Block'}
          </button>
        </div>
      ) : (
        <div className="friend-links">
          {friend && (
            <button type="button" className="link danger" onClick={() => setSure('remove')}>
              Remove friend
            </button>
          )}
          <button type="button" className="link danger" onClick={() => setSure('block')}>
            Block
          </button>
        </div>
      )}
    </div>
  )
}
