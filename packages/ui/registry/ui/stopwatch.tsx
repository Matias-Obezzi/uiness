'use client'

import * as React from 'react'
import { Button } from '@/components/ui/button'
import { KbdGroup } from '@/components/ui/kbd'
import { useLabels } from '@/lib/labels'
import { cn } from '@/lib/utils'

export interface StopwatchLabels {
  /** Names the time shown. */
  stopwatch: string
  start: string
  stop: string
  lap: string
  reset: string
  /** Caption and headers of the laps table. */
  laps: string
  split: string
  total: string
  fastest: string
  slowest: string
  /** Read out when a lap is taken. */
  lapTaken: (lap: number, split: string) => string
  /** Read out when it stops. */
  stoppedAt: (time: string) => string
}

export const defaultStopwatchLabels: StopwatchLabels = {
  stopwatch: 'Stopwatch',
  start: 'Start',
  stop: 'Stop',
  lap: 'Lap',
  reset: 'Reset',
  laps: 'Laps',
  split: 'Split',
  total: 'Total',
  fastest: 'Fastest',
  slowest: 'Slowest',
  lapTaken: (lap: number, split: string) => `Lap ${lap}: ${split}`,
  stoppedAt: (time: string) => `Stopped at ${time}`,
}

/** Milliseconds as "1:05.42", with hours in front past an hour. */
export function formatElapsed(ms: number): string {
  const cs = Math.floor(ms / 10)
  const h = Math.floor(cs / 360_000)
  const m = Math.floor((cs % 360_000) / 6000)
  const s = String(Math.floor((cs % 6000) / 100)).padStart(2, '0')
  const c = String(cs % 100).padStart(2, '0')
  return h ? `${h}:${String(m).padStart(2, '0')}:${s}.${c}` : `${m}:${s}.${c}`
}

export interface StopwatchProps extends Omit<React.ComponentProps<'div'>, 'children'> {
  labels?: Partial<StopwatchLabels>
}

/**
 * Start, stop, lap and reset, with centiseconds. Laps list their split and the running total,
 * with the fastest and slowest marked. While focus is inside, Space starts and stops, L takes a
 * lap and R resets. Time comes from the clock, so a tab in the background loses nothing.
 */
function Stopwatch({ labels: labelsProp, className, onKeyDown, ...props }: StopwatchProps) {
  const labels = useLabels('stopwatch', defaultStopwatchLabels, labelsProp)
  const [elapsed, setElapsed] = React.useState(0)
  const [running, setRunning] = React.useState(false)
  // The total at each lap, oldest first.
  const [laps, setLaps] = React.useState<number[]>([])
  const [spoken, setSpoken] = React.useState('')
  // What the clock read when the current run started, minus the time already on the watch.
  const startRef = React.useRef(0)

  React.useEffect(() => {
    if (!running) return
    const id = setInterval(() => setElapsed(Date.now() - startRef.current), 30)
    return () => clearInterval(id)
  }, [running])

  const toggle = () => {
    if (running) {
      const total = Date.now() - startRef.current
      setElapsed(total)
      setSpoken(labels.stoppedAt(formatElapsed(total)))
    } else {
      startRef.current = Date.now() - elapsed
      setSpoken('')
    }
    setRunning(!running)
  }
  const lap = () => {
    if (!running) return
    const total = Date.now() - startRef.current
    setElapsed(total)
    setLaps([...laps, total])
    setSpoken(labels.lapTaken(laps.length + 1, formatElapsed(total - (laps.at(-1) ?? 0))))
  }
  const reset = () => {
    setRunning(false)
    setElapsed(0)
    setLaps([])
    setSpoken('')
  }

  const splits = laps.map((total, i) => total - (laps[i - 1] ?? 0))
  const marked = splits.length > 1
  const fastest = marked ? splits.indexOf(Math.min(...splits)) : -1
  const slowest = marked ? splits.indexOf(Math.max(...splits)) : -1

  return (
    // biome-ignore lint/a11y/useSemanticElements: a fieldset would bring its own box model
    <div
      data-slot="stopwatch"
      data-state={running ? 'running' : 'stopped'}
      role="group"
      aria-label={labels.stopwatch}
      // Clicking anywhere on it focuses it, so the shortcuts work right away.
      tabIndex={-1}
      onKeyDown={(event) => {
        onKeyDown?.(event)
        if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return
        const key = event.key.toLowerCase()
        const action = key === ' ' ? toggle : key === 'l' ? lap : key === 'r' ? reset : null
        if (!action) return
        // Also stops Space from clicking the focused button a second time.
        event.preventDefault()
        action()
      }}
      className={cn('flex w-full max-w-sm flex-col items-center gap-4 outline-none', className)}
      {...props}
    >
      <span
        data-slot="stopwatch-value"
        role="timer"
        aria-label={labels.stopwatch}
        className="font-semibold text-5xl tabular-nums"
      >
        {formatElapsed(elapsed)}
      </span>
      <span aria-live="polite" className="sr-only">
        {spoken}
      </span>
      <div className="flex flex-wrap justify-center gap-2">
        <Button type="button" onClick={toggle} aria-keyshortcuts="Space" className="min-w-28">
          {running ? labels.stop : labels.start}
          <KbdGroup keys="space" aria-hidden="true" className="opacity-80" />
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={lap}
          // aria-disabled, not disabled: a disabled button drops focus, and the shortcuts with it.
          aria-disabled={!running}
          aria-keyshortcuts="L"
        >
          {labels.lap}
          <KbdGroup keys="l" aria-hidden="true" />
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={reset}
          aria-disabled={!elapsed}
          aria-keyshortcuts="R"
        >
          {labels.reset}
          <KbdGroup keys="r" aria-hidden="true" />
        </Button>
      </div>
      {laps.length > 0 && (
        <table className="w-full text-sm tabular-nums">
          <caption className="sr-only">{labels.laps}</caption>
          <thead className="text-muted-foreground text-xs">
            <tr className="border-b">
              <th scope="col" className="py-1.5 text-left font-medium">
                {labels.lap}
              </th>
              <th scope="col" className="py-1.5 text-right font-medium">
                {labels.split}
              </th>
              <th scope="col" className="py-1.5 text-right font-medium">
                {labels.total}
              </th>
            </tr>
          </thead>
          <tbody>
            {laps
              .map((total, i) => ({ total, i }))
              .reverse()
              .map(({ total, i }) => (
                <tr
                  // Laps are only ever appended, so the number is a stable key.
                  key={i}
                  data-slot="stopwatch-lap"
                  data-mark={i === fastest ? 'fastest' : i === slowest ? 'slowest' : undefined}
                  className={cn(
                    'border-b last:border-0',
                    i === fastest && 'text-emerald-700 dark:text-emerald-400',
                    i === slowest && 'text-rose-700 dark:text-rose-400',
                  )}
                >
                  <th scope="row" className="py-1.5 text-left font-normal">
                    {i + 1}
                    {(i === fastest || i === slowest) && (
                      <span className="ml-2 rounded-sm bg-current/10 px-1 py-0.5 text-xs">
                        {i === fastest ? labels.fastest : labels.slowest}
                      </span>
                    )}
                  </th>
                  <td className="py-1.5 text-right">{formatElapsed(splits[i] ?? 0)}</td>
                  <td className="py-1.5 text-right text-muted-foreground">
                    {formatElapsed(total)}
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      )}
    </div>
  )
}

export { Stopwatch }
