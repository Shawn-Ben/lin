import { useEffect, useLayoutEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { ASK_PROBLEM, askAi, problemOf, usePoweredBy, type AskProblem } from '../lib/askAi.ts'
import { goalOn } from '../lib/treats.ts'
import { dayOf, setData, type Data } from '../lib/store.ts'
import { showToast } from '../lib/toast.ts'
import { undoable } from '../lib/undo.ts'
import type { DateKey } from '../lib/dates.ts'
import { ArrowUp, Eye, StopIcon } from './Icons.tsx'
import { Sheet } from './Sheet.tsx'
import { SwitchRow } from './Switch.tsx'
import './AskAi.css'

type Turn = { me: boolean; text: string }
const MOST_TEXT = 1000 // the same as in the ask function
const MOST_TURNS = 12
const IDEAS = ['What can I cook with eggs and leftover rice?', 'How do I start with push-ups?', 'Explain compound interest simply', 'Help me plan a calm Sunday']

// The chat lives only as long as Lin is open. It is never saved or synced.
let kept: Turn[] = []

export function AskAi({ open, onClose, ...props }: { open: boolean; data: Data; today: DateKey; onClose: () => void }) {
  const poweredBy = usePoweredBy()
  return (
    <Sheet open={open} title="Ask LinAI" about={poweredBy} onClose={onClose}>
      <Chat {...props} />
    </Sheet>
  )
}

const numbersOf = (data: Data, today: DateKey) => {
  const day = dayOf(data, today)
  return { kcal: day.kcal, kcalGoal: goalOn(data, today), protein: day.protein, proteinGoal: data.targets.protein, water: day.water, waterGoal: data.targets.water, sets: day.sets.length }
}

function Chat({ data, today }: { data: Data; today: DateKey }) {
  const [turns, setTurns] = useState(kept)
  const [text, setText] = useState('')
  const [asking, setAsking] = useState(false)
  const [wrong, setWrong] = useState<AskProblem | null>(null)
  const stop = useRef<AbortController | null>(null)
  const field = useRef<HTMLTextAreaElement>(null)
  const end = useRef<HTMLDivElement>(null)
  useEffect(() => () => stop.current?.abort(), [])
  const show = (list: Turn[]) => setTurns((kept = list))

  // The newest question stays in view, with its answer growing under it
  useLayoutEffect(() => {
    if (turns.length) end.current?.scrollIntoView({ block: 'end' })
  }, [turns, asking, wrong])
  // The field grows with what you type
  useLayoutEffect(() => {
    const el = field.current!
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight}px`
  }, [text])

  const ask = async (list: Turn[]) => {
    stop.current?.abort()
    const now = (stop.current = new AbortController())
    show(list)
    setAsking(true)
    setWrong(null)
    try {
      const got = (await askAi({ kind: 'chat', turns: list.slice(-MOST_TURNS), ...(data.askNumbers ? { numbers: numbersOf(data, today) } : {}) }, now.signal)) as { text?: unknown } | null
      if (now.signal.aborted) return
      if (typeof got?.text !== 'string' || !got.text.trim()) setWrong('failed')
      else show([...list, { me: false, text: got.text.trim() }])
    } catch (e) {
      if (now.signal.aborted) return
      setWrong(problemOf(e))
    }
    setAsking(false)
  }
  const send = (words: string) => {
    if (!words.trim() || asking) return
    // A question that never got an answer is left out, so two questions never follow each other
    ask([...(turns.at(-1)?.me ? turns.slice(0, -1) : turns), { me: true, text: words.trim() }])
    setText('')
  }
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!asking) return send(text)
    // Stop: the question goes back into the field
    stop.current?.abort()
    setAsking(false)
    setText(turns.at(-1)?.text ?? '')
    show(turns.slice(0, -1))
    field.current?.focus()
  }
  const onKey = (e: KeyboardEvent) => {
    if (e.key !== 'Enter' || e.shiftKey || e.nativeEvent.isComposing) return
    e.preventDefault()
    send(text)
  }
  const startOver = () => {
    stop.current?.abort()
    setAsking(false)
    setWrong(null)
    show([])
    showToast('Started over', () => show([...turns, ...kept]))
    field.current?.focus()
  }

  return (
    <div className="ask-ai">
      <div className="settings">
        <SwitchRow icon={<Eye off={!data.askNumbers} />} name="Share today’s numbers" about="Calories, protein, water and sets. Never your name, photo, weight or health answers." on={data.askNumbers} onChange={(askNumbers) => undoable(askNumbers ? 'LinAI sees today’s numbers' : 'LinAI doesn’t see your numbers', () => setData((d) => ({ ...d, askNumbers })), { steps: 'askNumbers' })} />
      </div>
      {turns.length === 0 && (
        <div className="ask-ideas">
          <p>Ask anything. It doesn’t have to be about food or training.</p>
          {IDEAS.map((idea) => (
            <button key={idea} type="button" onClick={() => send(idea)}>
              {idea}
            </button>
          ))}
        </div>
      )}
      <div className="ask-turns" role="log" aria-live="polite" aria-busy={asking}>
        {turns.map((t, i) => (t.me ? <Mine key={i} text={t.text} /> : <Answer key={i} text={t.text} />))}
        {asking && (
          <p className="ask-wait">
            <i />
            <i />
            <i />
            <span className="sr-only">Thinking…</span>
          </p>
        )}
      </div>
      {wrong && (
        <div className="ask-wrong" role="alert">
          <p>{ASK_PROBLEM[wrong] ?? ASK_PROBLEM.failed}</p>
          {wrong !== 'not_allowed' && wrong !== 'your_limit' && wrong !== 'daily_limit' && (
            <button type="button" className="key dark small" onClick={() => ask(turns)}>
              Try again
            </button>
          )}
        </div>
      )}
      {turns.length > 0 && !asking && (
        <button type="button" className="link ask-over" onClick={startOver}>
          Start over
        </button>
      )}
      <div ref={end} className="ask-end" />
      <form className="ask-field" onSubmit={submit}>
        <div>
          <textarea ref={field} rows={1} value={text} maxLength={MOST_TEXT} placeholder="Ask anything" aria-label="Your question" enterKeyHint="send" onChange={(e) => setText(e.target.value)} onKeyDown={onKey} />
          <button type="submit" className="round" aria-label={asking ? 'Stop' : 'Send'} disabled={!asking && !text.trim()}>
            {asking ? <StopIcon /> : <ArrowUp />}
          </button>
        </div>
        <p>{text.length > MOST_TEXT - 200 ? `${MOST_TEXT - text.length} characters left` : 'Goes to Google’s Gemini, so leave out private things. It can be wrong.'}</p>
      </form>
    </div>
  )
}

const Mine = ({ text }: { text: string }) => (
  <p className="ask-mine">
    <span className="sr-only">You: </span>
    {text}
  </p>
)

// Plain text only. Lines that start with "- " or "1." become a list, everything else a paragraph.
function Answer({ text }: { text: string }) {
  const parts: { list: boolean; lines: string[] }[] = []
  for (const line of text.split('\n').map((l) => l.trim())) {
    if (!line) continue
    const item = /^[-•*]\s+(.*)/.exec(line)?.[1]
    const last = parts.at(-1)
    if (item !== undefined && last?.list) last.lines.push(plain(item))
    else parts.push({ list: item !== undefined, lines: [plain(item ?? line)] })
  }
  return (
    <div className="ask-answer">
      {parts.map((p, i) =>
        p.list ? (
          <ul key={i}>
            {p.lines.map((l, k) => (
              <li key={k}>{l}</li>
            ))}
          </ul>
        ) : (
          <p key={i}>{p.lines[0]}</p>
        ),
      )}
    </div>
  )
}
// It is told not to use bold text or headings. When it still does, only the marks go.
const plain = (line: string) => line.replace(/^#{1,6}\s+/, '').replace(/\*\*(.+?)\*\*/g, '$1')
