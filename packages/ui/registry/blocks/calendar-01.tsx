'use client'

import { MapPinIcon, PlusIcon, Trash2Icon } from 'lucide-react'
import * as React from 'react'
import type { AvatarGroupItem } from '@/components/ui/avatar-group'
import { AvatarGroup } from '@/components/ui/avatar-group'
import { Button } from '@/components/ui/button'
import { addDays, Calendar, startOfDay } from '@/components/ui/calendar'
import { Checkbox } from '@/components/ui/checkbox'
import { DatePicker } from '@/components/ui/date-picker'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  type CalendarEvent,
  EventCalendar,
  type EventCalendarView,
} from '@/components/ui/event-calendar'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { NativeSelect } from '@/components/ui/native-select'
import { Popover, PopoverAnchor, PopoverContent } from '@/components/ui/popover'
import { TimePicker } from '@/components/ui/time-picker'
import { cn } from '@/lib/utils'

export interface CalendarSource {
  id: string
  name: string
  /** Any CSS color. Every event of the calendar wears it. */
  color: string
}

export interface CalendarAppEvent extends Omit<CalendarEvent, 'color'> {
  /** The `id` of the calendar it belongs to. */
  calendar: string
  location?: string
  guests?: AvatarGroupItem[]
}

export interface Calendar01Labels {
  newEvent: string
  myCalendars: string
  title: string
  untitled: string
  date: string
  starts: string
  ends: string
  calendar: string
  save: string
  cancel: string
  delete: string
  guests: string
  /** Under the dialog title. */
  newEventDescription: string
  endBeforeStart: string
}

export interface Calendar01Props extends React.ComponentProps<'section'> {
  calendars?: CalendarSource[]
  /** Read once, on mount; the block keeps the events created and deleted after that. */
  events?: CalendarAppEvent[]
  /** Called with a new event, after it is added. */
  onCreate?: (event: CalendarAppEvent) => void
  onDelete?: (id: string) => void
  /** Called with the ids of the calendars shown, when one is turned on or off. */
  onVisibleChange?: (ids: string[]) => void
  locale?: string
  labels?: Partial<Calendar01Labels>
}

const defaultLabels: Calendar01Labels = {
  newEvent: 'New event',
  myCalendars: 'My calendars',
  title: 'Title',
  untitled: '(No title)',
  date: 'Date',
  starts: 'Starts',
  ends: 'Ends',
  calendar: 'Calendar',
  save: 'Save',
  cancel: 'Cancel',
  delete: 'Delete',
  guests: 'Guests',
  newEventDescription: 'It shows on the calendar you pick.',
  endBeforeStart: 'The end comes before the start.',
}

const defaultCalendars: CalendarSource[] = [
  { id: 'work', name: 'Work', color: 'var(--chart-1)' },
  { id: 'personal', name: 'Personal', color: 'var(--chart-2)' },
  { id: 'family', name: 'Family', color: 'var(--chart-3)' },
  { id: 'holidays', name: 'Holidays', color: 'var(--chart-4)' },
]

/** The default week is built around the day it is shown, so it never looks stale. */
function makeDefaults(): CalendarAppEvent[] {
  const sunday = addDays(startOfDay(new Date()), -new Date().getDay())
  const at = (day: number, hour: number, minute = 0) =>
    new Date(sunday.getFullYear(), sunday.getMonth(), sunday.getDate() + day, hour, minute)
  const team: AvatarGroupItem[] = [
    { name: 'Camille Laurent' },
    { name: 'Oskar Lind' },
    { name: 'Wei Zhang' },
    { name: 'Amara Okafor' },
    { name: 'Diego Ruiz' },
  ]
  return [
    {
      id: 'standup',
      title: 'Team standup',
      start: at(1, 9, 30),
      end: at(1, 10),
      calendar: 'work',
      guests: team,
    },
    {
      id: 'review',
      title: 'Design review',
      start: at(2, 11),
      end: at(2, 12, 30),
      calendar: 'work',
      location: 'Room 4B',
      guests: team.slice(0, 3),
    },
    {
      id: 'gym',
      title: 'Gym',
      start: at(2, 7),
      end: at(2, 8),
      calendar: 'personal',
      location: 'Pulse Fitness',
    },
    {
      id: 'lunch',
      title: 'Lunch with Ana',
      start: at(3, 12, 30),
      end: at(3, 13, 30),
      calendar: 'personal',
      location: 'Café Lumen',
    },
    {
      id: 'planning',
      title: 'Quarter planning',
      start: at(3, 14),
      end: at(3, 16),
      calendar: 'work',
      location: 'Main hall',
      guests: team,
    },
    {
      id: 'recital',
      title: 'Piano recital',
      start: at(4, 18),
      end: at(4, 19, 30),
      calendar: 'family',
      location: 'Town music school',
    },
    {
      id: 'one-on-one',
      title: '1:1 with Oskar',
      start: at(5, 10),
      end: at(5, 10, 30),
      calendar: 'work',
      guests: [team[1] as AvatarGroupItem],
    },
    {
      id: 'dinner',
      title: 'Family dinner',
      start: at(6, 19),
      end: at(6, 21),
      calendar: 'family',
    },
    { id: 'holiday', title: 'Bank holiday', start: at(0, 0), end: at(1, 0), calendar: 'holidays' },
  ]
}

const pad = (n: number) => String(n).padStart(2, '0')
const withTime = (day: Date, time: string) => {
  const [h = 0, m = 0] = time.split(':').map(Number)
  return new Date(day.getFullYear(), day.getMonth(), day.getDate(), h, m)
}

interface Draft {
  title: string
  date: Date | null
  start: string | null
  end: string | null
  calendar: string
}

/**
 * A calendar app: a mini month and the list of calendars beside the week, each with a color
 * that turns it on and off. Clicking an event opens its details in a popover; clicking an empty
 * slot, or New event, opens a dialog that starts at that day and hour.
 */
function Calendar01({
  calendars = defaultCalendars,
  events: initialEvents,
  onCreate,
  onDelete,
  onVisibleChange,
  locale,
  labels: labelsProp,
  className,
  ...props
}: Calendar01Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const id = React.useId()
  const [events, setEvents] = React.useState(() => initialEvents ?? makeDefaults())
  const [visible, setVisible] = React.useState(() => calendars.map((c) => c.id))
  const [date, setDate] = React.useState(() => startOfDay(new Date()))
  const [view, setView] = React.useState<EventCalendarView>('week')
  const [draft, setDraft] = React.useState<Draft | null>(null)
  const [detail, setDetail] = React.useState<{
    event: CalendarAppEvent
    box: { left: number; top: number; width: number; height: number }
  } | null>(null)
  // The event button last clicked: the popover sits beside it and gives the focus back to it.
  const clicked = React.useRef<HTMLElement | null>(null)
  const frame = React.useRef<HTMLDivElement>(null)

  const colorOf = (calendar: string) => calendars.find((c) => c.id === calendar)?.color
  const shown = events
    .filter((e) => visible.includes(e.calendar))
    .map((e) => ({
      id: e.id,
      title: e.title,
      start: e.start,
      end: e.end,
      color: colorOf(e.calendar),
    }))

  const fmt = new Intl.DateTimeFormat(locale, { dateStyle: 'full', timeStyle: 'short' })
  const dayFmt = new Intl.DateTimeFormat(locale, { dateStyle: 'full' })

  const openDraft = (day: Date, hour?: number) => {
    const start = hour ?? Math.min(23, new Date().getHours() + 1)
    setDraft({
      title: '',
      date: startOfDay(day),
      start: `${pad(start)}:00`,
      end: `${pad(Math.min(23, start + 1))}:${start === 23 ? '59' : '00'}`,
      calendar: calendars[0]?.id ?? '',
    })
  }

  const invalid = !!draft?.start && !!draft.end && draft.end <= draft.start
  const save = (event: React.FormEvent) => {
    event.preventDefault()
    if (!draft?.date || !draft.start || !draft.end || invalid) return
    const created: CalendarAppEvent = {
      id: `${id}-${Date.now()}`,
      title: draft.title.trim() || labels.untitled,
      start: withTime(draft.date, draft.start),
      end: withTime(draft.date, draft.end),
      calendar: draft.calendar,
    }
    setEvents((list) => [...list, created])
    if (!visible.includes(created.calendar)) setVisible((list) => [...list, created.calendar])
    setDate(draft.date)
    setDraft(null)
    onCreate?.(created)
  }

  const toggle = (calendar: string) => {
    const next = visible.includes(calendar)
      ? visible.filter((v) => v !== calendar)
      : [...visible, calendar]
    setVisible(next)
    onVisibleChange?.(next)
  }

  return (
    <section
      data-slot="block-calendar-01"
      aria-label={labels.myCalendars}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto max-w-7xl px-4 py-10 @xl:px-6">
        <div className="grid overflow-clip rounded-2xl border bg-card shadow-sm @4xl:grid-cols-[17rem_minmax(0,1fr)]">
          <aside className="grid content-start gap-5 border-b p-4 @4xl:border-e @4xl:border-b-0">
            <Button className="justify-self-start" onClick={() => openDraft(date)}>
              <PlusIcon />
              {labels.newEvent}
            </Button>
            <div className="hidden @4xl:block">
              <Calendar
                mode="single"
                selected={date}
                onSelect={(d) => d && setDate(d)}
                month={date}
                onMonthChange={setDate}
                locale={locale}
                className="p-0"
              />
            </div>
            <div>
              <h2 id={`${id}-calendars`} className="mb-2 font-medium text-muted-foreground text-xs">
                {labels.myCalendars}
              </h2>
              <ul
                aria-labelledby={`${id}-calendars`}
                className="flex flex-wrap gap-x-4 gap-y-2 @4xl:grid"
              >
                {calendars.map((c) => (
                  <li key={c.id} className="flex items-center gap-2 text-sm">
                    <Checkbox
                      id={`${id}-${c.id}`}
                      checked={visible.includes(c.id)}
                      onCheckedChange={() => toggle(c.id)}
                      style={{ '--cal': c.color } as React.CSSProperties}
                      className="border-(--cal) data-[state=checked]:border-(--cal) data-[state=checked]:bg-(--cal) dark:data-[state=checked]:bg-(--cal)"
                    />
                    <Label htmlFor={`${id}-${c.id}`} className="font-normal">
                      {c.name}
                    </Label>
                  </li>
                ))}
              </ul>
            </div>
          </aside>

          <div
            ref={frame}
            className="relative min-w-0 p-4"
            onClickCapture={(event) => {
              const button = (event.target as HTMLElement).closest('button')
              clicked.current = button
            }}
          >
            <EventCalendar
              events={shown}
              view={view}
              onViewChange={setView}
              date={date}
              onDateChange={setDate}
              locale={locale}
              onSlotClick={(slot) => openDraft(slot, view === 'month' ? 9 : slot.getHours())}
              onEventClick={(e) => {
                const event = events.find((x) => x.id === e.id)
                const button = clicked.current
                const root = frame.current
                if (!event || !button || !root) return
                const b = button.getBoundingClientRect()
                const r = root.getBoundingClientRect()
                setDetail({
                  event,
                  box: {
                    left: b.left - r.left,
                    top: b.top - r.top,
                    width: b.width,
                    height: b.height,
                  },
                })
              }}
            />
            <Popover open={!!detail} onOpenChange={(open) => !open && setDetail(null)}>
              <PopoverAnchor asChild>
                <span aria-hidden className="pointer-events-none absolute" style={detail?.box} />
              </PopoverAnchor>
              <PopoverContent
                side="right"
                align="start"
                className="grid w-72 gap-3"
                aria-labelledby={`${id}-detail`}
                onCloseAutoFocus={(event) => {
                  event.preventDefault()
                  if (clicked.current?.isConnected) clicked.current.focus()
                }}
              >
                {detail && (
                  <>
                    <div className="flex items-start gap-2.5">
                      <span
                        aria-hidden
                        className="mt-1.5 size-2.5 shrink-0 rounded-full"
                        style={{ background: colorOf(detail.event.calendar) }}
                      />
                      <div className="min-w-0">
                        <h3 id={`${id}-detail`} className="font-semibold leading-snug">
                          {detail.event.title}
                        </h3>
                        <p className="text-muted-foreground text-sm">
                          {fmt.formatRange(detail.event.start, detail.event.end)}
                        </p>
                        <p className="text-muted-foreground text-sm">
                          {calendars.find((c) => c.id === detail.event.calendar)?.name}
                        </p>
                      </div>
                    </div>
                    {detail.event.location && (
                      <p className="flex items-center gap-2 text-sm">
                        <MapPinIcon aria-hidden className="size-4 text-muted-foreground" />
                        {detail.event.location}
                      </p>
                    )}
                    {detail.event.guests?.length ? (
                      <div className="grid gap-1.5">
                        <p className="font-medium text-muted-foreground text-xs">{labels.guests}</p>
                        <AvatarGroup items={detail.event.guests} size="sm" />
                      </div>
                    ) : null}
                    <Button
                      variant="ghost"
                      size="sm"
                      className="justify-self-end text-destructive hover:text-destructive"
                      onClick={() => {
                        const gone = detail.event.id
                        setEvents((list) => list.filter((e) => e.id !== gone))
                        setDetail(null)
                        onDelete?.(gone)
                      }}
                    >
                      <Trash2Icon />
                      {labels.delete}
                    </Button>
                  </>
                )}
              </PopoverContent>
            </Popover>
          </div>
        </div>
      </div>

      <Dialog open={!!draft} onOpenChange={(open) => !open && setDraft(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{labels.newEvent}</DialogTitle>
            <DialogDescription>{labels.newEventDescription}</DialogDescription>
          </DialogHeader>
          {draft && (
            <form id={`${id}-form`} onSubmit={save} className="grid gap-4">
              <div className="grid gap-2">
                <Label htmlFor={`${id}-title`}>{labels.title}</Label>
                <Input
                  id={`${id}-title`}
                  value={draft.title}
                  placeholder={labels.untitled}
                  onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor={`${id}-date`}>{labels.date}</Label>
                <DatePicker
                  id={`${id}-date`}
                  aria-label={
                    draft.date ? `${labels.date}, ${dayFmt.format(draft.date)}` : labels.date
                  }
                  value={draft.date}
                  onValueChange={(d) => setDraft({ ...draft, date: d })}
                  locale={locale}
                  className="w-full"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label id={`${id}-starts`}>{labels.starts}</Label>
                  <TimePicker
                    aria-labelledby={`${id}-starts`}
                    value={draft.start}
                    onValueChange={(v) => setDraft({ ...draft, start: v })}
                    locale={locale}
                    step={15}
                  />
                </div>
                <div className="grid gap-2">
                  <Label id={`${id}-ends`}>{labels.ends}</Label>
                  <TimePicker
                    aria-labelledby={`${id}-ends`}
                    aria-invalid={invalid || undefined}
                    aria-describedby={invalid ? `${id}-error` : undefined}
                    value={draft.end}
                    onValueChange={(v) => setDraft({ ...draft, end: v })}
                    locale={locale}
                    step={15}
                  />
                </div>
              </div>
              {invalid && (
                <p id={`${id}-error`} role="alert" className="text-destructive text-sm">
                  {labels.endBeforeStart}
                </p>
              )}
              <div className="grid gap-2">
                <Label htmlFor={`${id}-calendar`}>{labels.calendar}</Label>
                <NativeSelect
                  id={`${id}-calendar`}
                  value={draft.calendar}
                  onChange={(e) => setDraft({ ...draft, calendar: e.target.value })}
                >
                  {calendars.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </NativeSelect>
              </div>
            </form>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setDraft(null)}>
              {labels.cancel}
            </Button>
            <Button type="submit" form={`${id}-form`} disabled={!draft?.date || invalid}>
              {labels.save}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  )
}

export { Calendar01 }
