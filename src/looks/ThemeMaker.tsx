import { useState, type CSSProperties, type FormEvent, type ReactNode } from 'react'
import { Brush, Check, ChevronLeft, ChevronRight, Pencil, Plus, Trash } from '../components/Icons.tsx'
import { Segmented } from '../components/Segmented.tsx'
import { SwitchRow } from '../components/Switch.tsx'
import '../components/Cropper.css'
import { newId } from '../lib/id.ts'
import { calm } from '../lib/motion.ts'
import { openPhoto } from '../lib/photo.ts'
import { getState, setData, type Data } from '../lib/store.ts'
import { setTheme, useLight, useTheme, type Theme } from '../lib/theme.ts'
import { showToast } from '../lib/toast.ts'
import { takeBack, undoable } from '../lib/undo.ts'
import { Drawn, MyPicture, PictureView } from './Backdrop.tsx'
import { colorsOf, pickLook, setPlay, useLook, usePlay } from './look.ts'
import { BACKGROUNDS, baseOf, binaryColor, DEFAULT, faceOf, FONTS, GOTHIC_MAIN, LONGEST_PRESET, MOST_PRESETS, nameOf, ownColor, pairOf, sameLook, STYLES, THEMES, type Look, type Preset } from './looks.ts'
import { removePicture, savePicture, START, usePicture, type Fit } from './picture.ts'
import './ThemeMaker.css'

// Dark, light or automatic: a switch of its own. Themes, styles and presets never change it.
export function LightOrDark() {
  const theme = useTheme()
  return (
    <div className="look">
      <Segmented<Theme>
        label="Colors"
        value={theme}
        onChange={(next) => {
          setTheme(next)
          showToast(next === 'auto' ? 'Follows this device' : `${next === 'dark' ? 'Dark' : 'Light'} mode is on`, () => setTheme(theme))
        }}
        options={[
          { id: 'dark', label: 'Dark' },
          { id: 'light', label: 'Light' },
          { id: 'auto', label: 'Automatic' },
        ]}
      />
      {theme === 'auto' && <p className="note">Follows the dark or light setting of this device.</p>}
    </div>
  )
}

const TABS = [
  { id: 'style', label: 'Style' },
  { id: 'font', label: 'Font' },
  { id: 'color', label: 'Color' },
  { id: 'bg', label: 'Backdrop' },
] as const
type Tab = (typeof TABS)[number]['id']
const ABOUT: Record<Tab, string> = {
  style: 'Corners, edges, shadows and how buttons feel.',
  font: 'Changes the letters and keeps the rest of the style.',
  color: 'A main color and an accent. Text stays just as easy to read in every one.',
  bg: 'What plays behind your pages. Most of them follow your color theme.',
}
let lastTab: Tab = 'style' // stays where you were after picking a color or a picture

type MakerProps = { data: Data; onPreset: (preset: Preset | null) => void; onPhoto: (photo: HTMLCanvasElement | null) => void; onColor: (what: 'theme' | 'gothic' | 'binary') => void }

export function ThemeMaker({ data, ...props }: MakerProps) {
  const look = useLook()
  const [tab, setTab] = useState(lastTab)
  const pick = (id: Tab) => setTab((lastTab = id))
  return (
    <div className="maker">
      <Preview look={look} />
      <LightOrDark />
      <Presets data={data} look={look} onPreset={props.onPreset} />
      <section>
        <Segmented<Tab> label="Part of the look" value={tab} onChange={pick} options={[...TABS]} />
        <p className="note maker-about">{ABOUT[tab]}</p>
        {tab === 'style' && (
          <Tiles>
            {STYLES.map((s) => (
              <Tile key={s.id} name={s.name} on={look.style === s.id} onPick={(el) => pickLook(`Style: ${s.name}`, { style: s.id }, el)}>
                <Sample look={{ ...look, style: s.id, font: 'lin' }} />
              </Tile>
            ))}
          </Tiles>
        )}
        {tab === 'font' && (
          <Tiles>
            {FONTS.map((f) => (
              <Tile key={f.id} name={f.name} on={look.font === f.id} onPick={(el) => pickLook(`Font: ${f.name}`, { font: f.id }, el)}>
                <span className="letters" aria-hidden="true" data-try={f.id || faceOf(look)}>
                  <b>Lin</b>
                  <span>250 g</span>
                </span>
              </Tile>
            ))}
          </Tiles>
        )}
        {tab === 'color' && <Colors look={look} data={data} onColor={props.onColor} />}
        {tab === 'bg' && <Backgrounds look={look} {...props} />}
      </section>
    </div>
  )
}

function Preview({ look }: { look: Look }) {
  return (
    <div className="maker-view" aria-hidden="true">
      {look.bg === 'photo' ? <MyPicture /> : look.bg !== 'none' && <Drawn bg={look.bg} color={look.color} />}
      <div className="card" style={{ '--heat': 0.55 } as CSSProperties}>
        <span>Calories</span>
        <b>
          1,240 <small>of 2,300</small>
        </b>
      </div>
      <span className="key">Log food</span>
      <span className="round">
        <Plus />
      </span>
    </div>
  )
}

const vars = (colors: Record<string, string>) => Object.fromEntries(Object.entries(colors).map(([name, hex]) => [`--${name}`, hex])) as CSSProperties
// A tiny card and button in a certain look
function Sample({ look }: { look: Look }) {
  const dark = !useLight()
  return (
    <span className="sample" aria-hidden="true" data-sample={look.style} style={vars(colorsOf(look.color, dark))}>
      <span className="sample-card" />
      <span className="sample-key" data-try={faceOf(look)}>
        <b>Aa</b>
      </span>
    </span>
  )
}

const Tiles = ({ children }: { children: ReactNode }) => <div className="tiles">{children}</div>
function Tile({ name, on, onPick, children }: { name: string; on: boolean; onPick: (el: Element) => void; children: ReactNode }) {
  return (
    <button type="button" className="tile" aria-pressed={on} onClick={(e) => onPick(e.currentTarget)}>
      {children}
      <span className="tile-name">{name}</span>
      {on && (
        <i>
          <Check />
        </i>
      )}
    </button>
  )
}

function Presets({ data, look, onPreset }: { data: Data; look: Look; onPreset: (preset: Preset | null) => void }) {
  const list = data.looks
  const on = list.find((p) => sameLook(p, look))
  const at = on ? list.indexOf(on) : -1
  // Every preset gets its new place, so all devices agree on the order
  const put = (looks: Preset[], said: string, steps?: string) => undoable(said, () => setData((d) => ({ ...d, looks: looks.map((p, i) => (p.at === i ? p : { ...p, at: i })) })), { steps })
  const move = (by: number) => {
    const next = [...list]
    next.splice(at + by, 0, ...next.splice(at, 1))
    put(next, `Moved “${on!.name}”`, `look ${on!.id}`)
  }
  const remove = () => put(list.filter((p) => p !== on), `“${on!.name}” deleted`)
  return (
    <section>
      <div className="section-top">
        <h3>Presets</h3>
        {list.length < MOST_PRESETS && (
          <button type="button" className="key dark small" onClick={() => onPreset(null)}>
            <Plus />
            Save as preset
          </button>
        )}
      </div>
      <div className="presets">
        <Tile name="Default" on={sameLook(look, DEFAULT)} onPick={(el) => pickLook('Default look', DEFAULT, el)}>
          <Sample look={DEFAULT} />
        </Tile>
        {list.map((p) => (
          <Tile key={p.id} name={p.name} on={p === on} onPick={(el) => pickLook(`“${p.name}” is on`, p, el)}>
            <Sample look={p} />
          </Tile>
        ))}
      </div>
      {on && (
        <div className="preset-tools" role="group" aria-label={`Change “${on.name}”`}>
          <button type="button" className="round" aria-label="Move left" disabled={at === 0} onClick={() => move(-1)}>
            <ChevronLeft />
          </button>
          <button type="button" className="round" aria-label="Move right" disabled={at === list.length - 1} onClick={() => move(1)}>
            <ChevronRight />
          </button>
          <button type="button" className="key dark small" onClick={() => onPreset(on)}>
            <Pencil />
            Edit
          </button>
          <button type="button" className="key dark small" onClick={remove}>
            <Trash />
            Delete
          </button>
        </div>
      )}
    </section>
  )
}

const groups = <T extends { group: string }>(list: T[]) => [...new Set(list.map((x) => x.group))].map((name) => ({ name, items: list.filter((x) => x.group === name) }))

function Swatch({ color }: { color: string }) {
  const colors = colorsOf(color, !useLight())
  return (
    <span className="swatch" style={vars({ bg: colors.bg, card: colors.surface, glow: colors.glow, low: colors.e3, line: colors.line })}>
      <span />
    </span>
  )
}

function Colors({ look, data, onColor }: { look: Look; data: Data; onColor: MakerProps['onColor'] }) {
  // Your own colors: what is on now, and what your presets use
  const own = [...new Set([look.color, ...data.looks.map((p) => p.color)])].filter((id) => id.startsWith('c-'))
  const pick = (id: string, el: Element, scene?: string) => pickLook(`Color: ${nameOf('color', id)}`, { color: id, ...(scene && look.bg === 'none' ? { bg: scene } : {}) }, el)
  return (
    <>
      <h4>My colors</h4>
      <Tiles>
        {own.map((id) => (
          <Tile key={id} name={nameOf('color', id)} on={look.color === id} onPick={(el) => pick(id, el)}>
            <Swatch color={id} />
          </Tile>
        ))}
        <Tile name="Pick two colors" on={false} onPick={() => onColor('theme')}>
          <span className="swatch new">
            <Plus />
          </span>
        </Tile>
        <Tile name="My gothic" on={false} onPick={() => onColor('gothic')}>
          <span className="swatch new gothic">
            <Plus />
          </span>
        </Tile>
      </Tiles>
      {groups(THEMES).map((g) => (
        <div key={g.name}>
          <h4>{g.name}</h4>
          <Tiles>
            {g.items.map((t) => (
              <Tile key={t.id} name={t.name} on={look.color === t.id} onPick={(el) => pick(t.id, el, t.scene)}>
                <Swatch color={t.id} />
              </Tile>
            ))}
          </Tiles>
        </div>
      ))}
    </>
  )
}

function Backgrounds({ look, onPhoto, onColor }: { look: Look } & Pick<MakerProps, 'onPhoto' | 'onColor'>) {
  const picture = usePicture()
  const play = usePlay()
  const [problem, setProblem] = useState('')
  const base = baseOf(look.bg)
  const choose = (file: File) => {
    setProblem('')
    openPhoto(file, 1800).then(onPhoto, (e: Error) => setProblem(e.message))
  }
  const remove = () => {
    const gone = removePicture()
    pickLook('Picture removed', { bg: 'none' }, null, async () => (await gone)())
  }
  return (
    <>
      {calm() && (
        <div className="settings">
          <SwitchRow icon={<Brush />} name="Play backgrounds" about="This device asks for less motion, so they stay still." on={play} onChange={(on) => {
            setPlay(on)
            showToast(on ? 'Backgrounds move' : 'Backgrounds stay still', () => setPlay(!on))
          }} />
        </div>
      )}
      <p className="problem" role="alert">
        {problem}
      </p>
      {base === 'photo' && picture && (
        <div className="preset-tools">
          <button type="button" className="key dark small" onClick={() => onPhoto(null)}>
            <Pencil />
            Adjust picture
          </button>
          <button type="button" className="key dark small" onClick={remove}>
            <Trash />
            Remove
          </button>
        </div>
      )}
      {base === 'binary' && (
        <div className="preset-tools">
          <button type="button" className="key dark small" onClick={() => onColor('binary')}>
            <Pencil />
            {binaryColor(look.bg) ? 'Change its color' : 'Give it its own color'}
          </button>
          {binaryColor(look.bg) && (
            <button type="button" className="key dark small" onClick={(e) => pickLook('Follows your theme', { bg: 'binary' }, e.currentTarget)}>
              Follow my theme
            </button>
          )}
        </div>
      )}
      {groups(BACKGROUNDS).map((g) => (
        <div key={g.name}>
          <h4>{g.name}</h4>
          <Tiles>
            {g.items.map((b) =>
              b.id === 'photo' && !picture ? (
                <label key={b.id} className="tile">
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={(e) => {
                      const file = e.target.files?.[0]
                      e.target.value = ''
                      if (file) choose(file)
                    }}
                  />
                  <span className="scene new">
                    <Plus />
                  </span>
                  <span className="tile-name">{b.name}</span>
                </label>
              ) : (
                <Tile key={b.id} name={b.name} on={base === b.id} onPick={(el) => pickLook(b.id === 'none' ? 'No backdrop' : `Backdrop: ${b.name}`, { bg: b.id }, el)}>
                  <span className="scene">{b.id === 'photo' ? <MyPicture /> : b.id !== 'none' && <Drawn small bg={base === b.id ? look.bg : b.id} color={look.color} />}</span>
                </Tile>
              ),
            )}
          </Tiles>
        </div>
      ))}
    </>
  )
}

const HEX = /^#[0-9a-f]{6}$/i
function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (hex: string) => void }) {
  const [text, setText] = useState(value)
  const [seen, setSeen] = useState(value)
  if (value !== seen) {
    setSeen(value)
    setText(value)
  }
  return (
    <div className="color-field">
      <input type="color" aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} />
      <label className="field">
        <span>{label}</span>
        <input
          value={text}
          maxLength={7}
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          aria-invalid={HEX.test(text) ? undefined : true}
          onChange={(e) => {
            const next = e.target.value.trim().replace(/^#?/, '#').toLowerCase()
            setText(next)
            if (HEX.test(next)) onChange(next)
          }}
        />
      </label>
    </div>
  )
}

// Your own colors: two for a theme, one for gothic or for the Binary background
export function OwnColors({ what, onDone }: { what: 'theme' | 'gothic' | 'binary'; onDone: () => void }) {
  const look = useLook()
  const now = pairOf(look.color)
  const [main, setMain] = useState(what === 'gothic' ? GOTHIC_MAIN : (now?.main ?? '#5a2412'))
  const [accent, setAccent] = useState((what === 'binary' ? binaryColor(look.bg) : '') || (now?.accent ?? '#ff7a38'))
  const color = what === 'binary' ? look.color : ownColor({ main, accent })
  const bg = what === 'binary' ? `binary-${accent.slice(1)}` : look.bg
  const dark = !useLight()
  const save = (e: FormEvent) => {
    e.preventDefault()
    pickLook(what === 'binary' ? 'Your color is on' : 'Your colors are on', what === 'binary' ? { bg } : { color })
    onDone()
  }
  return (
    <form className="maker" onSubmit={save}>
      <div style={vars(colorsOf(color, dark))}>
        <Preview look={{ ...look, color, bg }} />
      </div>
      {what === 'theme' && <ColorField label="Main color" value={main} onChange={setMain} />}
      <ColorField label={what === 'binary' ? 'Color of the numbers' : 'Accent'} value={accent} onChange={setAccent} />
      <p className="note">
        {what === 'binary' ? 'Only for this background.' : 'Lin makes every other color out of these, and keeps them bright or dark enough to read.'}
      </p>
      <button type="submit" className="key block">
        Use {what === 'theme' ? 'these colors' : 'this color'}
      </button>
    </form>
  )
}

// Fit your own picture behind the pages
export function PictureForm({ photo, onDone }: { photo: HTMLCanvasElement | null; onDone: () => void }) {
  const saved = usePicture()
  const [fit, setFit] = useState<Fit>(() => (photo || !saved ? START : { whole: saved.whole, zoom: saved.zoom, x: saved.x, y: saved.y, dim: saved.dim }))
  const [url] = useState(() => (photo ? photo.toDataURL('image/jpeg', 0.8) : (saved?.url ?? '')))
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState('')
  const change = (part: Partial<Fit>) => setFit((f) => ({ ...f, ...part }))
  const drag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!e.currentTarget.hasPointerCapture(e.pointerId) || fit.whole) return
    const box = e.currentTarget.getBoundingClientRect()
    const slide = (v: number, by: number) => Math.min(100, Math.max(0, v - (by * 130) / fit.zoom))
    setFit((f) => ({ ...f, x: slide(f.x, e.movementX / box.width), y: slide(f.y, e.movementY / box.height) }))
  }
  const nudge = (e: React.KeyboardEvent) => {
    const way = { ArrowLeft: [-5, 0], ArrowRight: [5, 0], ArrowUp: [0, -5], ArrowDown: [0, 5] }[e.key]
    if (!way || fit.whole) return
    e.preventDefault()
    const keep = (v: number) => Math.min(100, Math.max(0, v))
    change({ x: keep(fit.x + way[0]), y: keep(fit.y + way[1]) })
  }
  const save = async () => {
    setBusy(true)
    setProblem('')
    try {
      const back = await savePicture(photo, fit)
      pickLook('Your picture is on', { bg: 'photo' }, null, back)
      onDone()
    } catch (e) {
      setProblem((e as Error).message)
      setBusy(false)
    }
  }
  return (
    <div className="maker">
      <div className="picture-frame" tabIndex={0} role="group" aria-label="Your picture. Move it with the arrow keys." onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)} onPointerMove={drag} onKeyDown={nudge}>
        <PictureView picture={{ ...fit, url }} />
      </div>
      <Segmented
        label="Size"
        value={fit.whole ? 'whole' : 'fill'}
        onChange={(v) => change({ whole: v === 'whole' })}
        options={[
          { id: 'fill', label: 'Fill the screen' },
          { id: 'whole', label: 'Show all of it' },
        ]}
      />
      {!fit.whole && <Slider label="Zoom" value={fit.zoom} min={1} max={3} text={`${fit.zoom.toFixed(1)}×`} onChange={(zoom) => change({ zoom })} />}
      <Slider label="Darken" value={fit.dim} min={0} max={0.7} text={`${Math.round(fit.dim * 100)}%`} onChange={(dim) => change({ dim })} />
      <p className="note">{fit.whole ? '' : 'Drag the picture to move it. '}It stays on this device and is never uploaded.</p>
      <p className="problem" role="alert">
        {problem}
      </p>
      <button type="button" className="key block" disabled={busy} onClick={save}>
        {busy ? 'Saving…' : 'Use this picture'}
      </button>
    </div>
  )
}

function Slider({ label, value, min, max, text, onChange }: { label: string; value: number; min: number; max: number; text: string; onChange: (n: number) => void }) {
  return (
    <label className="slider">
      <span>
        {label} <b>{text}</b>
      </span>
      <input type="range" min={min} max={max} step={0.01} value={value} aria-valuetext={text} style={{ '--at': `${((value - min) / (max - min)) * 100}%` } as CSSProperties} onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  )
}

// A new preset starts as what is on now. Every part of it can still be changed here, without changing the app.
export function PresetForm({ preset, data, onDone }: { preset: Preset | null; data: Data; onDone: () => void }) {
  const now = useLook()
  const [name, setName] = useState(preset?.name ?? '')
  const [look, setPart] = useState<Look>(() => ({ style: (preset ?? now).style, font: (preset ?? now).font, color: (preset ?? now).color, bg: (preset ?? now).bg }))
  const [problem, setProblem] = useState('')
  const change = (part: Partial<Look>) => setPart((l) => ({ ...l, ...part }))
  const dark = !useLight()
  const own = [...new Set([look.color, now.color, ...data.looks.map((p) => p.color)])].filter((id) => id.startsWith('c-'))

  const save = (e: FormEvent) => {
    e.preventDefault()
    const called = name.trim()
    if (!called) return setProblem('Give it a name first.')
    if (called.toLowerCase() === 'default' || data.looks.some((p) => p.id !== preset?.id && p.name.toLowerCase() === called.toLowerCase())) return setProblem('You already have a preset with this name.')
    const next: Preset = { id: preset?.id ?? newId(), name: called, at: preset?.at ?? data.looks.length, ...look }
    const before = getState().data
    setData((d) => ({ ...d, looks: preset ? d.looks.map((p) => (p.id === preset.id ? next : p)) : [...d.looks, next] }))
    pickLook(preset ? 'Preset saved' : `“${called}” is in your presets`, look, null, takeBack(before))
    onDone()
  }
  return (
    <form className="maker" onSubmit={save} noValidate>
      <div className="preset-view" style={vars(colorsOf(look.color, dark))}>
        <Sample look={look} />
      </div>
      <label className="field">
        <span>Name</span>
        <input value={name} maxLength={LONGEST_PRESET} autoCapitalize="words" autoComplete="off" aria-invalid={problem ? true : undefined} aria-describedby="preset-problem" onChange={(e) => {
          setName(e.target.value)
          setProblem('')
        }} />
      </label>
      <p className="problem" role="alert" id="preset-problem">
        {problem}
      </p>
      <Choice label="Style" value={look.style} onChange={(style) => change({ style })} list={STYLES} />
      <Choice label="Font" value={look.font} onChange={(font) => change({ font })} list={FONTS} />
      <Choice label="Color theme" value={look.color} onChange={(color) => change({ color })} list={[...own.map((id) => ({ id, name: `${nameOf('color', id)} ${pairOf(id)!.accent}` })), ...THEMES]} />
      <Choice label="Background" value={look.bg} onChange={(bg) => change({ bg })} list={BACKGROUNDS.flatMap((b) => (b.id === 'binary' && binaryColor(look.bg) ? [{ id: look.bg, name: `Binary ${binaryColor(look.bg)}` }, b] : [b]))} />
      {!sameLook(look, now) && (
        <button type="button" className="key dark block" onClick={() => setPart({ style: now.style, font: now.font, color: now.color, bg: now.bg })}>
          Use my current look
        </button>
      )}
      <button type="submit" className="key block">
        Save preset
      </button>
    </form>
  )
}
function Choice({ label, value, list, onChange }: { label: string; value: string; list: { id: string; name: string }[]; onChange: (id: string) => void }) {
  return (
    <label className="field">
      <span>{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {list.map((x) => (
          <option key={x.id} value={x.id}>
            {x.name}
          </option>
        ))}
      </select>
    </label>
  )
}
