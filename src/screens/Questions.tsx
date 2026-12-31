import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Count } from '../components/Count.tsx'
import { Dots } from '../components/Dots.tsx'
import { ChevronLeft, Plus } from '../components/Icons.tsx'
import { NumberField } from '../components/NumberField.tsx'
import { Segmented } from '../components/Segmented.tsx'
import { Ticks } from '../components/Ticks.tsx'
import { MUSCLES } from '../engine/exercises.ts'
import { AIM_RULES, builds, loses } from '../engine/aims.ts'
import { bmi, kgAt, LOWEST_BMI, type Activity, type Plan } from '../engine/plan.ts'
import { AIMS, aimFits, canDream, canPlan, checkFoods, deadline, dreamProblem, FOODS, LONGEST_FOOD_TEXT, noPlan, planFor, rangeOf, stillNeeds, type Aim, type Answers, type Given, type Range } from '../lib/answers.ts'
import { accountsConnected } from '../lib/auth.ts'
import { WEEKDAYS, type DateKey } from '../lib/dates.ts'
import { settle } from '../lib/motion.ts'
import { numbersOf, takePlan, tooLight, type Change } from '../lib/newPlan.ts'
import { show } from '../lib/number.ts'
import { latestWeight, logToday, setData, type Data } from '../lib/store.ts'
import { undoable } from '../lib/undo.ts'
import { story } from '../workout/planWords.ts'
import { list } from '../workout/words.ts'
import './Questions.css'

const STEPS = ['body', 'bmi', 'days', 'diet', 'dream', 'build', 'aim', 'plan'] as const
type Step = (typeof STEPS)[number]
const NUMBER: Record<Step, number> = { body: 1, bmi: 1, days: 2, diet: 3, dream: 4, build: 5, aim: 6, plan: 6 } // which of the 6 questions

const EMPTY: Given = { sex: null, age: null, cm: null, kg: null, activity: null, care: false, bigDays: [], foods: [], dreamKg: null, muscles: [], aim: null }

const ACTIVITY: { id: Activity; name: string }[] = [
  { id: 'sedentary', name: 'Mostly sitting' },
  { id: 'light', name: 'Some walking and standing' },
  { id: 'active', name: 'On my feet for hours' },
  { id: 'very_active', name: 'Physical work most of the day' },
]

const BMI_SAYS: Record<Range, { name: string; tip: string }> = {
  under: { name: 'Below the usual range', tip: 'Eating a little more, with protein at every meal, can help you reach a steadier weight. If you lost weight without trying, please see a doctor.' },
  usual: { name: 'In the usual range', tip: 'There’s no need to lose weight for your height. Training, protein and sleep will do more for you than a lower number.' },
  over: { name: 'Above the usual range', tip: 'Small, steady changes work best: a little less food, more protein, and lifting so you keep your muscle. If you already lift a lot, this can simply be muscle.' },
  high: { name: 'Well above the usual range', tip: 'Losing even 5% of your weight can help your blood pressure and blood sugar. A doctor can help you choose a plan that’s safe for you.' },
}

const okCm = (cm: number | null) => cm !== null && cm >= 120 && cm <= 230
const okKg = (kg: number | null) => kg !== null && kg >= 30 && kg <= 300
const tooYoung = (d: Given) => (d.age !== null && d.age < 13 ? 'Lin is for people aged 13 and older.' : null)
const started = (d: Given) => d.care || [d.cm, d.kg, d.age, d.sex, d.activity].some((x) => x !== null)

// Losing and gaining have to go with the dream weight. Without one, only losing below a healthy weight is off.
const fits = (aim: Aim, d: Given) => !canDream(d) || (d.dreamKg === null ? !(loses(aim) && tooLight(d, d.kg)) : aimFits(aim, d.kg, d.dreamKg))

// What still has to be filled in before going on without skipping
function missing(step: Step, d: Given): string | null {
  if (step === 'body') {
    if (!okCm(d.cm)) return 'Enter your height, from 120 to 230 cm.'
    if (!okKg(d.kg)) return 'Enter your weight, from 30 to 300 kg.'
    if (!d.age || tooYoung(d)) return tooYoung(d) ?? 'Enter your age.'
    if (!d.sex) return 'Choose male or female.'
    if (!d.activity) return 'Choose what a normal day looks like.'
  }
  if (step === 'dream' && canDream(d)) return dreamProblem(d.kg, d.cm, d.dreamKg)
  if (step === 'aim' && !d.aim) return 'Choose one.'
  return null
}

// Whether this screen asks something. The others only tell you something, so there is nothing to skip.
const asks = (step: Step, d: Given) => step !== 'bmi' && step !== 'plan' && (step !== 'dream' || canDream(d))
const partly = (step: Step, d: Given) => step === 'body' && started(d) && missing(step, d) !== null

// A skipped question goes back to the answer that was saved before, or to none.
// Halfway through the first one, what is already filled in stays.
function skipped(step: Step, d: Given, saved: Given): Given {
  if (step === 'body') {
    const from = partly(step, d) ? d : saved
    return {
      ...d,
      cm: okCm(from.cm) ? from.cm : saved.cm,
      kg: okKg(from.kg) ? from.kg : saved.kg,
      sex: from.sex,
      activity: from.activity,
      // These two keep people safe, so skipping never takes them back
      care: d.care || saved.care,
      age: d.age !== null && d.age < 18 ? d.age : (from.age ?? saved.age),
    }
  }
  if (step === 'days') return { ...d, bigDays: saved.bigDays }
  if (step === 'diet') return { ...d, foods: saved.foods }
  if (step === 'dream') return { ...d, dreamKg: canDream(d) && dreamProblem(d.kg, d.cm, saved.dreamKg) === null ? saved.dreamKg : null }
  if (step === 'build') return { ...d, muscles: saved.muscles }
  return { ...d, aim: saved.aim && fits(saved.aim, d) ? saved.aim : null }
}

export function Questions({ data, today, onDone }: { data: Data; today: DateKey; onDone: () => void }) {
  const before = typeof data.answers === 'object' ? data.answers : null
  const [startKg] = useState(() => latestWeight(data) ?? before?.kg ?? null)
  const [saved] = useState<Given>(() => ({ ...EMPTY, ...before, kg: startKg }))
  const [draft, setDraft] = useState(saved)
  const [at, setAt] = useState(0)
  const [way, setWay] = useState(1) // 1 = forward, -1 = back
  const [problem, setProblem] = useState('')
  const heading = useRef<HTMLHeadingElement>(null)
  const step = STEPS[at]
  const { year } = deadline(today)

  const set = (part: Partial<Given>) => {
    setDraft((d) => ({ ...d, ...part }))
    setProblem('')
  }
  const go = (by: 1 | -1, d = draft) => {
    const bmiHidden = !d.care && (d.cm === null || d.kg === null || d.age === null)
    setWay(by)
    setProblem('')
    setAt(STEPS[at + by] === 'bmi' && bmiHidden ? at + 2 * by : at + by)
  }
  const forward = (d: Given) => {
    if (step === 'dream' && d.aim && !fits(d.aim, d)) d = { ...d, aim: null } // the goal picked earlier no longer matches
    setDraft(d)
    go(1, d)
  }
  useEffect(() => {
    scrollTo(0, 0)
    heading.current?.focus({ preventScroll: true })
  }, [at])

  // Only worked out on the last screen
  // What Lin learned from your weigh-ins still counts, unless your days became more or less active
  const old = typeof data.answers === 'object' ? data.answers : null
  const scale = old && old.activity === draft.activity ? (data.tuned?.scale ?? 1) : 1
  const plan = useMemo(() => (step === 'plan' ? planFor(draft, today, scale) : null), [step, draft, today, scale])

  // Steps and workouts follow the goal too, unless they were set by hand
  const numbers = plan && canPlan(draft) ? numbersOf(data, draft, plan) : null

  const next = (e: FormEvent) => {
    e.preventDefault()
    const wrong = missing(step, draft)
    if (wrong) return setProblem(wrong)
    if (step !== 'plan') return forward(draft)
    finish(plan !== null)
  }
  const skip = () => {
    const wrong = step === 'body' ? tooYoung(draft) : null
    if (wrong) return setProblem(wrong)
    forward(skipped(step, draft, saved))
  }
  // `use` = take the calories and protein that Lin worked out
  const finish = (use: boolean) => {
    const { kg } = draft
    const tuned = use && plan && scale !== 1 ? { day: today, from: plan.kcal, to: plan.kcal, scale, seen: true } : null
    const answers: Answers = { ...draft, dreamKg: canDream(draft) ? draft.dreamKg : null, day: today, planned: use }
    undoable(use && plan ? `Daily goals set: ${show(plan.kcal, 0)} kcal and ${plan.protein} g of protein` : 'Your answers are saved', () => {
      setData((d) => ({ ...d, tuned, answers }))
      if (kg !== null && kg !== startKg) logToday(() => ({ weight: kg }))
      if (numbers) takePlan({ answers, changes: numbers.map((c) => (c.id === 'kcal' || c.id === 'protein' ? { ...c, own: !use } : c)) })
    })
    onDone()
  }
  const leave = () => {
    if (!data.answers) undoable('You can answer them later in your profile', () => setData((d) => ({ ...d, answers: 'later' })))
    onDone()
  }

  return (
    <main className="ask">
      <header className="ask-top">
        {at > 0 ? (
          <button type="button" className="round" aria-label="Back" onClick={() => go(-1)}>
            <ChevronLeft />
          </button>
        ) : (
          <span />
        )}
        <div className="ask-progress">
          <span className="sr-only">Question {NUMBER[step]} of 6</span>
          <Ticks each count={6} value={NUMBER[step] / 6} />
        </div>
        <button type="button" className="link" onClick={leave}>
          {data.answers ? 'Cancel' : 'Skip all'}
        </button>
      </header>

      <form onSubmit={next} noValidate>
        <AnimatePresence mode="wait" initial={false} custom={way}>
          <motion.section
            key={step}
            className="ask-step"
            custom={way}
            variants={{ from: (w: number) => ({ x: 36 * w, opacity: 0 }), on: { x: 0, opacity: 1 }, to: (w: number) => ({ x: -36 * w, opacity: 0 }) }}
            initial="from"
            animate="on"
            exit="to"
            transition={{ ...settle, duration: 0.28, opacity: { duration: 0.14 } }}
          >
            {step === 'body' && <BodyStep draft={draft} set={set} heading={heading} />}
            {step === 'bmi' && <BmiStep draft={draft} heading={heading} />}
            {step === 'days' && <DaysStep draft={draft} set={set} heading={heading} />}
            {step === 'diet' && <DietStep draft={draft} set={set} heading={heading} />}
            {step === 'dream' && <DreamStep draft={draft} set={set} heading={heading} />}
            {step === 'build' && <BuildStep draft={draft} set={set} heading={heading} />}
            {step === 'aim' && <AimStep draft={draft} set={set} heading={heading} year={year} />}
            {step === 'plan' && <PlanStep draft={draft} plan={plan} numbers={numbers} heading={heading} today={today} targets={data.targets} />}
          </motion.section>
        </AnimatePresence>
        <div className="ask-bottom">
          <p className="problem" role="alert">
            {problem}
          </p>
          <button type="submit" className="key block">
            {step === 'plan' ? (plan ? 'Use these goals' : 'Start using Lin') : 'Next'}
          </button>
          {asks(step, draft) && (
            <button type="button" className="link" onClick={skip}>
              {partly(step, draft) ? 'Skip the rest' : 'Skip this question'}
            </button>
          )}
          {step === 'plan' && plan && (
            <button type="button" className="link" onClick={() => finish(false)}>
              Keep {show(data.targets.kcal, 0)} kcal and {data.targets.protein} g instead
            </button>
          )}
        </div>
      </form>
    </main>
  )
}

type StepProps = { draft: Given; heading: React.RefObject<HTMLHeadingElement | null> }
type EditProps = StepProps & { set: (part: Partial<Given>) => void }

function Title({ children, heading, note }: { children: ReactNode; heading: StepProps['heading']; note?: ReactNode }) {
  return (
    <div>
      <h1 ref={heading} tabIndex={-1}>
        {children}
      </h1>
      {note && <p className="ask-note">{note}</p>}
    </div>
  )
}

const INCH = 2.54
function BodyStep({ draft, set, heading }: EditProps) {
  const [feet, setFeet] = useState(false)
  const inches = draft.cm === null ? null : Math.round(draft.cm / INCH)
  const ft = inches === null ? null : Math.floor(inches / 12)
  const setInches = (f: number | null, i: number | null) => set({ cm: f === null ? null : Math.round((f * 12 + (i ?? 0)) * INCH * 10) / 10 })
  return (
    <>
      <Title heading={heading} note="This sets your daily calories and protein. Friends can’t see it.">
        First, your weight and height
      </Title>
      <Segmented
        label="Height in"
        value={feet ? 'ft' : 'cm'}
        onChange={(u) => setFeet(u === 'ft')}
        options={[
          { id: 'cm', label: 'Height in cm' },
          { id: 'ft', label: 'In feet' },
        ]}
      />
      <div className={feet ? 'ask-three' : 'ask-two'}>
        {feet ? (
          <>
            <NumberField label="Feet" whole value={ft} max={7} onChange={(n) => setInches(n, inches === null ? 0 : inches % 12)} />
            <NumberField label="Inches" whole value={inches === null ? null : inches % 12} max={11} onChange={(n) => setInches(ft, n)} />
          </>
        ) : (
          <NumberField label="Height (cm)" value={draft.cm} max={230} onChange={(cm) => set({ cm })} />
        )}
        <NumberField label="Weight (kg)" value={draft.kg} max={300} onChange={(kg) => set({ kg })} />
      </div>
      <div className="ask-two">
        <NumberField label="Age" whole value={draft.age} max={120} onChange={(age) => set({ age })} />
        <label className="field">
          <span>Sex</span>
          <select value={draft.sex ?? ''} onChange={(e) => set({ sex: e.target.value as Given['sex'] })}>
            <option value="" disabled>
              Choose
            </option>
            <option value="female">Female</option>
            <option value="male">Male</option>
          </select>
        </label>
      </div>
      <label className="field">
        <span>A normal day, not counting workouts</span>
        <select value={draft.activity ?? ''} onChange={(e) => set({ activity: e.target.value as Activity })}>
          <option value="" disabled>
            Choose
          </option>
          {ACTIVITY.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </select>
      </label>
      <label className="ask-tick">
        <input type="checkbox" checked={draft.care} onChange={(e) => set({ care: e.target.checked })} />
        <span>
          One of these is true for me
          <small>Pregnant or breastfeeding, a past or current eating disorder, kidney disease, or diabetes medicine</small>
        </span>
      </label>
    </>
  )
}

function BmiStep({ draft, heading }: StepProps) {
  const kg = draft.kg!
  const cm = draft.cm!
  if (draft.care)
    return (
      <Title heading={heading} note="A doctor or dietitian is the right person to set your calories and weight goal, so Lin leaves those out for you. Everything else works the same: food, workouts, water, sleep and streaks.">
        Thanks for telling us
      </Title>
    )
  const n = bmi(kg, cm)
  const teen = draft.age! < 18
  const { name, tip } = BMI_SAYS[rangeOf(kg, cm)]
  return (
    <>
      <Title heading={heading}>Your BMI</Title>
      <div className="ask-card">
        <p className="sr-only">Your BMI is {show(n)}</p>
        <Dots text={n.toFixed(1)} />
        {!teen && (
          <>
            <h2>{name}</h2>
            <div>
              <Ticks count={36} value={(n - 15) / 25} />
              <div className="bmi-marks" aria-hidden="true">
                <span style={{ left: '14%' }}>18.5</span>
                <span style={{ left: '40%' }}>25</span>
                <span style={{ left: '60%' }}>30</span>
              </div>
            </div>
          </>
        )}
      </div>
      {teen ? <p>The adult ranges don’t fit you yet, because your body is still growing. A school nurse or doctor can compare this with people your age.</p> : <p>{tip}</p>}
      <p className="ask-note">
        BMI only compares weight with height. It can’t tell muscle from fat, so it doesn’t fully show how healthy you are.
        {!teen && ' For many Asian people, health risks start to rise earlier, from about 23.'}
      </p>
    </>
  )
}

function DaysStep({ draft, set, heading }: EditProps) {
  const flip = (d: number) => set({ bigDays: draft.bigDays.includes(d) ? draft.bigDays.filter((x) => x !== d) : [...draft.bigDays, d].sort() })
  return (
    <>
      <Title heading={heading} note="Choose as many as you like.">
        Which days do you eat the most?
      </Title>
      <div className="ask-list">
        {WEEKDAYS.map((name, d) => (
          <button key={name} type="button" className="key dark" aria-pressed={draft.bigDays.includes(d)} onClick={() => flip(d)}>
            {name}
          </button>
        ))}
        <button type="button" className="key dark wide" aria-pressed={!draft.bigDays.length} onClick={() => set({ bigDays: [] })}>
          About the same every day
        </button>
      </div>
    </>
  )
}

function DietStep({ draft, set, heading }: EditProps) {
  const [typed, setTyped] = useState('')
  const [busy, setBusy] = useState(false)
  const [said, setSaid] = useState('')
  const adult = (draft.age ?? 0) >= 18 // not when the age was skipped: Google's AI is for adults only
  const sends = accountsConnected && adult
  const has = (f: string) => draft.foods.some((x) => x.toLowerCase() === f.toLowerCase())
  const add = async () => {
    if (busy || !typed.trim()) return
    setBusy(true)
    setSaid('')
    const { foods, problem } = await checkFoods(typed, adult)
    setBusy(false)
    setSaid(problem ?? '')
    if (!foods.length) return
    setTyped('')
    set({ foods: [...draft.foods, ...foods.filter((f, i) => !has(f) && foods.indexOf(f) === i)].slice(0, 30) })
  }
  const flip = (f: string) => set({ foods: has(f) ? draft.foods.filter((x) => x.toLowerCase() !== f.toLowerCase()) : [...draft.foods, f] })
  return (
    <>
      <Title heading={heading} note="Choose everything you eat often.">
        What do you usually eat?
      </Title>
      <div className="ask-chips">
        {[...FOODS, ...draft.foods.filter((f) => !FOODS.some((x) => x.toLowerCase() === f.toLowerCase()))].map((f) => (
          <button key={f} type="button" className="key dark small" aria-pressed={has(f)} onClick={() => flip(f)}>
            {f}
          </button>
        ))}
      </div>
      <div className="ask-add">
        <label className="field">
          <span>Something else</span>
          <input
            value={typed}
            maxLength={LONGEST_FOOD_TEXT}
            placeholder="Tofu, sinigang"
            autoComplete="off"
            enterKeyHint="done"
            onChange={(e) => {
              setTyped(e.target.value)
              setSaid('')
            }}
            onKeyDown={(e) => {
              if (e.key !== 'Enter' || e.nativeEvent.isComposing) return
              e.preventDefault() // adds the food instead of going to the next question
              add()
            }}
          />
        </label>
        <button type="button" className="key dark" disabled={busy || !typed.trim()} onClick={add}>
          {busy ? 'Checking…' : <><Plus /> Add</>}
        </button>
      </div>
      <p className="ask-note" role="status">
        {said || (sends ? 'What you type here is sent to Google’s AI to check that it’s food.' : '')}
      </p>
    </>
  )
}

function DreamStep({ draft, set, heading }: EditProps) {
  if (!canDream(draft) && !noPlan(draft))
    return (
      <Title heading={heading} note="Lin needs your weight, height and age first, to know which weights are healthy for you. Go back to add them, or do it later in your profile.">
        Your dream weight can wait
      </Title>
    )
  if (!canDream(draft))
    return (
      <Title
        heading={heading}
        note={draft.care ? 'Lin leaves weight goals to you and your doctor. You can still log your weight and see the line move.' : 'You’re still growing, so Lin doesn’t set a weight goal before you’re 18. Getting stronger, eating enough and sleeping well are great goals already.'}
      >
        No dream weight for now
      </Title>
    )
  const { kg, cm, dreamKg } = draft
  const by = dreamKg === null ? 0 : dreamKg - kg
  return (
    <>
      <Title heading={heading} note={`The usual range for your height is ${show(Math.ceil(kgAt(LOWEST_BMI, cm)), 0)} to ${show(Math.floor(kgAt(24.9, cm)), 0)} kg.`}>
        What’s your dream weight?
      </Title>
      <NumberField label="Dream weight (kg)" value={dreamKg} max={300} placeholder={show(kg)} onChange={(n) => set({ dreamKg: n })} />
      {dreamKg !== null && !dreamProblem(kg, cm, dreamKg) && <p>{Math.abs(by) < 0.5 ? 'That’s about where you are now.' : `That’s ${show(Math.abs(by))} kg ${by < 0 ? 'less' : 'more'} than you weigh now, with a BMI of ${show(bmi(dreamKg, cm))}.`}</p>}
    </>
  )
}

function BuildStep({ draft, set, heading }: EditProps) {
  const all = draft.muscles.length === MUSCLES.length
  return (
    <>
      <Title heading={heading} note="Choose the muscles you care about most.">
        What do you want to build?
      </Title>
      <div className="ask-list">
        <button type="button" className="key dark wide" aria-pressed={all} onClick={() => set({ muscles: all ? [] : [...MUSCLES] })}>
          All of them
        </button>
        {MUSCLES.map((m) => {
          const on = draft.muscles.includes(m)
          return (
            <button key={m} type="button" className="key dark" aria-pressed={on} onClick={() => set({ muscles: on ? draft.muscles.filter((x) => x !== m) : [...draft.muscles, m] })}>
              {m[0].toUpperCase() + m.slice(1)}
            </button>
          )
        })}
      </div>
    </>
  )
}

function AimStep({ draft, set, heading, year }: EditProps & { year: number }) {
  const by = canDream(draft) && draft.dreamKg !== null ? draft.dreamKg - draft.kg : null
  const note = by === null ? (fits('lose', draft) ? undefined : 'Losing more would be underweight for your height, so losing is off.') : Math.abs(by) < 0.5 ? 'Your dream weight is about your weight now, so losing and gaining are off. Go back to change it.' : `Your dream weight is ${by < 0 ? 'lower' : 'higher'} than now, so ${by < 0 ? 'gaining' : 'losing'} is off. Go back to change it.`
  return (
    <>
      <Title heading={heading} note={note}>
        What do you want by the end of {year}?
      </Title>
      <div className="ask-list one">
        {AIMS.map((a) => (
          <button key={a.id} type="button" className="key dark" aria-pressed={draft.aim === a.id} disabled={!fits(a.id, draft)} onClick={() => set({ aim: a.id })}>
            {a.name}
          </button>
        ))}
      </div>
    </>
  )
}

function PlanStep({ draft, plan, numbers, heading, today, targets }: StepProps & { plan: Plan | null; numbers: Change[] | null; today: DateKey; targets: Data['targets'] }) {
  const needs = stillNeeds(draft)
  if (!canPlan(draft) || !plan || !numbers)
    return needs.length ? (
      <Title
        heading={heading}
        note={`Your daily goals stay at ${show(targets.kcal, 0)} kcal and ${show(targets.protein, 0)} g of protein for now. To work out your own, Lin still needs your ${list(needs)}. Add ${needs.length > 1 ? 'them' : 'it'} any time: tap your photo at the top right, then “Your goal and answers”.`}
      >
        You’re all set
      </Title>
    ) : (
      <Title heading={heading} note="Your answers are saved. You can change them any time: tap your photo at the top right, then “Your goal and answers”.">
        You’re all set
      </Title>
    )
  const get = (id: Change['id']) => numbers.flatMap((c) => (c.id === id ? [c.own ? c.from : c.to] : []))[0]
  return (
    <>
      <Title heading={heading}>Your daily goals</Title>
      <div className="ask-card">
        <p className="sr-only">{show(plan.kcal, 0)} calories a day</p>
        <Dots text={String(plan.kcal)} />
        <h2>kcal a day</h2>
        <p className="ask-protein">
          <strong>
            <Count value={plan.protein} />
          </strong>{' '}
          g of protein
        </p>
      </div>
      <p>{story(draft, plan, today)}</p>
      {needs.length > 0 && <p>You skipped your {list(needs)}. Lin asks again after your next weigh-in, or you can answer any time in your profile.</p>}
      <p>
        It also means {show(get('steps'), 0)} steps a day{draft.aim ? `, ${get('trainDays')} workouts a week and ${AIM_RULES[draft.aim].cardio} minutes of cardio a week` : ` and ${get('trainDays')} workouts a week`}.
      </p>
      {draft.aim && builds(draft.aim) && <p>Muscle only grows when you train, so the workouts matter as much as the food.</p>}
      {plan.flags.includes('PROJECTED_VERY_LEAN') && <p>At your dream weight, your body fat would be very low. You may feel and train better a few kilos above it.</p>}
      <p className="ask-note">You burn about {show(plan.maintenance, 0)} kcal a day. These formulas are for healthy adults and can be off by 5% or more. This is general fitness information, not medical advice.</p>
    </>
  )
}
