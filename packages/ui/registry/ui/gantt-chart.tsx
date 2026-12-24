'use client'

import * as React from 'react'
import { useLabels, useLocale } from '@/lib/labels'
import { cn } from '@/lib/utils'

export interface GanttTask {
  id: string
  name: string
  start: Date
  /** The last day of the task, included. */
  end: Date
  /** Done so far, 0 to 1. */
  progress?: number
  /** Ids of the tasks that have to finish first. */
  dependsOn?: string[]
  /** Any CSS color. Default `var(--chart-1)`. */
  color?: string
}

export interface GanttChartLabels {
  /** Name of the chart and caption of the table screen readers read. */
  chart: string
  task: string
  start: string
  end: string
  progress: string
  dependsOn: string
}

export const defaultGanttChartLabels: GanttChartLabels = {
  chart: 'Schedule',
  task: 'Task',
  start: 'Start',
  end: 'End',
  progress: 'Progress',
  dependsOn: 'Depends on',
}

export interface GanttChartProps extends React.ComponentProps<'section'> {
  tasks: GanttTask[]
  /** Where the today line goes. Default now. */
  today?: Date
  /** BCP 47 locale for dates and month names. Default the browser's. */
  locale?: string
  /** Words to use instead of the English ones. A `LabelsProvider` sets them for the whole app. */
  labels?: Partial<GanttChartLabels>
}

const DAY = 32 // px per day
const ROW = 40 // px per task
const BAR = 24 // px bar height, h-6
const NAME = 160 // px of the task name column
const GAP = 8 // px an arrow runs straight out of a bar before it turns

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate())
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)
// Rounded, so a daylight saving day of 23 or 25 hours still counts as one.
const daysBetween = (a: Date, b: Date) =>
  Math.round((startOfDay(b).getTime() - startOfDay(a).getTime()) / 864e5)

/**
 * Tasks as bars on a timeline of days, with their progress, arrows from each task to the ones
 * that wait for it, and a line on today. The task names stay put while the timeline scrolls
 * sideways. Screen readers get the same schedule as a table of dates.
 */
function GanttChart({
  tasks,
  today: todayProp,
  locale: localeProp,
  labels: labelsProp,
  className,
  ref,
  ...props
}: GanttChartProps) {
  const labels = useLabels('gantt-chart', defaultGanttChartLabels, labelsProp)
  const locale = useLocale(localeProp)
  const today = todayProp ?? new Date()
  const fmt = React.useMemo(
    () => ({
      date: new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }),
      month: new Intl.DateTimeFormat(locale, { month: 'short', year: 'numeric' }),
      percent: new Intl.NumberFormat(locale, { style: 'percent' }),
    }),
    [locale],
  )

  // A day of room on each side, for the arrows that leave the last bar.
  const times = tasks.flatMap((t) => [t.start.getTime(), t.end.getTime()])
  const first = addDays(new Date(times.length ? Math.min(...times) : today.getTime()), -1)
  const last = addDays(new Date(times.length ? Math.max(...times) : today.getTime()), 1)
  const dayCount = daysBetween(first, last) + 1
  const days = Array.from({ length: dayCount }, (_, i) => addDays(first, i))
  const width = dayCount * DAY

  const bars = new Map(
    tasks.map((t, row) => {
      const x = daysBetween(first, t.start) * DAY
      const w = Math.max(1, daysBetween(t.start, t.end) + 1) * DAY
      return [t.id, { x: x + 2, w: w - 4, y: row * ROW + ROW / 2 }]
    }),
  )

  // Finish to start, out of the right end of the first bar. With room before the next bar the
  // arrow turns into its left end; right after it, it drops onto its top; when the next one
  // starts before the first ends, it goes round between the rows.
  const arrows = tasks.flatMap((t) =>
    (t.dependsOn ?? []).flatMap((id) => {
      const from = bars.get(id)
      const to = bars.get(t.id)
      if (!from || !to) return []
      const x1 = from.x + from.w
      const { x: x2, y: y2 } = to
      const y1 = from.y
      const down = y2 >= y1 ? 1 : -1
      const key = `${id}-${t.id}`
      if (x2 - x1 >= 2 * GAP) {
        return [
          { key, path: `M${x1} ${y1}H${x1 + GAP}V${y2}H${x2}`, head: `M${x2} ${y2}l-5 -4v8z` },
        ]
      }
      if (x2 >= x1) {
        const x = x2 + GAP
        const edge = y2 - down * (BAR / 2)
        return [
          { key, path: `M${x1} ${y1}H${x}V${edge}`, head: `M${x} ${edge}l-4 ${-5 * down}h8z` },
        ]
      }
      const between = y2 - down * (ROW / 2)
      return [
        {
          key,
          path: `M${x1} ${y1}H${x1 + GAP}V${between}H${x2 - GAP}V${y2}H${x2}`,
          head: `M${x2} ${y2}l-5 -4v8z`,
        },
      ]
    }),
  )

  const todayX =
    (daysBetween(first, today) + (today.getHours() * 60 + today.getMinutes()) / 1440) * DAY
  const showToday = todayX >= 0 && todayX <= width
  const scroller = React.useRef<HTMLElement>(null)
  // `ref` is a plain prop in React 19: share the node with the caller instead of losing ours.
  const setRef = React.useCallback(
    (node: HTMLElement | null) => {
      scroller.current = node
      if (typeof ref === 'function') ref(node)
      else if (ref) ref.current = node
    },
    [ref],
  )
  const scrolled = React.useRef(false)
  const startX = showToday ? todayX : -1
  // Open with today in view, once: a long plan otherwise starts scrolled to its first day.
  React.useEffect(() => {
    const el = scroller.current
    if (!el || startX < 0 || scrolled.current) return
    scrolled.current = true
    const visible = el.clientWidth - NAME
    if (startX > el.scrollLeft + visible - DAY) el.scrollLeft = startX - visible / 3
  }, [startX])

  const months: { key: string; label: string; days: number }[] = []
  for (const d of days) {
    const key = `${d.getFullYear()}-${d.getMonth()}`
    const current = months[months.length - 1]
    if (current?.key === key) current.days++
    else months.push({ key, label: fmt.month.format(d), days: 1 })
  }
  const weekend = (d: Date) => d.getDay() === 0 || d.getDay() === 6
  const names = new Map(tasks.map((t) => [t.id, t.name]))

  return (
    <section
      data-slot="gantt-chart"
      ref={setRef}
      aria-label={labels.chart}
      // biome-ignore lint/a11y/noNoninteractiveTabindex: a region that scrolls has to be focusable, or the end of the timeline is out of reach by keyboard
      tabIndex={0}
      className={cn(
        'relative overflow-x-auto rounded-lg border text-xs outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50',
        className,
      )}
      {...props}
    >
      <table className="sr-only">
        <caption>{labels.chart}</caption>
        <thead>
          <tr>
            <th scope="col">{labels.task}</th>
            <th scope="col">{labels.start}</th>
            <th scope="col">{labels.end}</th>
            <th scope="col">{labels.progress}</th>
            <th scope="col">{labels.dependsOn}</th>
          </tr>
        </thead>
        <tbody>
          {tasks.map((t) => (
            <tr key={t.id}>
              <th scope="row">{t.name}</th>
              <td>{fmt.date.format(t.start)}</td>
              <td>{fmt.date.format(t.end)}</td>
              <td>{t.progress == null ? '' : fmt.percent.format(t.progress)}</td>
              <td>
                {(t.dependsOn ?? [])
                  .map((id) => names.get(id))
                  .filter(Boolean)
                  .join(', ')}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div aria-hidden className="relative" style={{ width: NAME + width }}>
        <div className="flex border-b">
          <div
            className="sticky left-0 z-20 flex shrink-0 items-end border-r bg-background px-3 pb-1.5 font-medium text-muted-foreground"
            style={{ width: NAME }}
          >
            {labels.task}
          </div>
          <div>
            <div className="flex h-6">
              {months.map((m) => (
                <div
                  key={m.key}
                  className="truncate border-l px-1.5 pt-1 font-medium first:border-l-0"
                  style={{ width: m.days * DAY }}
                >
                  {m.label}
                </div>
              ))}
            </div>
            <div className="flex h-6">
              {days.map((d) => (
                <div
                  key={d.getTime()}
                  className={cn(
                    'flex shrink-0 items-center justify-center text-muted-foreground tabular-nums',
                    weekend(d) && 'bg-muted/60',
                    daysBetween(d, today) === 0 && 'font-semibold text-primary',
                  )}
                  style={{ width: DAY }}
                >
                  {d.getDate()}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="relative">
          <div className="absolute inset-y-0 flex" style={{ left: NAME }}>
            {days.map((d) => (
              <div
                key={d.getTime()}
                className={cn(
                  'h-full shrink-0 border-border/50 border-l',
                  weekend(d) && 'bg-muted/60',
                )}
                style={{ width: DAY }}
              />
            ))}
          </div>
          {tasks.map((t) => {
            const bar = bars.get(t.id)
            if (!bar) return null
            const progress = t.progress == null ? null : Math.min(1, Math.max(0, t.progress))
            return (
              <div
                key={t.id}
                data-slot="gantt-chart-row"
                className="relative flex border-border/50 border-b last:border-b-0"
                style={{ height: ROW }}
              >
                <div
                  className="sticky left-0 z-20 flex shrink-0 items-center border-r bg-background px-3 font-medium text-sm"
                  style={{ width: NAME }}
                >
                  <span className="truncate">{t.name}</span>
                </div>
                <div className="relative shrink-0" style={{ width }}>
                  <div
                    data-slot="gantt-chart-bar"
                    title={`${t.name}: ${fmt.date.format(t.start)} – ${fmt.date.format(t.end)}`}
                    className="absolute top-1/2 h-6 -translate-y-1/2 overflow-hidden rounded-md bg-(--task-color)/25"
                    style={
                      {
                        left: bar.x,
                        width: bar.w,
                        '--task-color': t.color ?? 'var(--chart-1)',
                      } as React.CSSProperties
                    }
                  >
                    {progress != null && (
                      <div
                        className="h-full bg-(--task-color)"
                        style={{ width: `${progress * 100}%` }}
                      />
                    )}
                  </div>
                </div>
              </div>
            )
          })}
          <svg
            aria-hidden
            className="pointer-events-none absolute top-0 z-10 overflow-visible"
            style={{ left: NAME }}
            width={width}
            height={tasks.length * ROW}
          >
            <g
              data-slot="gantt-chart-arrows"
              className="fill-muted-foreground stroke-muted-foreground"
            >
              {arrows.map((a) => (
                <g key={a.key}>
                  <path d={a.path} fill="none" strokeWidth={1.5} strokeLinejoin="round" />
                  <path d={a.head} stroke="none" />
                </g>
              ))}
            </g>
            {showToday && (
              <line
                data-slot="gantt-chart-today"
                x1={todayX}
                x2={todayX}
                y1={0}
                y2={tasks.length * ROW}
                className="stroke-primary"
                strokeWidth={2}
              />
            )}
          </svg>
        </div>
      </div>
    </section>
  )
}

export { GanttChart }
