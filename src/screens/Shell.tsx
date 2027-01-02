import { motion } from 'motion/react'
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { AskAi } from '../components/AskAi.tsx'
import { Dock } from '../components/Dock.tsx'
import { FeelSheet, type FeelTask } from '../components/Feel.tsx'
import { LogMenu } from '../components/LogMenu.tsx'
import { Party } from '../components/Party.tsx'
import { RecapSheet } from '../components/Recap.tsx'
import { ProfileSheet, type ProfileTask } from '../components/ProfileSheet.tsx'
import { FoodSheet, type FoodTask } from '../food/FoodSheet.tsx'
import { accountsConnected, type User } from '../lib/auth.ts'
import { applyFix, fixFor } from '../lib/correct.ts'
import { addDays, type DateKey } from '../lib/dates.ts'
import { loadFriends, newCheers, shareStreak, useFriends } from '../lib/friends.ts'
import { goTo, useOpenDay, usePage, watchRecap } from '../lib/page.ts'
import { latestRecap } from '../lib/recap.ts'
import { isAdult, usesWeight } from '../lib/progress.ts'
import { loadProfile, useProfile } from '../lib/profile.ts'
import { pastDay } from '../lib/repeat.ts'
import type { Go } from '../lib/search.ts'
import { dayOf, isClosed, streakOf, useStore, type WidgetId } from '../lib/store.ts'
import { useSync } from '../lib/sync.ts'
import { LogSheet } from '../widgets/LogSheet.tsx'
import { showPiece } from '../widgets/showPiece.ts'
import { CardioSheet, type CardioTask } from '../workout/Cardio.tsx'
import { ExerciseSheet, type WorkoutTask } from '../workout/ExerciseSheet.tsx'
import { ProgressSheet } from '../workout/Progress.tsx'
import type { RankUp } from '../workout/rankUp.ts'
import { RankSheet } from '../workout/RankSheet.tsx'
import { RankUpCard } from '../workout/RankUpCard.tsx'
import { RestBar } from '../workout/RestBar.tsx'
import { WeighInSheet, type WeighTask } from '../workout/WeighIn.tsx'
import { Backdrop } from '../looks/Backdrop.tsx'
import { Day } from './Day.tsx'
import { Diet } from './Diet.tsx'
import { FoodBank } from './FoodBank.tsx'
import { Friends } from './Friends.tsx'
import { Home } from './Home.tsx'
import { Questions } from './Questions.tsx'
import { Top } from './Top.tsx'
import { Workout } from './Workout.tsx'
import './Shell.css'

// Everything that stays put while you move between pages: the bottom bar, the + menu and the sheets
export function Shell({ user, onLeave }: { user: User; onLeave: () => void }) {
  const { data, today } = useStore()
  const past = useOpenDay(today) // an earlier day that is open on the "day" page. Everything you add there goes to that day.
  const at = usePage()
  const page = at === 'day' && !past ? 'home' : at
  const day = past ?? today
  const name = past && pastDay(past, today)
  const about = name ? name.replace(/^y/, 'Y') : undefined
  const [arranging, setArranging] = useState(false)
  const [menu, setMenu] = useState(false)
  const [asking, setAsking] = useState(false)
  const [widget, setWidget] = useState<WidgetId | null>(null)
  const [food, setFood] = useState<FoodTask | null>(null)
  const [workout, setWorkout] = useState<WorkoutTask | null>(null)
  const [cardio, setCardio] = useState<CardioTask | null>(null)
  const [progress, setProgress] = useState<string | null>(null) // the exercise whose chart is open
  const [ranks, setRanks] = useState(false)
  const [rankUp, setRankUp] = useState<RankUp | null>(null)
  const [weigh, setWeigh] = useState<WeighTask | null>(null)
  const [feel, setFeel] = useState<FeelTask | null>(null)
  const [recap, setRecap] = useState<DateKey | null>(null) // the Monday of the week you look back on
  const [picked, setPicked] = useState<ProfileTask | null>(null)
  const [later, setLater] = useState(false)
  const [again, setAgain] = useState(false) // answering the first-time questions once more
  const plus = useRef<HTMLButtonElement>(null)
  // Going back with something half filled in must not save it to another day
  const [before, setBefore] = useState(past)
  if (before !== past) {
    setBefore(past)
    setMenu(false)
    setWidget(null)
    setFood(null)
    setWorkout(null)
    setCardio(null)
  }
  // Going to another page ends arranging
  const [was, setWas] = useState(page)
  if (was !== page) {
    setWas(page)
    setArranging(false)
  }

  const lastWeek = useMemo(() => latestRecap(data, today), [data, today])
  // From the notification on Sunday evening
  useEffect(() => watchRecap(() => setRecap(lastWeek)), [lastWeek])

  const log = useCallback((id: WidgetId) => {
    if (id === 'muscles') setWorkout({ exercise: null })
    else if (id === 'nutrition') setFood({ kind: 'new' })
    else setWidget(id)
  }, [])
  const open = useCallback((id: WidgetId) => (id === 'muscles' ? goTo('workout') : id === 'nutrition' ? goTo('diet') : setWidget(id)), [])
  const go = (to: Go) => {
    if (to.to === 'food') setFood({ kind: 'bank', food: to.food })
    else if (to.to === 'dish') setFood({ kind: 'dish', dish: to.dish })
    else if (to.to === 'recipe') setFood({ kind: 'recipe', recipe: to.recipe })
    else if (to.to === 'exercise') setWorkout(dayOf(data, today).sets.some((s) => s.exercise === to.id) ? { exercise: to.id } : { exercise: null, pick: to.id })
    else if (to.to === 'place') showPiece(to.id)
    else if (to.to === 'page') goTo(to.page)
    else if (to.to === 'recap') setRecap(lastWeek)
    else setProfile(to.view)
  }
  const closeMenu = useCallback(() => setMenu(false), [])

  const { status } = useProfile()
  const movable = page === 'home' || page === 'workout' || page === 'diet' || (page === 'friends' && accountsConnected && status !== 'needs_name')
  const editing = arranging && movable
  // The name from sign-up was already taken: ask for another one, until they close it
  const profile = picked ?? (status === 'needs_name' && !later ? 'name' : null)
  const setProfile = (task: ProfileTask | null) => {
    setPicked(task)
    if (!task) setLater(true)
  }
  const { people, seen } = useFriends()
  const requests = people?.filter((p) => p.state === 'asked_me').length ?? 0
  // Checks for friends and requests when the app opens or comes back to the front
  useEffect(() => {
    if (!accountsConnected || status === 'needs_name') return
    const check = () => {
      if (document.visibilityState !== 'visible') return
      if (status === 'loading') loadProfile()
      else loadFriends()
    }
    if (status === 'ready') check()
    document.addEventListener('visibilitychange', check)
    addEventListener('online', check)
    return () => {
      document.removeEventListener('visibilitychange', check)
      removeEventListener('online', check)
    }
  }, [status])

  const sync = useSync()
  const streak = streakOf(data, today)
  const lastDay = isClosed(data, today) ? today : addDays(today, -1)
  useEffect(() => {
    if (accountsConnected && status === 'ready' && !data.sample) shareStreak(streak, lastDay)
  }, [status, streak, lastDay, data.sample])

  // The calorie goal corrects itself once there are enough weigh-ins. Waits for the other devices' logs first.
  const fresh = !accountsConnected || sync.status === 'ok'
  useEffect(() => {
    const fix = fresh && !data.sample ? fixFor(data, today) : null
    if (fix) applyFix(fix)
  }, [fresh, data, today])

  useLayoutEffect(() => {
    scrollTo(0, 0) // keep the braces: newer browsers return a promise here, which React would take for a cleanup function
  }, [page, past])

  // On a new device: look for your answers and logs first, so nobody is asked the same questions twice
  if (accountsConnected && data.answers === null && !data.sample && sync.status === 'first')
    return (
      <p className="fetching" role="status">
        Getting your logs…
      </p>
    )
  if (again || (data.answers === null && !data.sample)) return <Questions data={data} today={today} onDone={() => setAgain(false)} />

  return (
    <main className="shell">
      <Backdrop />
      <Top page={page} about={about} data={data} today={today} editing={editing} onEdit={movable ? setArranging : null} onGo={page === 'food-bank' || page === 'day' ? null : go} onProfile={() => setProfile('menu')} />
      <motion.div key={page} className="page" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22, ease: 'easeOut' }}>
        {page === 'home' && <Home data={data} today={today} editing={editing} onEdit={setArranging} onOpen={open} onLog={log} onWeigh={() => setWeigh('log')} onFeel={setFeel} onRecap={setRecap} />}
        {page === 'workout' && <Workout data={data} today={today} editing={editing} onEdit={setArranging} onLog={log} onExercise={setWorkout} onRanks={() => setRanks(true)} onWeigh={setWeigh} onProgress={setProgress} onCardio={setCardio} onRecap={lastWeek ? () => setRecap(lastWeek) : null} />}
        {page === 'diet' && <Diet data={data} today={today} editing={editing} onEdit={setArranging} onLog={log} onFood={setFood} />}
        {page === 'food-bank' && <FoodBank onFood={setFood} />}
        {page === 'day' && past && <Day data={data} day={past} today={today} onLog={log} onFood={setFood} onExercise={setWorkout} onCardio={setCardio} />}
        {page === 'friends' && <Friends data={data} today={today} editing={editing} onEdit={setArranging} onLog={log} onName={() => setProfile('name')} />}
      </motion.div>

      <RestBar floating />
      <Dock page={page} hidden={editing} plus={plus} requests={requests} cheers={newCheers(people ?? [], seen, today)} about={name} onAdd={() => setMenu(true)} />
      <LogMenu
        open={menu}
        anchor={plus}
        about={name}
        onClose={closeMenu}
        onPick={(id) => {
          setMenu(false)
          if (id === 'muscles' && !past) goTo('workout')
          log(id)
        }}
        onFood={() => {
          setMenu(false)
          setFood({ kind: 'new' })
        }}
        onPhoto={(mode, file) => {
          setMenu(false)
          setFood({ kind: 'photo', mode, file })
        }}
        onBarcode={() => {
          setMenu(false)
          setFood({ kind: 'barcode' })
        }}
        onOnline={() => {
          setMenu(false)
          setFood({ kind: 'online' })
        }}
        onCardio={() => {
          setMenu(false)
          setCardio({ id: null })
        }}
        onWeigh={
          usesWeight(data)
            ? () => {
                setMenu(false)
                if (past) setWidget('weight')
                else setWeigh('log')
              }
            : null
        }
        onFeel={
          past
            ? null
            : () => {
                setMenu(false)
                setFeel({ feeling: null })
              }
        }
        onAsk={
          isAdult(data) && !past
            ? () => {
                setMenu(false)
                setAsking(true)
              }
            : null
        }
      />
      <AskAi open={asking} data={data} today={today} onClose={() => setAsking(false)} />
      <LogSheet
        id={widget}
        data={data}
        day={day}
        about={about}
        onClose={() => setWidget(null)}
        onMore={() => {
          setWidget(null)
          setFood({ kind: 'new' })
        }}
        onWeighed={() => {
          setWidget(null)
          setWeigh('aim')
        }}
        onUnweighed={() => setWeigh(null)}
      />
      <FoodSheet task={food} onTask={setFood} data={data} day={day} about={about} />
      <ExerciseSheet task={workout} data={data} day={day} about={about} onClose={() => setWorkout(null)} onNext={setWorkout} onRankUp={setRankUp} />
      <CardioSheet task={cardio} data={data} day={day} about={about} onClose={() => setCardio(null)} />
      <ProgressSheet exercise={progress} data={data} today={today} onClose={() => setProgress(null)} />
      <RankSheet open={ranks} data={data} today={today} onClose={() => setRanks(false)} />
      <WeighInSheet
        task={weigh}
        onTask={setWeigh}
        onAnswers={() => {
          setWeigh(null)
          setAgain(true)
        }}
        data={data}
        today={today}
      />
      <RecapSheet week={recap} data={data} today={today} onClose={() => setRecap(null)} />
      <FeelSheet task={feel} onTask={setFeel} data={data} today={today} />
      <RankUpCard up={rankUp} data={data} today={today} onClose={() => setRankUp(null)} />
      <ProfileSheet
        task={profile}
        onTask={setProfile}
        onAnswers={() => {
          setPicked(null)
          setAgain(true)
        }}
        user={user}
        data={data}
        onLeave={onLeave}
      />
      <Party data={data} today={today} paused={menu || widget !== null || food !== null || workout !== null || cardio !== null || progress !== null || profile !== null || ranks || rankUp !== null || weigh !== null || feel !== null || recap !== null || editing} />
    </main>
  )
}
