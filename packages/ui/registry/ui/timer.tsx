'use client'

import { PauseIcon, PlayIcon, RotateCcwIcon } from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useLabels } from '@/lib/labels'
import { cn } from '@/lib/utils'

export interface TimerLabels {
  /** Names the countdown. */
  timer: string
  /** Names the field you type the time in. */
  duration: string
  start: string
  pause: string
  reset: string
  /** The chips that add time. */
  add: (minutes: number) => string
  /** Read out while it runs, every minute (every five past ten minutes) and at 30 and 10 seconds. */
  minutesLeft: (minutes: number) => string
  secondsLeft: (seconds: number) => string
  /** Read out and shown at zero. */
  done: string
}

export const defaultTimerLabels: TimerLabels = {
  timer: 'Timer',
  duration: 'Duration',
  start: 'Start',
  pause: 'Pause',
  reset: 'Reset',
  add: (minutes: number) => `+${minutes} min`,
  minutesLeft: (minutes: number) => (minutes === 1 ? '1 minute left' : `${minutes} minutes left`),
  secondsLeft: (seconds: number) => `${seconds} seconds left`,
  done: 'Time’s up',
}

/** "5" is five minutes, "1:30" a minute and a half, "1:00:00" an hour. Null when it is not a time. */
export function parseDuration(text: string): number | null {
  const parts = text.trim().split(':')
  if (parts.length > 3 || parts.some((p) => !/^\d+$/.test(p))) return null
  const [a = 0, b = 0, c = 0] = parts.map(Number)
  const seconds =
    parts.length === 1 ? a * 60 : parts.length === 2 ? a * 60 + b : a * 3600 + b * 60 + c
  return seconds > 0 ? seconds * 1000 : null
}

/** Milliseconds as "4:05", or "1:04:05" past an hour, rounded up so 0:00 means done. */
export function formatDuration(ms: number): string {
  const total = Math.ceil(ms / 1000)
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = String(total % 60).padStart(2, '0')
  return h ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`
}

/** The last moment worth saying out loud at or above `seconds` left. */
function milestone(seconds: number) {
  if (seconds <= 10) return 10
  if (seconds <= 30) return 30
  return Math.ceil(seconds / (seconds <= 600 ? 60 : 300)) * (seconds <= 600 ? 60 : 300)
}

export interface TimerProps extends Omit<React.ComponentProps<'div'>, 'children'> {
  /** Seconds it starts from. Default 300. */
  defaultDuration?: number
  /** Called once at zero: play a sound or vibrate here. */
  onComplete?: () => void
  labels?: Partial<TimerLabels>
}

const R = 45

/**
 * A countdown in a ring that drains. Type a time or add minutes with the chips, then start,
 * pause and reset. It counts from the clock, not from ticks, so a tab in the background still
 * ends on time. Screen readers hear how much is left at sensible moments, not every second.
 */
function Timer({
  defaultDuration = 300,
  onComplete,
  labels: labelsProp,
  className,
  ...props
}: TimerProps) {
  const labels = useLabels('timer', defaultTimerLabels, labelsProp)
  const [duration, setDuration] = React.useState(defaultDuration * 1000)
  const [left, setLeft] = React.useState(defaultDuration * 1000)
  const [running, setRunning] = React.useState(false)
  const [spoken, setSpoken] = React.useState('')
  const [draft, setDraft] = React.useState<string | null>(null)
  // When it reaches zero, as a timestamp; only read while running.
  const endRef = React.useRef(0)
  // The latest callback and words, read by the ticking interval without restarting it.
  const latest = React.useRef({ onComplete, labels })
  React.useLayoutEffect(() => {
    latest.current = { onComplete, labels }
  })

  React.useEffect(() => {
    if (!running) return
    let before = Math.ceil((endRef.current - Date.now()) / 1000)
    const tick = () => {
      const ms = Math.max(0, endRef.current - Date.now())
      const now = Math.ceil(ms / 1000)
      const { labels, onComplete } = latest.current
      setLeft(ms)
      if (ms === 0) {
        // Stop here rather than on the next render, so onComplete can never run twice.
        clearInterval(id)
        setRunning(false)
        setSpoken(labels.done)
        onComplete?.()
        return
      }
      // After a while in the background many moments pass at once: say only the latest.
      const mark = milestone(now)
      if (mark < before)
        setSpoken(mark >= 60 ? labels.minutesLeft(mark / 60) : labels.secondsLeft(mark))
      before = now
    }
    const id = setInterval(tick, 250)
    return () => clearInterval(id)
  }, [running])

  const set = (ms: number) => {
    setDuration(ms)
    setLeft(ms)
    endRef.current = Date.now() + ms
  }
  const add = (minutes: number) => {
    const ms = minutes * 60_000
    setDuration((d) => (left === 0 ? ms : d + ms))
    setLeft((l) => l + ms)
    endRef.current += ms
  }
  const toggle = () => {
    if (running) {
      setLeft(Math.max(0, endRef.current - Date.now()))
      setRunning(false)
    } else if (left > 0) {
      endRef.current = Date.now() + left
      setSpoken('')
      setRunning(true)
    }
  }
  const commit = () => {
    if (draft === null) return
    const ms = parseDuration(draft)
    if (ms) set(ms)
    setDraft(null)
  }

  const done = left === 0
  const share = duration ? left / duration : 0

  return (
    <div
      data-slot="timer"
      data-state={done ? 'done' : running ? 'running' : 'paused'}
      className={cn('flex w-full max-w-xs flex-col items-center gap-4', className)}
      {...props}
    >
      <div className="relative w-full max-w-52">
        <svg viewBox="0 0 100 100" className="-rotate-90 block w-full" aria-hidden="true">
          <circle cx={50} cy={50} r={R} fill="none" strokeWidth={6} className="stroke-muted" />
          <circle
            data-slot="timer-ring"
            cx={50}
            cy={50}
            r={R}
            fill="none"
            strokeWidth={6}
            strokeLinecap="round"
            pathLength={1}
            strokeDasharray={1}
            strokeDashoffset={1 - share}
            className={cn(
              'transition-[stroke-dashoffset] duration-300 ease-linear motion-reduce:transition-none',
              share > 0 ? 'stroke-primary' : 'stroke-transparent',
            )}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span
            data-slot="timer-value"
            role="timer"
            aria-label={labels.timer}
            className="font-semibold text-4xl tabular-nums"
          >
            {formatDuration(left)}
          </span>
          {done && <span className="text-muted-foreground text-sm">{labels.done}</span>}
        </div>
      </div>
      <span aria-live="polite" className="sr-only">
        {spoken}
      </span>
      <div className="flex w-full items-center gap-2">
        <Input
          aria-label={labels.duration}
          inputMode="numeric"
          value={draft ?? formatDuration(duration)}
          onChange={(event) => setDraft(event.target.value)}
          onBlur={commit}
          onKeyDown={(event) => {
            if (event.key === 'Enter') commit()
            if (event.key === 'Escape') setDraft(null)
          }}
          aria-invalid={draft !== null && draft.trim() !== '' && !parseDuration(draft)}
          className="min-w-0 flex-1 tabular-nums"
        />
        {[1, 5].map((minutes) => (
          <Button
            key={minutes}
            type="button"
            variant="outline"
            size="sm"
            className="rounded-full"
            onClick={() => add(minutes)}
          >
            {labels.add(minutes)}
          </Button>
        ))}
      </div>
      <div className="flex gap-2">
        <Button type="button" onClick={toggle} aria-disabled={done} className="min-w-28">
          {running ? <PauseIcon aria-hidden="true" /> : <PlayIcon aria-hidden="true" />}
          {running ? labels.pause : labels.start}
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            setRunning(false)
            setSpoken('')
            set(duration)
          }}
        >
          <RotateCcwIcon aria-hidden="true" />
          {labels.reset}
        </Button>
      </div>
    </div>
  )
}

export { Timer }
