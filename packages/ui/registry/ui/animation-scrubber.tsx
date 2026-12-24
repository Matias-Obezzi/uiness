'use client'

import { PauseIcon, PlayIcon } from 'lucide-react'
import * as React from 'react'
import { useLabels } from '@/lib/labels'
import { cn } from '@/lib/utils'

export interface AnimationScrubberLabels {
  /** The control bar's name for screen readers. */
  controls: string
  play: string
  pause: string
  /** The group of speed buttons. */
  speed: string
  /** The slider that scrubs. */
  scrub: string
  /** Where the scrub is, for the slider. */
  position: (current: string, total: string) => string
}

export const defaultAnimationScrubberLabels: AnimationScrubberLabels = {
  controls: 'Animation controls',
  play: 'Play',
  pause: 'Pause',
  speed: 'Speed',
  scrub: 'Scrub',
  position: (current, total) => `${current} of ${total}`,
}

const RATES = [0.1, 0.25, 0.5, 1]

/** Where an animation ends, in ms; one iteration past its delay when it repeats forever. */
function end(a: Animation) {
  const t = a.effect?.getComputedTiming()
  if (!t) return 0
  const endTime = Number(t.endTime ?? 0)
  return Number.isFinite(endTime) ? endTime : Number(t.delay ?? 0) + Number(t.duration ?? 0)
}

const forever = (a: Animation) => !Number.isFinite(Number(a.effect?.getComputedTiming().endTime))
const done = (a: Animation) => !forever(a) && Number(a.currentTime ?? 0) >= end(a)
const seconds = (ms: number) => `${(ms / 1000).toFixed(2)}s`

export interface AnimationScrubberProps extends React.ComponentProps<'div'> {
  labels?: Partial<AnimationScrubberLabels>
}

/**
 * Wraps anything animated and floats a small bar over it to pause, play, slow down and scrub
 * every CSS animation, transition and Web Animation inside. Scrubbing sets each animation's
 * `currentTime`, so all of them line up from their own start; one that repeats forever scrubs
 * through one iteration. Animations that start later are picked up as they start. Letting go of
 * the slider carries on playing if it was playing.
 */
function AnimationScrubber({
  labels: labelsProp,
  className,
  children,
  ...props
}: AnimationScrubberProps) {
  const labels = useLabels('animation-scrubber', defaultAnimationScrubberLabels, labelsProp)
  const content = React.useRef<HTMLDivElement>(null)
  const list = React.useRef<Animation[]>([])
  const [paused, setPaused] = React.useState(false)
  const [rate, setRate] = React.useState(1)
  const [length, setLength] = React.useState(0)
  const [position, setPosition] = React.useState(0)
  const scrub = React.useRef<{ resume: boolean } | null>(null)
  const state = React.useRef({ paused, rate })
  React.useLayoutEffect(() => {
    state.current = { paused, rate }
  })

  // Reads every animation inside afresh and gives the new ones the bar's speed and pause.
  const collect = React.useCallback(() => {
    const el = content.current
    const all =
      el && typeof el.getAnimations === 'function' ? el.getAnimations({ subtree: true }) : []
    for (const a of all) {
      if (a.playbackRate !== state.current.rate) a.playbackRate = state.current.rate
      if (state.current.paused && a.playState === 'running') a.pause()
    }
    list.current = all
    setLength(Math.max(0, ...all.map(end)))
    return all
  }, [])

  React.useEffect(() => {
    const el = content.current
    if (!el) return
    let frame = 0
    const later = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(collect)
    }
    const events = ['animationstart', 'transitionrun']
    for (const name of events) el.addEventListener(name, later)
    // Web Animations fire no event; most start along with a change to the DOM.
    const observer = new MutationObserver(later)
    observer.observe(el, { subtree: true, childList: true, attributes: true })
    collect()
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      for (const name of events) el.removeEventListener(name, later)
    }
  }, [collect])

  // While playing the thumb follows the longest animation.
  React.useEffect(() => {
    if (paused || !length) return
    let frame = 0
    const tick = () => {
      const lead = list.current.reduce<Animation | null>(
        (a, b) => (a && end(a) >= end(b) ? a : b),
        null,
      )
      if (lead) {
        const t = Number(lead.currentTime ?? 0)
        setPosition(forever(lead) ? t % length : Math.min(t, length))
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [paused, length])

  const play = () => {
    const all = collect()
    // At the end, play starts over.
    if (all.length && all.every(done)) for (const a of all) a.currentTime = 0
    for (const a of all) if (!done(a)) a.play()
    setPaused(false)
  }
  const pause = () => {
    for (const a of collect()) a.pause()
    setPaused(true)
  }
  const seek = (ms: number) => {
    const to = Math.min(Math.max(0, ms), length)
    for (const a of collect()) a.currentTime = to
    setPosition(to)
  }
  const startScrub = () => {
    if (scrub.current) return
    scrub.current = { resume: !paused }
    pause()
  }
  const endScrub = () => {
    const s = scrub.current
    scrub.current = null
    if (s?.resume) play()
  }
  const msAt = (e: React.PointerEvent<HTMLElement>) => {
    const box = e.currentTarget.getBoundingClientRect()
    return ((e.clientX - box.left) / (box.width || 1)) * length
  }
  const share = `${length ? (position / length) * 100 : 0}%`

  const control =
    'relative pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))] inline-flex h-7 min-w-7 shrink-0 items-center justify-center rounded-full outline-none transition-colors hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50'

  return (
    <div data-slot="animation-scrubber" className={cn('@container relative', className)} {...props}>
      <div ref={content}>{children}</div>
      {/* biome-ignore lint/a11y/useSemanticElements: a fieldset would bring its own box model */}
      <div
        role="group"
        aria-label={labels.controls}
        data-slot="animation-scrubber-bar"
        className="absolute bottom-3 left-1/2 z-50 flex w-[min(calc(100%-1.5rem),26rem)] -translate-x-1/2 items-center gap-1.5 rounded-full border bg-background/90 p-1 text-foreground text-xs shadow-lg backdrop-blur"
      >
        <button
          type="button"
          aria-label={paused ? labels.play : labels.pause}
          onClick={paused ? play : pause}
          className={cn(control, 'bg-primary text-primary-foreground hover:bg-primary/90')}
        >
          {paused ? (
            <PlayIcon className="size-3.5 translate-x-px fill-current" />
          ) : (
            <PauseIcon className="size-3.5 fill-current" />
          )}
        </button>
        <div
          role="slider"
          tabIndex={0}
          data-slot="animation-scrubber-slider"
          aria-label={labels.scrub}
          aria-valuemin={0}
          aria-valuemax={Math.round(length)}
          aria-valuenow={Math.round(position)}
          aria-valuetext={labels.position(seconds(position), seconds(length))}
          aria-disabled={!length || undefined}
          className="group/scrub relative h-7 min-w-16 flex-1 cursor-pointer touch-none select-none rounded-full outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-disabled:pointer-events-none aria-disabled:opacity-50 pointer-coarse:h-11"
          onKeyDown={(e) => {
            const step = length / 20
            const to = {
              ArrowLeft: position - step,
              ArrowDown: position - step,
              ArrowRight: position + step,
              ArrowUp: position + step,
              Home: 0,
              End: length,
            }[e.key]
            if (e.key === ' ' || e.key === 'Enter') (paused ? play : pause)()
            else if (to !== undefined) {
              startScrub()
              seek(to)
            } else return
            e.preventDefault()
          }}
          // Holding an arrow scrubs; letting go resumes, like releasing the thumb.
          onKeyUp={endScrub}
          onBlur={endScrub}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture?.(e.pointerId)
            startScrub()
            seek(msAt(e))
          }}
          onPointerMove={(e) => {
            if (scrub.current) seek(msAt(e))
          }}
          onPointerUp={endScrub}
          onPointerCancel={endScrub}
        >
          <span className="absolute inset-x-1 top-1/2 h-1 -translate-y-1/2 rounded-full bg-muted">
            <span
              className="absolute inset-y-0 left-0 rounded-full bg-primary"
              style={{ width: share }}
            />
            <span
              className="absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border border-primary bg-background shadow-sm"
              style={{ left: share }}
            />
          </span>
        </div>
        <span className="hidden w-20 shrink-0 text-center text-muted-foreground tabular-nums @md:block">
          {seconds(position)} / {seconds(length)}
        </span>
        {/* biome-ignore lint/a11y/useSemanticElements: a fieldset would bring its own box model */}
        <div role="group" aria-label={labels.speed} className="flex shrink-0">
          {RATES.map((r) => (
            <button
              key={r}
              type="button"
              aria-pressed={rate === r}
              onClick={() => {
                setRate(r)
                for (const a of collect()) a.playbackRate = r
              }}
              className={cn(
                control,
                'px-1.5 font-medium tabular-nums aria-pressed:bg-accent aria-pressed:text-accent-foreground',
              )}
            >
              {r}×
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

export { AnimationScrubber }
