'use client'

import * as React from 'react'
import { noise2, useCanvas } from '@/hooks/use-canvas'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { useLabels } from '@/lib/labels'
import { cn } from '@/lib/utils'

export type VoiceOrbState = 'idle' | 'listening' | 'thinking' | 'speaking'

export interface VoiceOrbLabels {
  /** Read out as the orb's name, one per state. */
  idle: string
  listening: string
  thinking: string
  speaking: string
}

export const defaultVoiceOrbLabels: VoiceOrbLabels = {
  idle: 'Voice assistant, idle',
  listening: 'Voice assistant, listening',
  thinking: 'Voice assistant, thinking',
  speaking: 'Voice assistant, speaking',
}

/**
 * Loudness of the latest samples, 0 to 1: the peak of the waveform, boosted the way
 * `VoiceInput` does it, so the same voice moves both the same amount.
 */
function audioLevel(analyser: AnalyserNode, samples: Uint8Array<ArrayBuffer>): number {
  analyser.getByteTimeDomainData(samples)
  let peak = 0
  for (const v of samples) peak = Math.max(peak, Math.abs(v - 128) / 128)
  return Math.min(1, peak * 1.6)
}

/** An analyser on a microphone stream, while there is one. Closes the audio it opened. */
function useStreamAnalyser(stream: MediaStream | undefined) {
  const [analyser, setAnalyser] = React.useState<AnalyserNode | null>(null)
  React.useEffect(() => {
    if (!stream || typeof AudioContext === 'undefined') return
    const context = new AudioContext()
    const node = context.createAnalyser()
    node.fftSize = 512
    context.createMediaStreamSource(stream).connect(node)
    // eslint-disable-next-line react-hooks/set-state-in-effect -- publishes the node this effect created
    setAnalyser(node)
    return () => {
      setAnalyser(null)
      void context.close()
    }
  }, [stream])
  return analyser
}

export interface VoiceOrbProps extends Omit<React.ComponentProps<'div'>, 'children'> {
  /** What the agent is doing. Default `idle`. */
  state?: VoiceOrbState
  /** Loudness from 0 to 1, for listening and speaking. Ignored when `audio` is given. */
  level?: number
  /** A microphone stream or an analyser to read the loudness from, every frame. */
  audio?: MediaStream | AnalyserNode
  /** Words to use instead of the English ones. A `LabelsProvider` sets them for the whole app. */
  labels?: Partial<VoiceOrbLabels>
}

/**
 * A glowing orb for a voice agent. Idle it breathes; listening and speaking, its surface swells
 * and ripples with the loudness; thinking, it draws in to a ring that turns slowly. The colors
 * come from the theme's chart colors, set per state as `--orb-a` and `--orb-b`
 * so a class can change them. With reduced motion it is a still gradient that changes color with
 * the state.
 */
function VoiceOrb({
  state = 'idle',
  level = 0,
  audio,
  labels: labelsProp,
  className,
  ...props
}: VoiceOrbProps) {
  const labels = useLabels('voice-orb', defaultVoiceOrbLabels, labelsProp)
  const reduced = useReducedMotion()
  const canvas = React.useRef<HTMLCanvasElement>(null)
  const isStream = typeof MediaStream !== 'undefined' && audio instanceof MediaStream
  const streamAnalyser = useStreamAnalyser(isStream ? audio : undefined)
  const analyser = isStream ? streamAnalyser : ((audio as AnalyserNode | undefined) ?? null)
  const samples = React.useRef<Uint8Array<ArrayBuffer> | null>(null)
  // Eased values, so a jump in loudness or a change of state flows instead of snapping.
  const eased = React.useRef({ level: 0, ring: state === 'thinking' ? 1 : 0 })

  useCanvas(
    canvas,
    ({ ctx, width, height, time, delta }) => {
      let target = 0
      if (state === 'listening' || state === 'speaking') {
        if (analyser) {
          if (samples.current?.length !== analyser.fftSize)
            samples.current = new Uint8Array(analyser.fftSize)
          target = audioLevel(analyser, samples.current)
        } else target = Math.min(1, Math.max(0, level))
      }
      const e = eased.current
      const k = Math.min(1, delta / 80)
      e.level += (target - e.level) * k
      e.ring += ((state === 'thinking' ? 1 : 0) - e.ring) * Math.min(1, delta / 300)

      const css = getComputedStyle(ctx.canvas)
      const a = css.getPropertyValue('--orb-a').trim() || 'currentColor'
      const b = css.getPropertyValue('--orb-b').trim() || a
      const cx = width / 2
      const cy = height / 2
      // Room around the orb for its glow and for it to swell into.
      const base = Math.min(width, height) * 0.3
      ctx.clearRect(0, 0, width, height)

      // The blob: three wobbling layers, drawn in as it turns into the ring.
      const blob = 1 - e.ring
      if (blob > 0.01) {
        const r = base * (1 + e.level * 0.18) * (0.55 + 0.45 * blob)
        const wobble = 0.03 + e.level * 0.22
        const t = time / (state === 'idle' ? 2600 : 900)
        ctx.shadowColor = a
        // Kept well inside the canvas, so the glow fades out before its edges.
        ctx.shadowBlur = r * (0.25 + e.level * 0.2)
        for (let layer = 0; layer < 3; layer++) {
          const fill = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.35, 0, cx, cy, r * 1.2)
          fill.addColorStop(0, layer === 1 ? a : b)
          fill.addColorStop(1, layer === 1 ? b : a)
          ctx.fillStyle = fill
          ctx.globalAlpha = blob * (layer === 0 ? 1 : 0.55)
          ctx.beginPath()
          for (let i = 0; i <= 64; i++) {
            const angle = (i / 64) * Math.PI * 2
            const n = noise2(
              Math.cos(angle) * 1.4 + t + layer * 7,
              Math.sin(angle) * 1.4 - t * 0.7 + layer * 3,
            )
            const rr = r * (1 + wobble * n) * (layer === 0 ? 1 : 0.92)
            const x = cx + Math.cos(angle) * rr
            const y = cy + Math.sin(angle) * rr
            if (i === 0) ctx.moveTo(x, y)
            else ctx.lineTo(x, y)
          }
          ctx.closePath()
          ctx.fill()
          ctx.shadowBlur = 0
        }
      }

      // The ring: a comet of color chasing round, fading in as the blob draws in.
      if (e.ring > 0.01) {
        const angle = time / 700
        const stroke =
          typeof ctx.createConicGradient === 'function'
            ? ctx.createConicGradient(angle, cx, cy)
            : ctx.createLinearGradient(cx - base, cy, cx + base, cy)
        stroke.addColorStop(0, a)
        stroke.addColorStop(0.6, b)
        stroke.addColorStop(1, 'transparent')
        ctx.globalAlpha = e.ring
        ctx.strokeStyle = stroke
        ctx.lineWidth = base * 0.16
        ctx.lineCap = 'round'
        ctx.shadowColor = a
        ctx.shadowBlur = base * 0.25
        ctx.beginPath()
        ctx.arc(cx, cy, base * 0.85, 0, Math.PI * 2)
        ctx.stroke()
        ctx.shadowBlur = 0
      }
      ctx.globalAlpha = 1
    },
    { animate: !reduced },
  )

  return (
    <div
      role="img"
      aria-label={labels[state]}
      data-slot="voice-orb"
      data-state={state}
      className={cn(
        'relative isolate aspect-square size-32',
        '[--orb-a:var(--muted-foreground)] [--orb-b:var(--muted)]',
        'data-[state=listening]:[--orb-a:var(--chart-2)] data-[state=listening]:[--orb-b:var(--chart-1)]',
        'data-[state=thinking]:[--orb-a:var(--chart-4)] data-[state=thinking]:[--orb-b:var(--chart-1)]',
        'data-[state=speaking]:[--orb-a:var(--chart-1)] data-[state=speaking]:[--orb-b:var(--chart-4)]',
        className,
      )}
      {...props}
    >
      {reduced ? (
        <span
          data-slot="voice-orb-still"
          className="absolute inset-[20%] rounded-full bg-[radial-gradient(circle_at_35%_30%,var(--orb-b),var(--orb-a))] shadow-[0_0_2rem_var(--orb-a)]"
        />
      ) : (
        <canvas ref={canvas} className="absolute inset-0 size-full" />
      )}
    </div>
  )
}

export { VoiceOrb }
