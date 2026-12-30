import { MUSCLES } from '../engine/exercises.ts'
import { calm, project } from '../lib/motion.ts'
import { BodyView, NOTHING_CHOSEN, type Choice, type Model } from './view.ts'

// Each number moves like a spring without bounce, so it can change direction halfway without a jump
type Spring = { at: number; to: number; speed: number }
const spring = (at: number, to = at): Spring => ({ at, to, speed: 0 })
function move(s: Spring, dt: number, pull: number): boolean {
  s.speed += (pull * pull * (s.to - s.at) - 2 * pull * s.speed) * dt
  s.at += s.speed * dt
  if (Math.abs(s.to - s.at) < 0.0005 && Math.abs(s.speed) < 0.0005) [s.at, s.speed] = [s.to, 0]
  return s.at !== s.to || s.speed !== 0
}

const HALF = Math.PI // half a turn
export type Goal = { shape: number; tall: number; heat: number[]; grow: number[]; chosen: Choice; back: boolean; light: boolean; color: string }

// Moves the 3D body smoothly to wherever it should be, and only draws while something is moving
export class Mover {
  private view: BodyView | null = null
  private angle: Spring
  private shape: Spring
  private tall: Spring
  private heat = MUSCLES.map(() => spring(0))
  private grow = MUSCLES.map(() => spring(0))
  private now = NOTHING_CHOSEN
  private old = NOTHING_CHOSEN
  private turn = spring(1) // from the old choice to the new one
  private light = false
  private color = 'default'
  private frame = 0
  private last = 0
  private drawn = NaN
  private drag: { x: number; angle: number; moved: boolean; trail: { t: number; x: number }[] } | null = null

  constructor(goal: Goal) {
    const side = goal.back ? HALF : 0
    this.angle = spring(side - 0.7, side) // turns to face you when it first appears
    this.shape = spring(goal.shape)
    this.tall = spring(goal.tall)
  }

  open(canvas: HTMLCanvasElement, model: Model) {
    this.view = new BodyView(canvas, model)
    this.drawn = NaN
    this.run()
  }
  close() {
    cancelAnimationFrame(this.frame)
    this.frame = 0
    this.view?.close()
    this.view = null
  }

  aim(goal: Goal) {
    this.shape.to = goal.shape
    this.tall.to = goal.tall
    this.light = goal.light
    this.color = goal.color
    this.heat.forEach((s, i) => (s.to = goal.heat[i]))
    this.grow.forEach((s, i) => (s.to = goal.grow[i]))
    if (goal.chosen.some((n, i) => n !== this.now[i])) {
      if (this.turn.at > 0.5) this.old = this.now // halfway there, so that's what it fades from
      this.now = goal.chosen
      this.turn = spring(0, 1)
    }
    // The shortest way round to the front or the back
    const side = goal.back ? HALF : 0
    this.angle.to = side + Math.round((this.angle.to - side) / (2 * HALF)) * 2 * HALF
    this.run()
  }

  run = () => {
    if (this.frame || !this.view) return
    this.last = 0
    this.frame = requestAnimationFrame(this.step)
  }
  private step = (now: number) => {
    const dt = Math.min(0.032, (now - this.last) / 1000) // the first frame, and one after a pause, count as 32 ms
    this.last = now
    let busy = false
    for (const s of [this.angle, this.shape, this.tall, this.turn, ...this.heat, ...this.grow]) {
      if (s === this.angle && this.drag) continue
      if (calm()) [s.at, s.speed] = [s.to, 0]
      else if (move(s, dt, s === this.angle ? 9 : s === this.turn ? 16 : 6)) busy = true
    }
    if (this.drawn !== this.shape.at) this.view?.setShape((this.drawn = this.shape.at))
    this.view?.draw({ angle: this.angle.at, tall: this.tall.at, heat: this.heat.map((s) => s.at), grow: this.grow.map((s) => s.at), now: this.now, old: this.old, turn: this.turn.at, light: this.light, color: this.color })
    this.frame = busy ? requestAnimationFrame(this.step) : 0
  }

  // ---- fingers ----
  grab(x: number, t: number) {
    this.angle.speed = 0
    this.drag = { x, angle: this.angle.at, moved: false, trail: [{ t, x }] }
  }
  pull(x: number, t: number, width: number) {
    const d = this.drag
    if (!d || (!d.moved && Math.abs(x - d.x) < 8)) return
    if (!d.moved) [d.moved, d.x] = [true, x]
    d.trail = [...d.trail.slice(-4), { t, x }]
    this.angle.at = this.angle.to = d.angle + ((x - d.x) / width) * HALF // one full width is half a turn
    this.run()
  }
  // Keeps spinning the way it was thrown, then rests on the front or the back. Says which one, or null when it was only a tap.
  letGo(x: number, t: number, width: number): { back: boolean } | null {
    const d = this.drag
    this.drag = null
    if (!d?.moved) {
      this.run()
      return null
    }
    const speed = ((x - d.trail[0].x) / Math.max(1, t - d.trail[0].t)) * 1000
    const rest = Math.round((this.angle.at + (project(speed) / width) * HALF) / HALF)
    this.angle.to = rest * HALF
    this.angle.speed = Math.max(-12, Math.min(12, (speed / width) * HALF))
    this.run()
    return { back: Math.abs(rest) % 2 === 1 }
  }
  pick(x: number, y: number): Choice | null {
    const hit = this.view?.pick(x, y) ?? null
    this.run()
    return hit
  }
}
