import { useEffect, useRef } from 'react'
import { calm } from '../lib/motion.ts'
import { colorsOf, useLook } from '../looks/look.ts'
import { useLight } from '../lib/theme.ts'
import './ui.css'

// The idea of Bukas's Dither background (a glowing horizon that rolls like water), drawn smooth instead of in dots.
// Three waves, each drifting between blue and purple, melt into the page before they reach the form.
const VERTEX = 'attribute vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }'
const FRAGMENT = `
precision highp float;
uniform vec2 size;
uniform float time;
uniform float day; // 1 = light mode
uniform vec3 page; // the color of the page, so the wave ends without a seam
const vec3 BLUE = vec3(.06, .20, 1.);
const vec3 PURPLE = vec3(.50, .10, .95);
float grain(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main(){
  vec2 uv = vec2(gl_FragCoord.x / size.x, 1. - gl_FragCoord.y / size.y);
  float x = uv.x * min(size.x / size.y, 1.2) * 1.5;
  vec3 light = vec3(0.);
  for (int i = 0; i < 3; i++) {
    float k = float(i);
    float horizon = .24 + k * .105
      + .085 * sin(x * 2.1 + time * (.26 + k * .05) + k * 2.1)
      + .032 * sin(x * 4.7 - time * (.34 - k * .06) + k * 1.3);
    float d = uv.y - horizon;
    float glow = d < 0. ? exp(-pow(-d / .19, 1.25)) : exp(-pow(d / .075, 1.5));
    float hue = .5 + .5 * sin(x * 1.9 - time * .22 + k * 2.4);
    light += mix(BLUE, PURPLE, smoothstep(.1, .9, hue)) * glow * (.74 - k * .08);
  }
  float fade = smoothstep(.72, .40, uv.y);
  vec3 color = page + (1. - exp(-light * 1.15)) * fade;
  if (day > .5) {
    /* Light can't glow on a light page, so there it tints the page like ink in water */
    float much = 1. - exp(-(light.r + light.b) * .62);
    vec3 ink = mix(vec3(.45, .55, 1.), vec3(.74, .52, 1.), clamp(light.r / max(light.b, .001) * 1.9, 0., 1.));
    color = mix(page, ink, much * fade * .92);
  }
  color += (grain(gl_FragCoord.xy) - .5) / 255.; /* hides banding in the dark parts */
  gl_FragColor = vec4(color, 1.);
}`

function start(canvas: HTMLCanvasElement, light: boolean, page: string): (() => void) | undefined {
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' })
  if (!gl) return // The CSS gradient behind the canvas stays
  const program = gl.createProgram()
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = gl.createShader(type)!
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return
  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const corner = gl.getAttribLocation(program, 'p')
  gl.enableVertexAttribArray(corner)
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0)
  const size = gl.getUniformLocation(program, 'size')
  const time = gl.getUniformLocation(program, 'time')
  gl.uniform1f(gl.getUniformLocation(program, 'day'), light ? 1 : 0)
  gl.uniform3fv(
    gl.getUniformLocation(program, 'page'),
    [1, 3, 5].map((i) => parseInt(page.slice(i, i + 2), 16) / 255),
  )

  const draw = (now: number) => {
    gl.uniform2f(size, canvas.width, canvas.height)
    gl.uniform1f(time, now / 1000 + 8)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
  let last = 0
  const resize = new ResizeObserver(() => {
    // The picture is soft, so two thirds of the screen's points is plenty and saves battery
    canvas.width = Math.max(1, Math.round(canvas.clientWidth * 0.66))
    canvas.height = Math.max(1, Math.round(canvas.clientHeight * 0.66))
    gl.viewport(0, 0, canvas.width, canvas.height)
    draw(last)
  })
  resize.observe(canvas)

  let frame = 0
  const loop = (now: number) => {
    frame = requestAnimationFrame(loop)
    if (now - last < 30) return // about 30 pictures a second
    last = now
    draw(now)
  }
  if (!calm()) frame = requestAnimationFrame(loop)
  return () => {
    cancelAnimationFrame(frame)
    resize.disconnect()
  }
}

export function Wave() {
  const ref = useRef<HTMLCanvasElement>(null)
  const light = useLight()
  const { color } = useLook()
  useEffect(() => start(ref.current!, light, colorsOf(color, !light).bg), [light, color])
  return <canvas ref={ref} className="wave" aria-hidden="true" />
}
