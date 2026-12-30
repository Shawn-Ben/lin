import { useEffect, useRef, useState, type FormEvent } from 'react'
import { lookUp, readCode, toReading, type Found } from '../lib/barcode.ts'
import { isAdult } from '../lib/progress.ts'
import { ReadError, type PhotoProblem, type Reading } from '../lib/readFood.ts'
import { useStore } from '../lib/store.ts'
import type { FoodTask } from './FoodSheet.tsx'
import './barcode.css'

type Step = { at: 'scan' } | { at: 'looking'; code: string } | { at: 'missing'; code: string; found: Found } | { at: 'problem'; code: string; problem: PhotoProblem }
// `dish`: it goes into a dish instead of the day
type Props = { dish?: boolean; onTask: (task: FoodTask | null) => void; onFound: (reading: Reading, about: string) => void }

export function Barcode({ dish, onTask, onFound }: Props) {
  const [step, setStep] = useState<Step>({ at: 'scan' })
  const adult = isAdult(useStore().data)
  const instead = adult ? 'Take a photo of the nutrition label instead.' : 'Type in the numbers from the package instead.'
  const code = step.at === 'looking' ? step.code : null
  const done = useRef(onFound)
  useEffect(() => {
    done.current = onFound
  })

  // Closing the sheet stops the search
  useEffect(() => {
    if (!code) return
    const stop = new AbortController()
    lookUp(code, stop.signal).then(
      (found) => {
        if (stop.signal.aborted) return
        if (found?.numbers) done.current(toReading(found.food), found.food.serving ? 'one serving' : 'missing')
        else setStep({ at: 'missing', code, found })
      },
      (e) => stop.signal.aborted || setStep({ at: 'problem', code, problem: e instanceof ReadError ? e.problem : 'failed' }),
    )
    return () => stop.abort()
  }, [code])

  if (step.at === 'scan') return <Scan onCode={(code) => setStep({ at: 'looking', code })} />
  if (step.at === 'looking')
    return (
      <div className="scan-wait" role="status">
        <h3>Looking up {step.code}</h3>
        <p className="note">This usually takes a second or two.</p>
      </div>
    )
  const name = step.at === 'missing' ? step.found?.food.name : ''
  const [title, about] =
    step.at === 'missing'
      ? step.found
        ? [`${name || 'This product'} has no numbers yet`, `Open Food Facts knows it, but nobody added its nutrition label. ${instead}`]
        : ['Not in Open Food Facts yet', `Volunteers add products there, so many local ones are missing. ${instead}`]
      : step.problem === 'offline'
        ? ['No connection', 'Looking up a barcode needs the internet. Check your connection and try again.']
        : step.problem === 'log_in'
          ? ['Log in to scan', 'Your login has ended. Log out, log in again, then scan it once more.']
          : step.problem === 'not_connected'
            ? ['Barcodes aren’t connected yet', instead]
            : ['The lookup is busy', 'Wait a minute, then try again.']
  return (
    <>
      <div role="alert">
        <h3>{title}</h3>
        <p className="note">{about}</p>
      </div>
      <div className="food-actions">
        {step.at === 'problem' && (step.problem === 'offline' || step.problem === 'busy' || step.problem === 'failed') && (
          <button type="button" className="key block" onClick={() => setStep({ at: 'looking', code: step.code })}>
            Try again
          </button>
        )}
        {adult && <LabelPhoto dish={dish} onTask={onTask} />}
        <button type="button" className="key dark block" onClick={() => onTask(dish ? { kind: 'dish-form' } : { kind: 'new' })}>
          Search or type it in
        </button>
        <button type="button" className="link" onClick={() => setStep({ at: 'scan' })}>
          Scan another one
        </button>
      </div>
    </>
  )
}

function LabelPhoto({ dish, onTask }: Pick<Props, 'dish' | 'onTask'>) {
  return (
    <label className="key block file-key">
      <input type="file" accept="image/*" className="sr-only" onChange={(e) => e.target.files?.[0] && onTask({ kind: 'photo', mode: 'label', file: e.target.files[0], dish })} />
      Take a photo of the label
    </label>
  )
}

// Browsers hide this on pages that aren't https
const hasCamera = 'mediaDevices' in navigator

type Camera = 'starting' | 'on' | 'refused' | 'none'

function Scan({ onCode }: { onCode: (code: string) => void }) {
  const video = useRef<HTMLVideoElement>(null)
  const [camera, setCamera] = useState<Camera>(hasCamera ? 'starting' : 'none')
  const [typed, setTyped] = useState('')
  const [problem, setProblem] = useState('')
  const found = useRef(onCode)
  useEffect(() => {
    found.current = onCode
  })

  useEffect(() => {
    if (!hasCamera) return
    let off = false
    let stream: MediaStream | null = null
    const close = () => {
      off = true
      stream?.getTracks().forEach((t) => t.stop())
    }
    const run = async () => {
      const [{ findCode }, got] = await Promise.all([import('../lib/scan.ts'), navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } } })])
      stream = got
      const view = video.current
      if (off || !view) return close()
      view.srcObject = got
      await view.play()
      setCamera('on')
      const canvas = document.createElement('canvas')
      const pen = canvas.getContext('2d', { willReadFrequently: true })!
      let last: string | null = null
      while (!off) {
        const [w, h] = [view.videoWidth, view.videoHeight]
        if (w && h && document.visibilityState === 'visible') {
          // Only the part inside the frame on screen, at a size that is quick to read
          const side = Math.min(w, h)
          const [cutW, cutH] = [Math.min(w, side * 1.4), side * 0.8]
          const by = Math.min(1, 1000 / cutW)
          canvas.width = Math.round(cutW * by)
          canvas.height = Math.round(cutH * by)
          pen.drawImage(view, (w - cutW) / 2, (h - cutH) / 2, cutW, cutH, 0, 0, canvas.width, canvas.height)
          const code = await findCode(pen.getImageData(0, 0, canvas.width, canvas.height)).catch(() => null)
          if (off) return
          // The same answer twice, so one blurry picture can't bring up the wrong food
          if (code && code === last) {
            navigator.vibrate?.(60)
            close()
            return found.current(code)
          }
          if (code) last = code
        }
        await new Promise((r) => setTimeout(r, 120))
      }
    }
    run().catch((e: Error) => {
      if (off) return
      close()
      setCamera(e.name === 'NotAllowedError' || e.name === 'SecurityError' ? 'refused' : 'none')
    })
    return close
  }, [])

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const code = readCode(typed)
    if (code) return onCode(code)
    setProblem(typed.replace(/\D/g, '').length < 8 ? 'Type all the numbers under the bars. There are 8, 12 or 13.' : 'That number doesn’t add up. Check it against the package.')
  }
  const fromPhoto = async (file: File) => {
    setProblem('')
    try {
      const { findCode } = await import('../lib/scan.ts')
      const code = await findCode(file)
      if (code) return onCode(code)
      setProblem('No barcode found in that photo. Try closer and in brighter light, or type the number.')
    } catch {
      setProblem('That photo can’t be read here. Type the number instead.')
    }
  }

  const live = camera === 'starting' || camera === 'on'
  return (
    <>
      {live ? (
        <div className={`scan-view${camera === 'on' ? ' on' : ''}`}>
          <video ref={video} playsInline muted aria-label="Camera" />
          <i aria-hidden="true" />
          <p role="status">{camera === 'on' ? 'Hold the bars inside the frame' : 'Starting the camera…'}</p>
        </div>
      ) : (
        <>
          <p className="note" role="status">
            {camera === 'refused' ? 'Lin isn’t allowed to use the camera. Allow it in your phone’s settings, take a photo of the bars, or type the number.' : 'The camera can’t open here. Take a photo of the bars, or type the number.'}
          </p>
          <label className="key dark block file-key">
            <input
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={(e) => {
                const file = e.target.files?.[0]
                e.target.value = ''
                if (file) void fromPhoto(file)
              }}
            />
            Take a photo of the bars
          </label>
        </>
      )}
      <form className="scan-type" onSubmit={submit} noValidate>
        <label className="field">
          <span>Or type the number under the bars</span>
          <input
            inputMode="numeric"
            autoComplete="off"
            maxLength={20}
            placeholder="4 800016 644931"
            value={typed}
            aria-invalid={problem !== '' || undefined}
            onChange={(e) => {
              setTyped(e.target.value)
              setProblem('')
            }}
          />
        </label>
        <button type="submit" className="key dark">
          Look up
        </button>
        <p className="problem" role="alert">
          {problem}
        </p>
      </form>
      <p className="note">Only the number is looked up, in Open Food Facts. The camera picture stays on your phone.</p>
    </>
  )
}
