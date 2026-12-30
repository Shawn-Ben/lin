// Draws the 3D body made by model/make_body.py from the Z-Anatomy muscles. Plain WebGL, so there is no 3D library to download.
import { tint } from '../looks/colors.ts'
import { pairOf } from '../looks/looks.ts'
import type { Sex } from '../engine/plan.ts'

export type Model = {
  usual: Float32Array // x, y, z of every point, in metres
  heavy: Float32Array // how far each point moves for the heaviest shape
  thin: Float32Array
  muscle: Uint8Array // 0-9 in the order of MUSCLES, 10 = a muscle that isn't trained on its own, 11 = tendon, head, hands and feet
  depth: Uint8Array // 0 on the border of a muscle, 255 well inside it
  single: Uint8Array // the single muscle, in the order of SINGLES. 255 = none of them
  triangles: Uint16Array
}

// The file only has the right half. The left half is the same with x turned around.
export function readModel(file: ArrayBuffer): Model {
  const [n, t] = new Uint32Array(file, 0, 2)
  const whole = (at: number) => {
    const half = new Int16Array(file, at, n * 3)
    const out = new Float32Array(n * 6)
    for (let i = 0; i < n * 3; i++) {
      const v = half[i] / 10000
      out[i] = v
      out[n * 3 + i] = i % 3 === 0 ? -v : v
    }
    return out
  }
  const twice = (at: number) => {
    const half = new Uint8Array(file, at, n)
    const out = new Uint8Array(n * 2)
    out.set(half)
    out.set(half, n)
    return out
  }
  const usual = whole(8)
  const at = 8 + n * 18
  const half = new Uint16Array(file.slice(at + n * 2))
  const triangles = new Uint16Array(t * 6)
  const same = (i: number) => (usual[i * 3] === 0 ? i : i + n) // points on the middle line are shared, so no seam shows
  for (let i = 0; i < t * 3; i += 3) {
    triangles.set([half[i], half[i + 1], half[i + 2], same(half[i]), same(half[i + 2]), same(half[i + 1])], i * 2)
  }
  const end = at + n * 2 + t * 6
  const single = file.byteLength >= end + n ? twice(end) : new Uint8Array(n * 2).fill(255) // files from before that only had the groups
  return { usual, heavy: whole(8 + n * 6), thin: whole(8 + n * 12), muscle: twice(at), depth: twice(at + n), single, triangles }
}

const cache = new Map<Sex, Promise<Model>>()
export function loadModel(sex: Sex): Promise<Model> {
  let model = cache.get(sex)
  if (!model) {
    model = fetch(`/body-${sex}.bin`).then(async (r) => {
      if (!r.ok) throw new Error('missing')
      return readModel(await r.arrayBuffer())
    })
    model.catch(() => cache.delete(sex)) // try again next time
    cache.set(sex, model)
  }
  return model
}

// -1 = thinnest, 0 = usual, 1 = heaviest
export function shapePoints(m: Model, shape: number): Float32Array {
  const to = shape < 0 ? m.thin : m.heavy
  const by = Math.abs(shape)
  return m.usual.map((v, i) => v + by * to[i])
}

function normalsOf(points: Float32Array, triangles: Uint16Array): Float32Array {
  const out = new Float32Array(points.length)
  for (let i = 0; i < triangles.length; i += 3) {
    const [a, b, c] = [triangles[i] * 3, triangles[i + 1] * 3, triangles[i + 2] * 3]
    const ux = points[b] - points[a], uy = points[b + 1] - points[a + 1], uz = points[b + 2] - points[a + 2]
    const vx = points[c] - points[a], vy = points[c + 1] - points[a + 1], vz = points[c + 2] - points[a + 2]
    const n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]
    for (const p of [a, b, c]) for (let k = 0; k < 3; k++) out[p + k] += n[k]
  }
  return out // the shader makes them length 1
}

const VERTEX = `#version 300 es
layout(location=0) in vec3 point;
layout(location=1) in vec3 normal;
layout(location=2) in vec3 part; // muscle, depth, single muscle
uniform float angle, aspect, tall;
uniform float heat[12];
uniform float grow[12]; // trained muscles stand out a little more, up to 11 mm
uniform vec2 now, old; // the chosen muscle and single muscle, or -1. It fades from the old choice to the new one.
uniform float turn;
out vec3 n; out vec3 toEye; out float glow; out float edge; out float dim; out float pale; flat out vec2 id;
// How bright and how dim this point is for one choice
vec2 chosen(vec2 pick, float warm, float inside) {
  if (pick.x < 0.) return vec2(warm, 0.);
  if (pick.y >= 0. && abs(pick.y - part.z) < .5) return vec2(max(warm, .5 + .32 * inside), 0.);
  if (abs(pick.x - part.x) > .5) return vec2(warm, 1.);
  return pick.y < 0. ? vec2(max(warm, .55 * inside), 0.) : vec2(.13 * inside, .25); // the rest of its group steps back
}
void main() {
  float c = cos(angle), s = sin(angle);
  mat3 spin = mat3(c, s, 0., -s, c, 0., 0., 0., 1.);
  int m = int(part.x + .5);
  float inside = smoothstep(.0, .75, part.y);
  n = normalize(normal);
  vec3 p = spin * (point + n * (.011 * min(grow[m], 1.) * inside)) * tall;
  n = spin * n;
  edge = part.y;
  pale = m == 11 ? 1. : 0.;
  float warm = m < 10 ? heat[m] * inside : 0.;
  vec2 look = mix(chosen(old, warm, inside), chosen(now, warm, inside), turn);
  glow = look.x;
  dim = look.y;
  id = part.xz;
  vec3 eye = vec3(0., -4.2, 1.05);
  toEye = eye - p;
  float far = 1. + p.y / 4.2;
  gl_Position = vec4(p.x * .98 / aspect / far, (p.z - .885) * .98 / far, p.y * .5, 1.);
}`
const PIXEL = `#version 300 es
precision highp float;
in vec3 n; in vec3 toEye; in float glow; in float edge; in float dim; in float pale; flat in vec2 id;
uniform float picking;
uniform float soft; // 1 = the heaviest body, where the lines fade under the skin
uniform float day; // 1 = light mode
uniform vec3 tone[7]; // see SHADES
out vec4 color;
void main() {
  if (picking > .5) { color = vec4((id.x + 1.) / 255., id.y / 255., 0., 1.); return; }
  vec3 N = normalize(n), V = normalize(toEye);
  float key = max(dot(N, normalize(vec3(-.55, -.75, .65))), 0.);
  float fill = max(dot(N, normalize(vec3(.8, -.45, .1))), 0.);
  float rim = pow(1. - max(dot(N, V), 0.), 3.);
  float shine = pow(max(dot(N, normalize(normalize(vec3(-.55, -.75, .65)) + V)), 0.), 28.);
  vec3 skin = mix(tone[0], tone[1], pale);
  vec3 hot = mix(tone[2], tone[3], smoothstep(.15, .7, glow));
  hot = mix(hot, tone[4], smoothstep(.8, 1.15, glow));
  float on = smoothstep(0., .22, glow);
  vec3 base = mix(skin, hot, on);
  vec3 lit = base * (.10 + .95 * key + .28 * fill) + tone[5] * (shine * .16 + rim * .30);
  lit += hot * on * glow * mix(.30, .12, day); // lit from within
  lit *= mix(mix(.55, .86, soft), 1., smoothstep(0., .5, edge)); // the lines between muscles
  lit = mix(lit, day > .5 ? mix(lit, tone[6], .66) : lit * .38, dim); // the ones you didn't choose step back
  color = vec4(pow(lit, vec3(.85)), 1.);
}`

// Skin, skin without muscles, a little trained, trained, trained most, the light on it, and what fades into the page.
// On a white card more has to be deeper, not brighter, so there it's a clay figure with muscles from peach to rust.
const SHADES = {
  dark: ['#4d3c34', '#6e6259', '#9e330d', '#ff8038', '#ffdbbd', '#ffd1b3', '#ede6e0'],
  light: ['#a8998f', '#ccc2ba', '#faa875', '#f2661f', '#cc380a', '#ffd1b3', '#ede6e0'],
}
const ROLES = ['text', 'text', 0.2, 0, 0, 0, 'text'] as const
const worked = new Map<string, Float32Array>()
export function shadesOf(color: string, light: boolean) {
  const key = `${color} ${light}`
  const pair = pairOf(color)
  const all = worked.get(key) ?? Float32Array.from(SHADES[light ? 'light' : 'dark'].map((own, i) => (pair ? tint(own, ROLES[i], pair, !light) : own)).flatMap((hex) => [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16) / 255)))
  worked.set(key, all)
  return all
}

// A muscle and the single muscle in it, by number. -1 = nothing chosen
export type Choice = [group: number, single: number]
export const NOTHING_CHOSEN: Choice = [-1, -1]
export type Look = { heat: number[]; grow: number[]; now: Choice; old: Choice; turn: number; angle: number; tall: number; light: boolean; color: string }

export class BodyView {
  private gl: WebGL2RenderingContext | null = null
  private at: Record<string, WebGLUniformLocation | null> = {}
  private points: WebGLBuffer | null = null
  private normals: WebGLBuffer | null = null
  private canvas: HTMLCanvasElement
  private model: Model
  private shape = 0
  private look: Look = { heat: [], grow: [], now: NOTHING_CHOSEN, old: NOTHING_CHOSEN, turn: 1, angle: 0, tall: 1, light: false, color: 'default' }

  constructor(canvas: HTMLCanvasElement, model: Model) {
    this.canvas = canvas
    this.model = model
    canvas.addEventListener('webglcontextlost', this.lost)
    canvas.addEventListener('webglcontextrestored', this.start)
    this.start()
  }

  // iPhones drop the 3D memory of apps in the background, so this has to be able to run again
  private lost = (e: Event) => {
    e.preventDefault()
    this.gl = null
  }
  private start = () => {
    const gl = this.canvas.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true })
    if (!gl) throw new Error('no 3D')
    const program = gl.createProgram()!
    for (const [kind, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, PIXEL]] as const) {
      const shader = gl.createShader(kind)!
      gl.shaderSource(shader, source)
      gl.compileShader(shader)
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(shader) ?? 'shader')
      gl.attachShader(program, shader)
    }
    gl.linkProgram(program)
    gl.useProgram(program)
    for (const name of ['angle', 'aspect', 'tall', 'soft', 'picking', 'heat', 'grow', 'now', 'old', 'turn', 'day', 'tone']) this.at[name] = gl.getUniformLocation(program, name)

    const buffer = (slot: number, data: Float32Array | null, wide: number) => {
      const b = gl.createBuffer()
      gl.bindBuffer(gl.ARRAY_BUFFER, b)
      if (data) gl.bufferData(gl.ARRAY_BUFFER, data as Float32Array<ArrayBuffer>, gl.STATIC_DRAW)
      gl.enableVertexAttribArray(slot)
      gl.vertexAttribPointer(slot, wide, gl.FLOAT, false, 0, 0)
      return b
    }
    this.points = buffer(0, null, 3)
    this.normals = buffer(1, null, 3)
    const { muscle, depth, single, triangles } = this.model
    const part = new Float32Array(muscle.length * 3)
    muscle.forEach((m, i) => part.set([m, depth[i] / 255, single[i]], i * 3))
    buffer(2, part, 3)
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, triangles as Uint16Array<ArrayBuffer>, gl.STATIC_DRAW)
    gl.enable(gl.DEPTH_TEST)
    gl.enable(gl.CULL_FACE)
    this.gl = gl
    this.setShape(this.shape)
  }

  setShape(shape: number) {
    this.shape = shape
    const { gl } = this
    if (!gl) return
    const points = shapePoints(this.model, shape)
    for (const [b, data] of [[this.points, points], [this.normals, normalsOf(points, this.model.triangles)]] as const) {
      gl.bindBuffer(gl.ARRAY_BUFFER, b)
      gl.bufferData(gl.ARRAY_BUFFER, data as Float32Array<ArrayBuffer>, gl.DYNAMIC_DRAW)
    }
    this.draw()
  }

  draw(look: Partial<Look> = {}, picking = false) {
    this.look = { ...this.look, ...look }
    const { gl, canvas, at } = this
    if (!gl) return
    const sharp = Math.min(devicePixelRatio, 2)
    const [w, h] = [Math.round(canvas.clientWidth * sharp), Math.round(canvas.clientHeight * sharp)]
    if (canvas.width !== w || canvas.height !== h) [canvas.width, canvas.height] = [w, h]
    gl.viewport(0, 0, w, h)
    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    const { heat, grow, now, old, turn, angle, tall, light, color } = this.look
    const list = (from: number[]) => Float32Array.from({ length: 12 }, (_, i) => from[i] ?? 0)
    gl.uniform1f(at.angle, angle)
    gl.uniform1f(at.aspect, w / h)
    gl.uniform1f(at.tall, tall)
    gl.uniform1f(at.soft, Math.max(0, this.shape))
    gl.uniform1f(at.picking, picking ? 1 : 0)
    gl.uniform1f(at.day, light ? 1 : 0)
    gl.uniform3fv(at.tone, shadesOf(color, light))
    gl.uniform1fv(at.heat, list(heat))
    gl.uniform1fv(at.grow, list(grow))
    gl.uniform2fv(at.now, now)
    gl.uniform2fv(at.old, old)
    gl.uniform1f(at.turn, turn)
    gl.drawElements(gl.TRIANGLES, this.model.triangles.length, gl.UNSIGNED_SHORT, 0)
  }

  // Which muscle is under this spot of the page. null = not on the body, 10 and 11 = on it, but not a muscle that gets trained
  pick(clientX: number, clientY: number): Choice | null {
    const { gl, canvas } = this
    if (!gl) return null
    const box = canvas.getBoundingClientRect()
    this.draw({}, true)
    const x = Math.round(((clientX - box.left) / box.width) * canvas.width)
    const y = Math.round((1 - (clientY - box.top) / box.height) * canvas.height)
    // On a line between two muscles the colours mix into the number of a third one. So a few pixels vote.
    const pixels = new Uint8Array(7 * 7 * 4)
    gl.readPixels(x - 3, y - 3, 7, 7, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
    this.draw()
    const votes = new Map<number, number>()
    for (let i = 0; i < pixels.length; i += 4) {
      const hit = pixels[i + 3] < 255 || pixels[i] === 0 ? -1 : (pixels[i] - 1) * 256 + pixels[i + 1]
      votes.set(hit, (votes.get(hit) ?? 0) + 1)
    }
    const [most] = [...votes].reduce((a, b) => (b[1] > a[1] ? b : a))
    return most < 0 ? null : [most >> 8, most & 255]
  }

  close() {
    this.canvas.removeEventListener('webglcontextlost', this.lost)
    this.canvas.removeEventListener('webglcontextrestored', this.start)
    const lose = this.gl?.getExtension('WEBGL_lose_context')
    this.gl = null
    // Hands the 3D memory back right away, but only once the canvas is really gone
    setTimeout(() => {
      if (!this.canvas.isConnected) lose?.loseContext()
    })
  }
}
