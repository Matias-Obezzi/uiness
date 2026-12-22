'use client'

import * as React from 'react'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { cn } from '@/lib/utils'

/** The shader blends at most this many points. */
const MAX = 6
/** A gradient this soft gains nothing from more pixels, and a 3x phone would pay for nine. */
const MAX_DPR = 1.5
/** The canvas fallback works the colors out on a grid this many times smaller, then smooths it up. */
const SCALE = 8

const VERTEX = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'

// point() and the warp match drift() and warp() below, so both renderers paint the same frame.
const FRAGMENT = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 u_res;
uniform float u_time;
uniform vec3 u_colors[${MAX}];
uniform int u_count;
uniform float u_grain;
vec2 point(float i, float t) {
  return 0.5 + 0.38 * vec2(sin(t * (0.21 + 0.07 * i) + i * 2.1), cos(t * (0.17 + 0.05 * i) + i * 1.3));
}
void main() {
  vec2 uv = gl_FragCoord.xy / u_res;
  uv.y = 1.0 - uv.y;
  uv += 0.06 * vec2(sin(uv.y * 4.0 + u_time * 0.3), cos(uv.x * 3.0 - u_time * 0.25));
  float aspect = u_res.x / u_res.y;
  vec3 color = vec3(0.0);
  float total = 0.0;
  for (int i = 0; i < ${MAX}; i++) {
    if (i >= u_count) break;
    vec2 d = (uv - point(float(i), u_time)) * vec2(aspect, 1.0);
    float w = exp(-dot(d, d) * 2.5);
    color += u_colors[i] * w;
    total += w;
  }
  color /= max(total, 1e-5);
  float n = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
  gl_FragColor = vec4(color + (n - 0.5) * u_grain, 1.0);
}`

type Paint = (t: number, colors: number[], grain: number) => void

function drift(i: number, t: number): [number, number] {
  return [
    0.5 + 0.38 * Math.sin(t * (0.21 + 0.07 * i) + i * 2.1),
    0.5 + 0.38 * Math.cos(t * (0.17 + 0.05 * i) + i * 1.3),
  ]
}

function webgl(canvas: HTMLCanvasElement): Paint | null {
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false })
  if (!gl) return null
  const program = gl.createProgram()
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = gl.createShader(type)
    if (!shader) return null
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null
  // biome-ignore lint/correctness/useHookAtTopLevel: a WebGL call, not a React hook
  gl.useProgram(program)
  // One triangle that covers the whole canvas.
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const p = gl.getAttribLocation(program, 'p')
  gl.enableVertexAttribArray(p)
  gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0)
  const at = (name: string) => gl.getUniformLocation(program, name)
  const res = at('u_res')
  const time = at('u_time')
  const colorsAt = at('u_colors')
  const count = at('u_count')
  const grainAt = at('u_grain')
  const padded = new Float32Array(MAX * 3)
  return (t, colors, grain) => {
    padded.fill(0)
    padded.set(colors.slice(0, MAX * 3))
    gl.viewport(0, 0, canvas.width, canvas.height)
    gl.uniform2f(res, canvas.width, canvas.height)
    gl.uniform1f(time, t)
    gl.uniform3fv(colorsAt, padded)
    gl.uniform1i(count, Math.min(MAX, colors.length / 3))
    gl.uniform1f(grainAt, grain)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
}

function canvas2d(canvas: HTMLCanvasElement): Paint | null {
  const ctx = canvas.getContext('2d')
  const small = document.createElement('canvas')
  const sctx = small.getContext('2d')
  if (!ctx || !sctx) return null
  const tile = document.createElement('canvas')
  tile.width = tile.height = 96
  const tctx = tile.getContext('2d')
  if (tctx) {
    const img = tctx.createImageData(96, 96)
    for (let i = 0; i < img.data.length; i += 4) {
      img.data[i] = img.data[i + 1] = img.data[i + 2] = Math.random() * 255
      img.data[i + 3] = 255
    }
    tctx.putImageData(img, 0, 0)
  }
  return (t, colors, grain) => {
    const w = Math.max(1, Math.ceil(canvas.width / SCALE))
    const h = Math.max(1, Math.ceil(canvas.height / SCALE))
    if (small.width !== w || small.height !== h) {
      small.width = w
      small.height = h
    }
    const n = Math.min(MAX, colors.length / 3)
    const points = Array.from({ length: n }, (_, i) => drift(i, t))
    const aspect = canvas.width / canvas.height
    const img = sctx.createImageData(w, h)
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        let u = (x + 0.5) / w
        let v = (y + 0.5) / h
        u += 0.06 * Math.sin(v * 4 + t * 0.3)
        v += 0.06 * Math.cos(u * 3 - t * 0.25)
        let r = 0
        let g = 0
        let b = 0
        let total = 0
        for (let i = 0; i < n; i++) {
          const [px, py] = points[i] as [number, number]
          const dx = (u - px) * aspect
          const dy = v - py
          const wt = Math.exp(-(dx * dx + dy * dy) * 2.5)
          r += (colors[i * 3] ?? 0) * wt
          g += (colors[i * 3 + 1] ?? 0) * wt
          b += (colors[i * 3 + 2] ?? 0) * wt
          total += wt
        }
        const k = 255 / Math.max(total, 1e-5)
        const o = (y * w + x) * 4
        img.data[o] = r * k
        img.data[o + 1] = g * k
        img.data[o + 2] = b * k
        img.data[o + 3] = 255
      }
    sctx.putImageData(img, 0, 0)
    ctx.imageSmoothingEnabled = true
    ctx.drawImage(small, 0, 0, canvas.width, canvas.height)
    const pattern = grain > 0 && ctx.createPattern(tile, 'repeat')
    if (pattern) {
      ctx.globalCompositeOperation = 'overlay'
      ctx.globalAlpha = Math.min(1, grain * 2)
      ctx.fillStyle = pattern
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.globalCompositeOperation = 'source-over'
      ctx.globalAlpha = 1
    }
  }
}

/** Any CSS colors, theme variables included, as flat 0 to 1 RGB triples a shader can take. */
function resolve(el: HTMLElement, colors: string[]): number[] {
  const probe = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
  if (!probe) return []
  const out: number[] = []
  for (const color of colors) {
    el.style.color = color
    probe.fillStyle = '#000'
    probe.fillStyle = getComputedStyle(el).color
    probe.fillRect(0, 0, 1, 1)
    const [r = 0, g = 0, b = 0] = probe.getImageData(0, 0, 1, 1).data
    out.push(r / 255, g / 255, b / 255)
  }
  el.style.color = ''
  return out
}

export interface MeshGradientProps extends React.ComponentProps<'div'> {
  /** Two to six CSS colors, one per drifting point. Default the five theme chart colors. */
  colors?: string[]
  /** How fast the points drift. 1 is slow; 0 holds still. Default 1. */
  speed?: number
  /** Film grain over the colors, from 0 to 1, so wide blends do not band. Default 0.06. */
  grain?: number
}

/**
 * A mesh gradient: a few points of color drift slowly and melt into each other, under fine
 * grain. A WebGL shader paints it, or a small canvas when WebGL is missing, and a plain CSS
 * gradient of the same colors shows before either starts. It pauses off screen and holds one
 * still frame with reduced motion. Absolutely positioned: give the parent `relative`.
 */
function MeshGradient({
  colors = [
    'var(--chart-1)',
    'var(--chart-2)',
    'var(--chart-3)',
    'var(--chart-4)',
    'var(--chart-5)',
  ],
  speed = 1,
  grain = 0.06,
  className,
  style,
  ...props
}: MeshGradientProps) {
  const ref = React.useRef<HTMLCanvasElement>(null)
  const reduced = useReducedMotion()
  // A new array each render must not restart the shader; the same colors in it should not.
  const key = colors.slice(0, MAX).join('\n')

  React.useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const paint = webgl(canvas) ?? canvas2d(canvas)
    if (!paint) return
    const list = key.split('\n')
    let rgb = resolve(canvas, list)
    let frame = 0
    let visible = true
    const start = performance.now()
    const step = (now: number) => {
      frame = 0
      const dpr = Math.min(MAX_DPR, window.devicePixelRatio || 1)
      const w = Math.round(canvas.clientWidth * dpr)
      const h = Math.round(canvas.clientHeight * dpr)
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w
        canvas.height = h
      }
      if (w && h) paint(reduced ? 0 : ((now - start) / 1000) * speed, rgb, grain)
      if (!reduced && speed !== 0 && visible) frame = requestAnimationFrame(step)
    }
    const wake = () => {
      if (!frame) frame = requestAnimationFrame(step)
    }
    const resize = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(wake)
    resize?.observe(canvas)
    const seen =
      typeof IntersectionObserver === 'undefined'
        ? null
        : new IntersectionObserver(([entry]) => {
            visible = !!entry?.isIntersecting
            if (visible) wake()
          })
    seen?.observe(canvas)
    // Theme variables change with dark mode, which flips a class or attribute on the root.
    const theme = new MutationObserver(() => {
      rgb = resolve(canvas, list)
      wake()
    })
    theme.observe(document.documentElement, { attributes: true })
    wake()
    return () => {
      cancelAnimationFrame(frame)
      resize?.disconnect()
      seen?.disconnect()
      theme.disconnect()
    }
  }, [key, speed, grain, reduced])

  return (
    <div
      aria-hidden
      data-slot="mesh-gradient"
      className={cn('pointer-events-none absolute inset-0 overflow-hidden', className)}
      style={{
        background: `linear-gradient(135deg, ${colors.slice(0, MAX).join(', ')})`,
        ...style,
      }}
      {...props}
    >
      <canvas ref={ref} className="absolute inset-0 size-full" />
    </div>
  )
}

export { MeshGradient }
