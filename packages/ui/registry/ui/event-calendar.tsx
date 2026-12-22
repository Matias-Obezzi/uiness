'use client'

import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import {
  addDays,
  addMonths,
  dateKey,
  isSameDay,
  isSameMonth,
  startOfDay,
  startOfMonth,
} from '@/components/ui/calendar'
import { SegmentedControl, SegmentedControlItem } from '@/components/ui/segmented-control'
import { useLabels, useLocale } from '@/lib/labels'
import { cn } from '@/lib/utils'

export interface CalendarEvent {
  id: string
  title: string
  start: Date
  end: Date
  /** Any CSS color. Default `var(--chart-1)`. */
  color?: string
}

export type EventCalendarView = 'month' | 'week'

export interface EventCalendarLabels {
  /** The button that jumps back to today. */
  today: string
  month: string
  week: string
  /** Name of the month and week switch. */
  view: string
  previousMonth: string
  nextMonth: string
  previousWeek: string
  nextWeek: string
  /** The button on a day with more events than fit. */
  more: (count: number) => string
}

export const defaultEventCalendarLabels: EventCalendarLabels = {
  today: 'Today',
  month: 'Month',
  week: 'Week',
  view: 'View',
  previousMonth: 'Previous month',
  nextMonth: 'Next month',
  previousWeek: 'Previous week',
  nextWeek: 'Next week',
  more: (count: number) => `+${count} more`,
}

export interface EventCalendarProps extends React.ComponentProps<'div'> {
  events: CalendarEvent[]
  /** The view shown. Controlled. */
  view?: EventCalendarView
  /** Default `month`. */
  defaultView?: EventCalendarView
  onViewChange?: (view: EventCalendarView) => void
  /** A day inside the month or week shown. Controlled. */
  date?: Date
  /** Default today. */
  defaultDate?: Date
  /** Called with a day of the new month or week, to load its events. */
  onDateChange?: (date: Date) => void
  /** BCP 47 locale for day and month names. Default the browser's. */
  locale?: string
  /** 0 Sunday to 6 Saturday. Default 0. */
  weekStartsOn?: 0 | 1 | 2 | 3 | 4 | 5 | 6
  /** The day marked as today. Default now. */
  today?: Date
  onEventClick?: (event: CalendarEvent) => void
  /** A day in the month view, or the start of an hour in the week view. */
  onSlotClick?: (date: Date) => void
  /** Words to use instead of the English ones. A `LabelsProvider` sets them for the whole app. */
  labels?: Partial<EventCalendarLabels>
}

const HOURS = Array.from({ length: 24 }, (_, h) => h)
// A day shows three chips; past that, two and a "+N more", so every cell keeps its height.
const MAX_CHIPS = 3

/** Same day, `days` later, at `hour`. */
const shift = (d: Date, days: number, hour = d.getHours()) =>
  new Date(d.getFullYear(), d.getMonth(), d.getDate() + days, hour)
const minuteOfDay = (d: Date) => d.getHours() * 60 + d.getMinutes()
const eventStyle = (e: CalendarEvent) =>
  ({ '--event-color': e.color ?? 'var(--chart-1)' }) as React.CSSProperties

/** Does the event touch this day? A zero-length event counts on the day it starts. */
const onDay = (e: CalendarEvent, day: Date) =>
  e.start.getTime() < addDays(day, 1).getTime() &&
  Math.max(e.end.getTime(), e.start.getTime() + 1) > day.getTime()

interface Placed {
  event: CalendarEvent
  from: number
  to: number
  column: number
  columns: number
}

/**
 * The events of one day in the week view, in minutes, with overlapping ones placed side by
 * side: each takes the first free column of its cluster, and shares the width with the rest
 * of that cluster.
 */
function layoutDay(events: CalendarEvent[], day: Date): Placed[] {
  const next = addDays(day, 1)
  const placed = events
    .filter((e) => onDay(e, day))
    .map((event) => {
      const from = event.start < day ? 0 : minuteOfDay(event.start)
      const to = event.end >= next ? 1440 : minuteOfDay(event.end)
      // Short events still get room for a line of text.
      return { event, from, to: Math.min(1440, Math.max(to, from + 20)), column: 0, columns: 1 }
    })
    .sort((a, b) => a.from - b.from || b.to - a.to)

  let cluster: Placed[] = []
  let ends: number[] = []
  let clusterEnd = -1
  const flush = () => {
    for (const p of cluster) p.columns = ends.length
    cluster = []
    ends = []
  }
  for (const p of placed) {
    if (p.from >= clusterEnd) flush()
    let column = ends.findIndex((end) => end <= p.from)
    if (column === -1) column = ends.length
    ends[column] = p.to
    p.column = column
    cluster.push(p)
    clusterEnd = Math.max(clusterEnd, p.to)
  }
  flush()
  return placed
}

/**
 * A scheduling calendar with a month and a week view. Events show as chips on the days of the
 * month, or as blocks placed by time in the week, side by side when they overlap. Arrow keys
 * move between days, or hours in the week view; Page Up and Down change the month or week.
 */
function EventCalendar({
  events,
  view: viewProp,
  defaultView = 'month',
  onViewChange,
  date: dateProp,
  defaultDate,
  onDateChange,
  locale: localeProp,
  weekStartsOn = 0,
  today: todayProp,
  onEventClick,
  onSlotClick,
  labels: labelsProp,
  className,
  onKeyDown,
  ...props
}: EventCalendarProps) {
  const labels = useLabels('event-calendar', defaultEventCalendarLabels, labelsProp)
  const locale = useLocale(localeProp)
  const today = React.useMemo(() => startOfDay(todayProp ?? new Date()), [todayProp])

  const [uncontrolledView, setUncontrolledView] = React.useState(defaultView)
  const view = viewProp ?? uncontrolledView
  const setView = (next: EventCalendarView) => {
    if (!viewProp) setUncontrolledView(next)
    onViewChange?.(next)
  }

  const [uncontrolledDate, setUncontrolledDate] = React.useState(() =>
    startOfDay(defaultDate ?? today),
  )
  const date = dateProp ? startOfDay(dateProp) : uncontrolledDate
  const setDate = (next: Date) => {
    const d = startOfDay(next)
    if (!dateProp) setUncontrolledDate(d)
    onDateChange?.(d)
  }

  const fmt = React.useMemo(
    () => ({
      month: new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }),
      week: new Intl.DateTimeFormat(locale, { month: 'short', day: 'numeric', year: 'numeric' }),
      weekday: new Intl.DateTimeFormat(locale, { weekday: 'short' }),
      longWeekday: new Intl.DateTimeFormat(locale, { weekday: 'long' }),
      day: new Intl.DateTimeFormat(locale, { dateStyle: 'full' }),
      slot: new Intl.DateTimeFormat(locale, { dateStyle: 'full', timeStyle: 'short' }),
      time: new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit' }),
      hour: new Intl.DateTimeFormat(locale, { hour: 'numeric' }),
      range: new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }),
    }),
    [locale],
  )
  const sorted = React.useMemo(
    () => [...events].sort((a, b) => +a.start - +b.start || +b.end - +a.end),
    [events],
  )

  const column = (d: Date) => (d.getDay() - weekStartsOn + 7) % 7
  const monthStart = startOfMonth(date)
  const gridStart = addDays(
    view === 'week' ? date : monthStart,
    -column(view === 'week' ? date : monthStart),
  )
  const daysInMonth = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate()
  const weeks = view === 'week' ? 1 : Math.ceil((column(monthStart) + daysInMonth) / 7)
  const days = Array.from({ length: weeks * 7 }, (_, i) => addDays(gridStart, i))
  const inView = (d: Date) =>
    view === 'week' ? d >= gridStart && d < addDays(gridStart, 7) : isSameMonth(d, date)

  // The one cell in the tab order: the last focused, or today, or the first day shown.
  const [focusedState, setFocused] = React.useState(() => shift(date, 0, 8))
  const focused = inView(focusedState)
    ? focusedState
    : shift(
        inView(today) ? today : view === 'week' ? gridStart : monthStart,
        0,
        focusedState.getHours(),
      )
  const cellKey = (d: Date) => (view === 'week' ? `${dateKey(d)}T${d.getHours()}` : dateKey(d))
  const pendingFocus = React.useRef(false)
  const rootRef = React.useRef<HTMLDivElement>(null)
  const scrollRef = React.useRef<HTMLDivElement>(null)

  React.useEffect(() => {
    if (!pendingFocus.current) return
    pendingFocus.current = false
    rootRef.current?.querySelector<HTMLElement>(`[data-cell="${cellKey(focused)}"]`)?.focus()
  })

  // biome-ignore lint/correctness/useExhaustiveDependencies: the week opens on the working day, not at midnight
  React.useEffect(() => {
    const el = scrollRef.current
    if (el) el.scrollTop = (el.scrollHeight / 24) * 7
  }, [view])

  const moveFocus = (next: Date) => {
    if (!inView(next)) setDate(next)
    pendingFocus.current = true
    setFocused(next)
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(e)
    if (e.defaultPrevented || !(e.target as HTMLElement).dataset.cell) return
    const f = focused
    const h = f.getHours()
    const week = view === 'week'
    const map: Record<string, Date | undefined> = {
      ArrowLeft: shift(f, -1),
      ArrowRight: shift(f, 1),
      ArrowUp: week ? shift(f, 0, Math.max(0, h - 1)) : shift(f, -7),
      ArrowDown: week ? shift(f, 0, Math.min(23, h + 1)) : shift(f, 7),
      Home: shift(f, -column(f)),
      End: shift(f, 6 - column(f)),
      PageUp: week ? shift(f, -7) : new Date(f.getFullYear(), f.getMonth() - 1, f.getDate(), h),
      PageDown: week ? shift(f, 7) : new Date(f.getFullYear(), f.getMonth() + 1, f.getDate(), h),
    }
    const next = map[e.key]
    if (next) {
      e.preventDefault()
      moveFocus(next)
    }
  }

  const eventLabel = (e: CalendarEvent) => `${e.title}, ${fmt.range.formatRange(e.start, e.end)}`
  const eventFocus =
    'outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:z-20'

  const renderMonth = () => (
    <table
      // biome-ignore lint/a11y/noNoninteractiveElementToInteractiveRole: the ARIA grid pattern on a table, like the calendar
      role="grid"
      aria-label={fmt.month.format(date)}
      data-slot="event-calendar-month"
      className="w-full table-fixed border-separate border-spacing-0 overflow-hidden rounded-lg border"
    >
      <thead>
        <tr>
          {days.slice(0, 7).map((d) => (
            <th
              key={d.getDay()}
              scope="col"
              abbr={fmt.longWeekday.format(d)}
              className="py-2 font-normal text-muted-foreground text-xs"
            >
              {fmt.weekday.format(d)}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {Array.from({ length: weeks }, (_, r) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: weeks are positional
          <tr key={r}>
            {days.slice(r * 7, r * 7 + 7).map((d, c) => {
              const dayEvents = sorted.filter((e) => onDay(e, d))
              const shown = dayEvents.length > MAX_CHIPS ? MAX_CHIPS - 1 : dayEvents.length
              const active = isSameDay(d, focused)
              const isToday = isSameDay(d, today)
              return (
                <td
                  key={dateKey(d)}
                  data-today={isToday ? '' : undefined}
                  data-outside={isSameMonth(d, date) ? undefined : ''}
                  className={cn(
                    'relative h-28 border-t p-1 align-top',
                    c > 0 && 'border-l',
                    'data-[outside]:bg-muted/40 data-[outside]:text-muted-foreground',
                  )}
                >
                  {/* The whole cell is the day's button; its chips sit on top of it. */}
                  <button
                    type="button"
                    data-cell={cellKey(d)}
                    aria-label={fmt.day.format(d)}
                    aria-current={isToday ? 'date' : undefined}
                    tabIndex={active ? 0 : -1}
                    onClick={() => onSlotClick?.(d)}
                    onFocus={() => setFocused(shift(d, 0, focused.getHours()))}
                    className="absolute inset-0 outline-none transition-colors hover:bg-accent/50 focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-inset"
                  />
                  <span
                    aria-hidden
                    className={cn(
                      'pointer-events-none relative inline-flex size-6 items-center justify-center rounded-full text-xs tabular-nums',
                      isToday && 'bg-primary font-semibold text-primary-foreground',
                    )}
                  >
                    {d.getDate()}
                  </span>
                  {/* Narrow days drop the start time, so the title has the room. */}
                  <div className="@container pointer-events-none relative mt-0.5 grid gap-0.5">
                    {dayEvents.slice(0, shown).map((e) => (
                      <button
                        key={e.id}
                        type="button"
                        tabIndex={active ? 0 : -1}
                        aria-label={eventLabel(e)}
                        onClick={() => onEventClick?.(e)}
                        style={eventStyle(e)}
                        className={cn(
                          'pointer-events-auto flex min-w-0 items-center gap-1 rounded-sm bg-(--event-color)/15 px-1.5 py-0.5 text-left text-foreground text-xs transition-colors hover:bg-(--event-color)/25 pointer-coarse:py-1',
                          eventFocus,
                        )}
                      >
                        <span
                          aria-hidden
                          className="size-1.5 shrink-0 rounded-full bg-(--event-color)"
                        />
                        {isSameDay(e.start, d) && (
                          <span className="hidden shrink-0 text-muted-foreground tabular-nums @[8rem]:inline">
                            {fmt.time.format(e.start)}
                          </span>
                        )}
                        <span className="truncate">{e.title}</span>
                      </button>
                    ))}
                    {dayEvents.length > shown && (
                      <button
                        type="button"
                        tabIndex={active ? 0 : -1}
                        onClick={() => {
                          setDate(d)
                          setFocused(shift(d, 0, focused.getHours()))
                          setView('week')
                        }}
                        className={cn(
                          'pointer-events-auto rounded-sm px-1.5 py-0.5 text-left font-medium text-muted-foreground text-xs hover:bg-accent hover:text-foreground pointer-coarse:py-1',
                          eventFocus,
                        )}
                      >
                        {labels.more(dayEvents.length - shown)}
                      </button>
                    )}
                  </div>
                </td>
              )
            })}
          </tr>
        ))}
      </tbody>
    </table>
  )

  const renderWeek = () => (
    <div data-slot="event-calendar-week" className="overflow-hidden rounded-lg border">
      <div className="flex overflow-hidden border-b [scrollbar-gutter:stable]">
        <div className="w-14 shrink-0" />
        {days.map((d) => (
          <div
            key={dateKey(d)}
            className="flex min-w-0 flex-1 flex-col items-center gap-0.5 border-l py-2 text-xs"
          >
            <span className="text-muted-foreground">{fmt.weekday.format(d)}</span>
            <span
              className={cn(
                'inline-flex size-7 items-center justify-center rounded-full font-medium text-sm tabular-nums',
                isSameDay(d, today) && 'bg-primary text-primary-foreground',
              )}
            >
              {d.getDate()}
            </span>
          </div>
        ))}
      </div>
      <div ref={scrollRef} className="max-h-[36rem] overflow-y-auto [scrollbar-gutter:stable]">
        <div className="flex">
          <div aria-hidden className="w-14 shrink-0">
            {HOURS.map((h) => (
              <div key={h} className="h-12 pr-2 text-right text-muted-foreground text-xs">
                <span className="relative -top-2">
                  {h > 0 && fmt.hour.format(new Date(2024, 0, 1, h))}
                </span>
              </div>
            ))}
          </div>
          {days.map((d) => (
            <div
              key={dateKey(d)}
              className={cn(
                'relative min-w-0 flex-1 border-l',
                isSameDay(d, today) && 'bg-accent/30',
              )}
            >
              {HOURS.map((h) => {
                const slot = shift(d, 0, h)
                return (
                  <button
                    key={h}
                    type="button"
                    data-cell={cellKey(slot)}
                    aria-label={fmt.slot.format(slot)}
                    tabIndex={+slot === +focused ? 0 : -1}
                    onClick={() => onSlotClick?.(slot)}
                    onFocus={() => setFocused(slot)}
                    className="block h-12 w-full border-b outline-none transition-colors last:border-b-0 hover:bg-accent/50 focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-inset"
                  />
                )
              })}
              {layoutDay(sorted, d).map(({ event: e, from, to, column: col, columns }) => (
                <button
                  key={e.id}
                  type="button"
                  data-slot="event-calendar-event"
                  tabIndex={isSameDay(d, focused) ? 0 : -1}
                  aria-label={eventLabel(e)}
                  onClick={() => onEventClick?.(e)}
                  className={cn(
                    'absolute flex flex-col overflow-hidden rounded-md border-(--event-color) border-l-2 bg-(--event-color)/15 px-1.5 py-1 text-left text-foreground text-xs leading-tight transition-colors hover:bg-(--event-color)/25',
                    eventFocus,
                  )}
                  style={{
                    ...eventStyle(e),
                    top: `${(from / 1440) * 100}%`,
                    height: `${((to - from) / 1440) * 100}%`,
                    left: `calc(${(col / columns) * 100}% + 1px)`,
                    width: `calc(${100 / columns}% - 3px)`,
                  }}
                >
                  <span className="truncate font-medium">{e.title}</span>
                  {to - from >= 45 && (
                    <span className="truncate text-muted-foreground tabular-nums">
                      {fmt.time.format(e.start)}
                    </span>
                  )}
                </button>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  )

  const week = view === 'week'
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: the grid handles keys for its day and hour buttons
    <div
      ref={rootRef}
      data-slot="event-calendar"
      data-view={view}
      className={cn('flex min-w-0 flex-col gap-3', className)}
      onKeyDown={handleKeyDown}
      {...props}
    >
      <div data-slot="event-calendar-header" className="flex flex-wrap items-center gap-2">
        <Button variant="outline" size="sm" onClick={() => setDate(today)}>
          {labels.today}
        </Button>
        <div className="flex items-center">
          <Button
            variant="ghost"
            size="icon"
            className="size-8"
            aria-label={week ? labels.previousWeek : labels.previousMonth}
            onClick={() => setDate(week ? addDays(date, -7) : addMonths(date, -1))}
          >
            <ChevronLeftIcon />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="size-8"
            aria-label={week ? labels.nextWeek : labels.nextMonth}
            onClick={() => setDate(week ? addDays(date, 7) : addMonths(date, 1))}
          >
            <ChevronRightIcon />
          </Button>
        </div>
        <div aria-live="polite" data-slot="event-calendar-title" className="font-semibold">
          {week ? fmt.week.formatRange(gridStart, addDays(gridStart, 6)) : fmt.month.format(date)}
        </div>
        <SegmentedControl
          aria-label={labels.view}
          size="sm"
          value={view}
          onValueChange={(v) => setView(v as EventCalendarView)}
          className="ml-auto"
        >
          <SegmentedControlItem value="month">{labels.month}</SegmentedControlItem>
          <SegmentedControlItem value="week">{labels.week}</SegmentedControlItem>
        </SegmentedControl>
      </div>
      {week ? renderWeek() : renderMonth()}
    </div>
  )
}

export { EventCalendar }
