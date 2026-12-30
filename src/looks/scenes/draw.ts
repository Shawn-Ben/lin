import { luminance } from '../colors.ts'
import { colorsOf, mayPlay } from '../look.ts'
import { baseOf, binaryColor, pairOf } from '../looks.ts'
import { SCENES, startScene, type SceneColors } from './scenes.js'
import './draw.css'

// The backgrounds of Bukas, drawn behind Lin. This file is only fetched when a background is on, or when the theme maker shows them.
// The simple ones are a handful of <i> elements moved by CSS (draw.css); the rest are drawn on a canvas.
type Stop = () => void

// Small tiles in the theme maker are stills: they draw one picture and stop
type Options = { small?: boolean; color: string; dark: boolean }

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
const PINK = '#f07ab8'
const GREEN = '#45c985'

// Rests while the app is hidden, and sleeps between drawings instead of asking for every frame: that saves the phone's battery.
function loop(draw: (now?: number) => void, fps: number): Stop {
  if (!mayPlay()) {
    draw(0)
    return () => {}
  }
  let on = true
  let last = 0
  let frame = 0
  let timer = 0
  const step = (now: number) => {
    frame = 0
    if (!on) return
    if (!document.hidden) {
      last = now
      draw(now)
    }
    timer = window.setTimeout(() => {
      timer = 0
      if (on) frame = requestAnimationFrame(step)
    }, Math.max(0, 1000 / fps - (performance.now() - last) - 8))
  }
  frame = requestAnimationFrame(step)
  return () => {
    on = false
    cancelAnimationFrame(frame)
    clearTimeout(timer)
  }
}
const once = (draw: (now?: number) => void): Stop => {
  draw(0)
  return () => {}
}

// A glowing horizon in the theme's colors, one 4px dot at a time (an ordered Bayer dither)
function dither(canvas: HTMLCanvasElement, colors: string[], run: typeof loop): Stop {
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]
  const pen = canvas.getContext('2d')!
  const little = new Uint8Array(new Uint32Array([1]).buffer)[0] === 1
  const pixels = colors.map(rgb).map(([r, g, b]) => (little ? (255 << 24) | (b << 16) | (g << 8) | r : (r << 24) | (g << 16) | (b << 8) | 255) >>> 0)
  const N = 1024
  const up = Float32Array.from({ length: N + 1 }, (_, i) => (i / N) ** 2.2)
  const down = Float32Array.from({ length: N + 1 }, (_, i) => (i / N) ** 3 * 0.9)
  let [w, h] = [0, 0]
  let image = pen.createImageData(1, 1)
  let dots = new Uint32Array(1)
  let horizon = new Float32Array(1)
  const size = () => {
    w = Math.max(1, Math.ceil(canvas.clientWidth / 4))
    h = Math.max(1, Math.ceil(canvas.clientHeight / 4))
    canvas.width = w
    canvas.height = h
    image = pen.createImageData(w, h)
    dots = new Uint32Array(image.data.buffer)
    horizon = new Float32Array(w)
  }
  const draw = (now = 0) => {
    const t = now / 1000
    for (let x = 0; x < w; x++) horizon[x] = 0.64 + 0.035 * Math.sin((x / w) * 5.5 + t * 0.35) + 0.02 * Math.sin((x / w) * 13 - t * 0.5)
    for (let y = 0, o = 0; y < h; y++) {
      const at = y / h
      const row = (y & 3) * 4
      for (let x = 0; x < w; x++, o++) {
        const line = horizon[x]
        const glow = at < line ? up[Math.round((1 - (line - at) / line) * N)] : down[Math.round((1 - Math.min(1, (at - line) / 0.22)) * N)]
        const q = glow * 2.4 + BAYER[row + (x & 3)] / 16
        dots[o] = pixels[q < 1 ? 0 : q < 2 ? 1 : 2]
      }
    }
    pen.putImageData(image, 0, 0)
  }
  return sized(canvas, size, draw, run, 12)
}

// Drifting stars that link up with faint lines when they pass close to each other
function constellations(canvas: HTMLCanvasElement, ink: string, run: typeof loop): Stop {
  const pen = canvas.getContext('2d')!
  const color = rgb(ink).join(' ')
  const NEAR = 140
  type Star = { x: number; y: number; vx: number; vy: number }
  const stars: Star[] = []
  let [w, h, k] = [0, 0, 1]
  const size = () => {
    k = Math.min(2, devicePixelRatio || 1)
    w = canvas.clientWidth
    h = canvas.clientHeight
    canvas.width = w * k
    canvas.height = h * k
    const many = Math.min(80, Math.max(9, Math.round((w * h) / 22000)))
    while (stars.length < many) stars.push({ x: Math.random() * w, y: Math.random() * h, vx: (Math.random() - 0.5) * 0.25, vy: (Math.random() - 0.5) * 0.25 })
    stars.length = many
  }
  const draw = () => {
    pen.setTransform(k, 0, 0, k, 0, 0)
    pen.clearRect(0, 0, w, h)
    for (const s of stars) {
      s.x = (s.x + s.vx + w) % w
      s.y = (s.y + s.vy + h) % h
    }
    pen.lineWidth = 1
    stars.forEach((a, i) => {
      for (const b of stars.slice(i + 1)) {
        const far = Math.hypot(a.x - b.x, a.y - b.y)
        if (far >= NEAR) continue
        pen.strokeStyle = `rgb(${color} / ${(0.28 * (1 - far / NEAR)).toFixed(3)})`
        pen.beginPath()
        pen.moveTo(a.x, a.y)
        pen.lineTo(b.x, b.y)
        pen.stroke()
      }
    })
    pen.fillStyle = `rgb(${color} / 0.55)`
    for (const s of stars) {
      pen.beginPath()
      pen.arc(s.x, s.y, 1.6, 0, 7)
      pen.fill()
    }
  }
  return sized(canvas, size, draw, run, 30)
}

function sized(canvas: HTMLCanvasElement, size: () => void, draw: (now?: number) => void, run: typeof loop, fps: number): Stop {
  size()
  const stop = run(draw, fps)
  const watch = new ResizeObserver(() => {
    size()
    draw(performance.now())
  })
  watch.observe(canvas)
  return () => {
    stop()
    watch.disconnect()
  }
}

const CLOUDS = `precision mediump float;uniform vec2 R;uniform float T;uniform vec3 A,B,C,D;uniform float K;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float v=0.,a=.5;mat2 m=mat2(1.6,1.2,-1.2,1.6);for(int i=0;i<5;i++){v+=a*n(p);p=m*p;a*=.5;}return v;}
void main(){vec2 uv=gl_FragCoord.xy/R;vec2 p=vec2(uv.x*R.x/R.y,uv.y)*2.2;float t=T*.018;
vec2 q=vec2(fb(p+vec2(t,0.)),fb(p+vec2(5.2,1.3)-vec2(0.,t*.6)));
vec2 w=p+1.6*q+vec2(t*1.4,0.);
float d=fb(w);d=smoothstep(.42,.78,d+.12*(1.-uv.y)-.04);
float l=fb(w+vec2(.18,.24));float lit=clamp(.55+(d-smoothstep(.42,.78,l))*1.6+uv.y*.25,0.,1.);
vec3 sky=mix(B,A,pow(uv.y,.8));vec3 cl=mix(D,C,lit);
gl_FragColor=vec4(mix(sky,cl,d*K),1.);}`

// Soft clouds that slowly change shape: a day sky in light mode, a moonlit one in dark mode. Null without WebGL.
function clouds(canvas: HTMLCanvasElement, colors: SceneColors, run: typeof loop): Stop | null {
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false, depth: false, powerPreference: 'low-power' })
  if (!gl) return null
  const mix = (a: number[], b: number[], k: number) => a.map((x, i) => x + (b[i] - x) * k)
  const [tint, main] = [colors.today, colors.hdr].map((c) => rgb(c).map((x) => x / 255))
  const sky = colors.dark
    ? [mix([0.05, 0.08, 0.2], main, 0.35), mix([0.16, 0.22, 0.42], tint, 0.18), mix([0.42, 0.47, 0.6], tint, 0.1), [0.12, 0.15, 0.27]]
    : [mix([0.27, 0.56, 0.9], tint, 0.12), [0.72, 0.86, 0.97], [1, 1, 1], mix([0.62, 0.7, 0.84], tint, 0.08)]
  const program = gl.createProgram()!
  for (const [type, source] of [
    [gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'],
    [gl.FRAGMENT_SHADER, CLOUDS],
  ] as const) {
    const shader = gl.createShader(type)!
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null
  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const at = gl.getAttribLocation(program, 'p')
  gl.enableVertexAttribArray(at)
  gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0)
  const spot = (name: string) => gl.getUniformLocation(program, name)
  ;['A', 'B', 'C', 'D'].forEach((name, i) => gl.uniform3fv(spot(name), sky[i]))
  gl.uniform1f(spot('K'), colors.dark ? 0.8 : 0.97)
  const time = spot('T')
  const room = spot('R')
  const size = () => {
    const by = Math.min(0.5, 900 / Math.max(canvas.clientWidth, 1))
    canvas.width = Math.max(2, Math.round(canvas.clientWidth * by))
    canvas.height = Math.max(2, Math.round(canvas.clientHeight * by))
    gl.viewport(0, 0, canvas.width, canvas.height)
    gl.uniform2f(room, canvas.width, canvas.height)
  }
  const started = performance.now() - 40000 // in the middle of a drift, not at a blank pattern
  const stop = sized(canvas, size, (now) => {
    gl.uniform1f(time, ((now || performance.now()) - started) / 1000)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }, run, 30)
  return () => {
    stop()
    gl.getExtension('WEBGL_lose_context')?.loseContext()
  }
}

// The ones made of small moving parts. The "random" numbers always come out the same, so a background looks the same on every open.
function parts(id: string): string {
  let seed = 7
  const r = () => (seed = (seed * 9301 + 49297) % 233280) / 233280
  const n = (most: number) => (r() * most).toFixed(1)
  const one = (kind: string, style: string, text = '') => `<i class="${kind}" style="${style}">${text}</i>`
  const many = (count: number, make: (k: number) => string) => Array.from({ length: count }, (_, k) => make(k)).join('')
  switch (id) {
    case 'starry':
      return many(46, () => one('star', `left:${n(100)}%;top:${n(100)}%;--s:${(1 + r() * 2.2).toFixed(1)}px;--t:${(2 + r() * 4).toFixed(1)}s;--d:-${n(6)}s`)) + one('shoot', '')
    case 'sakura':
      return many(14, () => one('petal', `left:${n(100)}%;--s:${(10 + r() * 9).toFixed(0)}px;--t:${(11 + r() * 9).toFixed(1)}s;--d:-${n(20)}s`))
    case 'waves':
      return (
        [
          [1, 150, 52, 0, 9],
          [2, 112, 38, 1, 7],
          [3, 78, 27, 0, 5.5],
        ]
          .map(([k, height, speed, back, bob]) => `<i class="sea s${k}" style="--h:${height}px;--b:${bob}s"><i class="swell" style="--t:${speed}s${back ? ';animation-direction:reverse' : ''}"></i></i>`)
          .join('') + many(4, () => one('bub', `left:${(8 + r() * 84).toFixed(1)}%;--s:${(5 + r() * 6).toFixed(0)}px;--t:${(11 + r() * 7).toFixed(1)}s;--d:-${n(16)}s`))
      )
    case 'bamboo':
      return [
        [2, 88],
        [9, 70],
        [84, 92],
        [93, 74],
      ]
        .map(([x, height], k) => one('bam', `left:${x}%;--h:${height}%;--t:${(4 + k * 0.7).toFixed(1)}s;--d:-${k * 1.3}s;--l1:${18 + k * 6}%;--l2:${44 + k * 5}%`))
        .join('')
    case 'christmas':
      return many(28, () => one('flake', `left:${n(100)}%;--s:${(3 + r() * 5).toFixed(1)}px;--t:${(9 + r() * 9).toFixed(1)}s;--d:-${n(18)}s`))
    case 'hearts':
      return many(10, (k) => one('heart', `left:${n(100)}%;--s:${(14 + r() * 14).toFixed(0)}px;--t:${(9 + r() * 7).toFixed(1)}s;--d:-${n(16)}s`, ['💗', '💖', '💕', '❤️'][k % 4]))
    case 'kisses':
      return many(7, () => one('kiss', `left:${n(90)}%;top:${(10 + r() * 80).toFixed(1)}%;--s:${(18 + r() * 16).toFixed(0)}px;--t:${(6 + r() * 5).toFixed(1)}s;--d:-${n(10)}s`, '💋'))
    case 'sunny':
      return one('sun', '') + many(9, () => one('mote', `left:${n(100)}%;top:${n(100)}%;--s:${(3 + r() * 4).toFixed(1)}px;--t:${(5 + r() * 5).toFixed(1)}s;--d:-${n(8)}s`))
    case 'rainy':
      return many(36, () => one('rain', `left:${(r() * 130).toFixed(1)}%;--t:${(0.7 + r() * 0.6).toFixed(2)}s;--d:-${n(2)}s`))
    case 'moody':
      return many(5, () => one('fog', `left:${(r() * 80 - 10).toFixed(1)}%;top:${(10 + r() * 75).toFixed(1)}%;--w:${(240 + r() * 220).toFixed(0)}px;--t:${(18 + r() * 14).toFixed(1)}s;--d:-${n(20)}s`))
    case 'rays':
      return many(7, (k) => one('ray', `left:${(-6 + k * 16 + r() * 6).toFixed(1)}%;--w:${(9 + r() * 14).toFixed(0)}%;--a:${(-22 + k * 7 + r() * 5).toFixed(1)}deg;--t:${(7 + r() * 6).toFixed(1)}s;--d:-${n(9)}s;--o:${(0.35 + r() * 0.35).toFixed(2)}`))
    case 'fireflies':
      return many(22, () => one('ffly', `left:${n(100)}%;top:${n(100)}%;--s:${(3 + r() * 3).toFixed(1)}px;--t:${(7 + r() * 7).toFixed(1)}s;--b:${(2 + r() * 3).toFixed(1)}s;--d:-${n(12)}s;--x:${(r() * 120 - 60).toFixed(0)}px;--y:${(r() * 120 - 60).toFixed(0)}px`))
    case 'clouds': // only seen without WebGL
      return many(6, () => one('cloud', `top:${(3 + r() * 62).toFixed(1)}%;--w:${(150 + r() * 200).toFixed(0)}px;--t:${(70 + r() * 60).toFixed(0)}s;--d:-${n(130)}s;--o:${(0.45 + r() * 0.35).toFixed(2)}`))
    case 'lava':
      return many(6, (k) => one('blob', `left:${(r() * 80).toFixed(1)}%;top:${(r() * 80).toFixed(1)}%;--w:${(44 + r() * 36).toFixed(0)}%;--c:var(${['--today', '--key', '--pink'][k % 3]});--t:${(18 + r() * 14).toFixed(1)}s;--d:-${n(20)}s`))
    case 'confetti':
      return many(34, (k) => one('conf', `left:${n(100)}%;--c:${k % 6 < 4 ? `var(${['--today', '--key', '--pink', '--green'][k % 4]})` : ['#ffc93c', '#7b61ff'][k % 2]};--w:${(6 + r() * 5).toFixed(0)}px;--t:${(6 + r() * 6).toFixed(1)}s;--d:-${n(12)}s;--r:${(r() * 720 - 360).toFixed(0)}deg`))
    case 'leaves':
      return many(14, (k) => one('leaf', `left:${n(100)}%;--s:${(14 + r() * 12).toFixed(0)}px;--c:${['#d9662b', '#b8432a', '#e3a33a', '#9c6b2f'][k % 4]};--t:${(12 + r() * 9).toFixed(1)}s;--d:-${n(20)}s`))
    default:
      return ['grid', 'graph', 'dots', 'checker', 'grain'].includes(id) ? one(`pat ${id}`, '') : ''
  }
}

// Draws a background into an empty element, and gives back what stops it
export function drawBackground(host: HTMLElement, bg: string, { small = false, color, dark }: Options): Stop {
  const id = baseOf(bg)
  const all = colorsOf(color, dark)
  const main = pairOf(color)?.main ?? '#5a2412'
  const colors: SceneColors = { ink: all.ink, sheet: all.bg, hdr: main, today: all.accent, key: all.glow, pink: PINK, green: GREEN, dark: luminance(all.ink) > 0.35, acc: binaryColor(bg) }
  const run = small ? once : loop
  const layer = document.createElement('div')
  layer.className = `bgfx bg-${id}${small ? ' small' : ''}${small || !mayPlay() ? ' still' : ''}`
  for (const [name, value] of Object.entries({ ink: all.ink, sheet: all.bg, hdr: main, today: all.accent, key: all.glow, pink: PINK, green: GREEN })) layer.style.setProperty(`--${name}`, value)
  layer.innerHTML = parts(id)
  host.append(layer)

  let stop: Stop | null = null
  const canvas = document.createElement('canvas')
  const drawn = id in SCENES
  if (drawn || ['dither', 'constellations', 'clouds'].includes(id)) {
    if (!(small && id === 'vangogh')) layer.append(canvas) // the tile shows the painting itself
    if (id === 'dither') stop = dither(canvas, [all.bg, all.glow, all.accent], run)
    else if (id === 'constellations') stop = constellations(canvas, all.ink, run)
    else if (id === 'clouds') stop = clouds(canvas, colors, run)
    else if (canvas.parentElement) stop = startScene(id, canvas, colors, run)
    if (stop && id === 'clouds') layer.classList.add('sky')
    if (!stop) canvas.remove() // no WebGL: what is under it shows
  }
  return () => {
    stop?.()
    layer.remove()
  }
}
