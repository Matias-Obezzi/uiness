'use client'

import * as React from 'react'
import { useCanvas } from '@/hooks/use-canvas'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { useLabels } from '@/lib/labels'
import { cn } from '@/lib/utils'

export interface AudioVisualizerLabels {
  /** The visualizer's name for screen readers. */
  visualizer: string
}

export const defaultAudioVisualizerLabels: AudioVisualizerLabels = {
  visualizer: 'Audio visualizer',
}

export type AudioVisualizerVariant = 'bars' | 'wave' | 'line' | 'radial' | 'dots'

/** An `<audio>` or `<video>` element by ref, a microphone stream, or any Web Audio node. */
export type AudioVisualizerSource =
  | React.RefObject<HTMLMediaElement | null>
  | MediaStream
  | AudioNode

/**
 * `count` levels from 0 to 1 out of an analyser's frequency bins. The bins are spaced evenly in
 * hertz but hearing is not, so low bins get more bars than high ones, and the top half, which
 * music barely reaches, is left out.
 */
export function bands(bins: Uint8Array, count: number): number[] {
  const usable = Math.floor(bins.length * 0.5)
  return Array.from({ length: count }, (_, i) => {
    const from = Math.floor(usable * (i / count) ** 2)
    const to = Math.max(from + 1, Math.floor(usable * ((i + 1) / count) ** 2))
    let sum = 0
    for (let j = from; j < to; j++) sum += bins[j] ?? 0
    return sum / (to - from) / 255
  })
}

/**
 * An element's audio can be routed into Web Audio only once: a second `createMediaElementSource`
 * throws. The node is kept per element for its whole life, and its context stays open, because
 * from then on the element only sounds through it.
 */
const elementSources = new WeakMap<HTMLMediaElement, MediaElementAudioSourceNode>()
const mediaEvents = ['play', 'playing', 'pause', 'ended', 'emptied'] as const

/** A smooth line through `points`, bending at the middle between each pair. */
function curve(ctx: CanvasRenderingContext2D, points: [number, number][]) {
  for (let i = 0; i < points.length - 1; i++) {
    const p = points[i]
    const q = points[i + 1]
    if (p && q) ctx.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2)
  }
  const last = points.at(-1)
  if (last) ctx.lineTo(last[0], last[1])
}

export interface AudioVisualizerProps extends React.ComponentProps<'div'> {
  /** What to listen to. A media element must be same origin or served with CORS, or it reads silence. */
  source?: AudioVisualizerSource | null
  /** How it draws. Default `bars`. */
  variant?: AudioVisualizerVariant
  /** Bars, dots or points across. Default 48. */
  barCount?: number
  /** From 0 to 1: how much each frame keeps of the last, so higher is calmer. Default 0.8. */
  smoothing?: number
  /** Words to use instead of the English ones. A `LabelsProvider` sets them for the whole app. */
  labels?: Partial<AudioVisualizerLabels>
}

/**
 * Draws live audio on a canvas: bars whose peaks fall slowly, a mirrored wave, an oscilloscope
 * line, bars around a circle, or columns of dots. It listens to a media element, a microphone
 * stream or an audio node. Colors come from `--visualizer-a` and `--visualizer-b`, the primary and
 * a chart color by default, so it follows the theme. It rests while the media is paused or the
 * canvas is off screen, and with reduced motion it shows a calm level meter instead.
 */
function AudioVisualizer({
  source,
  variant = 'bars',
  barCount = 48,
  smoothing = 0.8,
  labels: labelsProp,
  className,
  children,
  ...props
}: AudioVisualizerProps) {
  const labels = useLabels('audio-visualizer', defaultAudioVisualizerLabels, labelsProp)
  const reduced = useReducedMotion()
  const canvas = React.useRef<HTMLCanvasElement>(null)
  const meter = React.useRef<HTMLDivElement>(null)
  const analyser = React.useRef<AnalyserNode | null>(null)
  const bins = React.useRef<Uint8Array<ArrayBuffer> | null>(null)
  const peaks = React.useRef<number[]>([])
  const [elementPlaying, setElementPlaying] = React.useState(false)
  // Streams and nodes have no pause, so they always draw.
  const playing = !!source && ('current' in source ? elementPlaying : true)

  React.useEffect(() => {
    if (!source || typeof AudioContext === 'undefined') return
    let input: AudioNode
    let release = () => {}
    if ('current' in source) {
      const element = source.current
      if (!element) return
      let node = elementSources.get(element)
      if (!node) {
        const context = new AudioContext()
        node = context.createMediaElementSource(element)
        node.connect(context.destination)
        elementSources.set(element, node)
      }
      const context = node.context as AudioContext
      const sync = () => {
        setElementPlaying(!element.paused)
        // A context made before the first click starts suspended, and the element would be silent.
        if (!element.paused && context.state === 'suspended') void context.resume()
      }
      for (const name of mediaEvents) element.addEventListener(name, sync)
      sync()
      input = node
      release = () => {
        for (const name of mediaEvents) element.removeEventListener(name, sync)
        setElementPlaying(false)
      }
    } else if ('context' in source) {
      input = source
    } else {
      const context = new AudioContext()
      input = context.createMediaStreamSource(source)
      // Never to the speakers: a microphone played back would howl.
      release = () => void context.close()
    }
    const node = input.context.createAnalyser()
    node.fftSize = 2048
    input.connect(node)
    analyser.current = node
    return () => {
      analyser.current = null
      try {
        input.disconnect(node)
      } catch {
        // Already gone with its context.
      }
      release()
    }
  }, [source])

  React.useEffect(() => {
    if (analyser.current) analyser.current.smoothingTimeConstant = smoothing
  })

  useCanvas(
    canvas,
    ({ ctx, width, height, delta }) => {
      const node = playing ? analyser.current : null
      if (node && bins.current?.length !== node.fftSize) bins.current = new Uint8Array(node.fftSize)
      const data = bins.current
      let levels: number[] = Array(barCount).fill(0)
      if (node && data && variant !== 'line') {
        node.getByteFrequencyData(data)
        levels = bands(data.subarray(0, node.frequencyBinCount), barCount)
      }
      const css = getComputedStyle(ctx.canvas)
      const a = css.getPropertyValue('--visualizer-a').trim() || 'currentColor'
      const b = css.getPropertyValue('--visualizer-b').trim() || a
      const fill = ctx.createLinearGradient(0, height, 0, 0)
      fill.addColorStop(0, a)
      fill.addColorStop(1, b)
      ctx.clearRect(0, 0, width, height)
      ctx.fillStyle = fill
      ctx.strokeStyle = fill
      const column = width / barCount

      if (variant === 'bars') {
        const gap = Math.max(1, column * 0.25)
        const w = column - gap
        const radius = Math.min(w / 2, 3)
        if (peaks.current.length !== barCount) peaks.current = Array(barCount).fill(0)
        ctx.beginPath()
        levels.forEach((level, i) => {
          const x = i * column + gap / 2
          const h = Math.max(2, level * (height - 4))
          ctx.roundRect(x, height - h, w, h, [radius, radius, 0, 0])
          // The cap holds the loudest recent level and drops at a steady pace when the bar falls.
          const peak = Math.max(level, (peaks.current[i] ?? 0) - delta / 1500)
          peaks.current[i] = peak
          if (peak > 0.02) ctx.rect(x, height - peak * (height - 4) - 4, w, 2)
        })
        ctx.fill()
      } else if (variant === 'wave') {
        const mid = height / 2
        const step = width / Math.max(1, barCount - 1)
        const edge = (sign: number) =>
          levels.map((level, i): [number, number] => [i * step, mid - sign * level * mid * 0.92])
        const mirrored = ctx.createLinearGradient(0, 0, 0, height)
        mirrored.addColorStop(0, b)
        mirrored.addColorStop(0.5, a)
        mirrored.addColorStop(1, b)
        ctx.fillStyle = mirrored
        ctx.beginPath()
        ctx.moveTo(0, mid)
        curve(ctx, edge(1))
        curve(ctx, edge(-1).reverse())
        ctx.closePath()
        ctx.fill()
        // A hairline through the middle keeps silence visible.
        ctx.fillRect(0, mid - 0.5, width, 1)
      } else if (variant === 'line') {
        const across = ctx.createLinearGradient(0, 0, width, 0)
        across.addColorStop(0, a)
        across.addColorStop(1, b)
        ctx.strokeStyle = across
        ctx.lineWidth = 2
        ctx.lineJoin = 'round'
        ctx.beginPath()
        if (node && data) {
          node.getByteTimeDomainData(data)
          for (let i = 0; i < data.length; i++) {
            const x = (i / (data.length - 1)) * width
            const y = ((data[i] ?? 128) / 255) * height
            if (i === 0) ctx.moveTo(x, y)
            else ctx.lineTo(x, y)
          }
        } else {
          ctx.moveTo(0, height / 2)
          ctx.lineTo(width, height / 2)
        }
        ctx.stroke()
      } else if (variant === 'radial') {
        const cx = width / 2
        const cy = height / 2
        const size = Math.min(width, height)
        const inner = size * 0.25
        const thickness = Math.max(1.5, ((Math.PI * 2 * inner) / barCount) * 0.5)
        const room = size / 2 - inner - thickness
        const outward = ctx.createRadialGradient(cx, cy, inner, cx, cy, size / 2)
        outward.addColorStop(0, a)
        outward.addColorStop(1, b)
        ctx.strokeStyle = outward
        ctx.lineWidth = thickness
        ctx.lineCap = 'round'
        ctx.beginPath()
        levels.forEach((level, i) => {
          const angle = (i / barCount) * Math.PI * 2 - Math.PI / 2
          const cos = Math.cos(angle)
          const sin = Math.sin(angle)
          const length = Math.max(1, level * room)
          ctx.moveTo(cx + cos * inner, cy + sin * inner)
          ctx.lineTo(cx + cos * (inner + length), cy + sin * (inner + length))
        })
        ctx.stroke()
      } else {
        const dot = Math.max(2, Math.min(column * 0.6, 8))
        const rows = Math.max(1, Math.floor(height / (dot * 1.6)))
        const row = height / rows
        const lit = new Path2D()
        const dim = new Path2D()
        levels.forEach((level, i) => {
          const x = (i + 0.5) * column
          const on = Math.round(level * rows)
          for (let r = 0; r < rows; r++) {
            const y = height - (r + 0.5) * row
            const path = r < on ? lit : dim
            path.moveTo(x + dot / 2, y)
            path.arc(x, y, dot / 2, 0, Math.PI * 2)
          }
        })
        ctx.globalAlpha = 0.15
        ctx.fill(dim)
        ctx.globalAlpha = 1
        ctx.fill(lit)
      }
      if (!node) peaks.current = []
    },
    { animate: playing && !reduced, version: `${variant}${barCount}` },
  )

  // Reduced motion: a single level, updated a few times a second, with no bouncing.
  React.useEffect(() => {
    const bar = meter.current
    if (!reduced || !bar) return
    bar.style.width = '0%'
    if (!playing) return
    let level = 0
    const timer = window.setInterval(() => {
      const node = analyser.current
      if (!node) return
      const data = new Uint8Array(node.fftSize)
      node.getByteTimeDomainData(data)
      let peak = 0
      for (const v of data) peak = Math.max(peak, Math.abs(v - 128) / 128)
      // Eased toward the latest peak, so beats nudge the meter instead of kicking it.
      level += (Math.min(1, peak * 1.6) - level) * 0.4
      bar.style.width = `${level * 100}%`
    }, 250)
    return () => window.clearInterval(timer)
  }, [reduced, playing])

  return (
    <div
      role="img"
      aria-label={labels.visualizer}
      data-slot="audio-visualizer"
      data-variant={variant}
      data-playing={playing ? '' : undefined}
      className={cn(
        'relative isolate h-32 w-full [container-type:size]',
        '[--visualizer-a:var(--primary)] [--visualizer-b:var(--chart-2)]',
        className,
      )}
      {...props}
    >
      {reduced ? (
        <div
          data-slot="audio-visualizer-meter"
          className="absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 overflow-hidden rounded-full bg-muted"
        >
          <div ref={meter} className="h-full w-0 rounded-full bg-(--visualizer-a)" />
        </div>
      ) : (
        <canvas ref={canvas} className="absolute inset-0 size-full" />
      )}
      {children && (
        <div
          data-slot="audio-visualizer-center"
          className="absolute top-1/2 left-1/2 flex size-[46cqmin] -translate-x-1/2 -translate-y-1/2 items-center justify-center overflow-hidden rounded-full"
        >
          {children}
        </div>
      )}
    </div>
  )
}

export { AudioVisualizer }
