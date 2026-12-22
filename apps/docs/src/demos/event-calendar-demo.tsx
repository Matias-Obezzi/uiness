import { useState } from 'react'
import {
  type CalendarEvent,
  EventCalendar,
  type EventCalendarView,
} from '@/components/ui/event-calendar'

// A made up week of meetings around today, so the demo always has something to show.
const now = new Date()
const at = (day: number, hour: number, minute = 0) =>
  new Date(now.getFullYear(), now.getMonth(), now.getDate() + day, hour, minute)

const initial: CalendarEvent[] = [
  { id: '1', title: 'Standup', start: at(0, 9), end: at(0, 9, 30) },
  {
    id: '2',
    title: 'Design review',
    start: at(0, 9, 15),
    end: at(0, 10, 30),
    color: 'var(--chart-2)',
  },
  {
    id: '3',
    title: 'Lunch with Sam',
    start: at(0, 12, 30),
    end: at(0, 13, 30),
    color: 'var(--chart-3)',
  },
  { id: '4', title: 'Planning', start: at(0, 15), end: at(0, 16) },
  { id: '5', title: 'Offsite', start: at(2, 10), end: at(3, 15), color: 'var(--chart-4)' },
  { id: '6', title: 'Release', start: at(-2, 14), end: at(-2, 15), color: 'var(--chart-5)' },
  { id: '7', title: 'Interview', start: at(1, 11), end: at(1, 12), color: 'var(--chart-2)' },
  { id: '8', title: '1:1', start: at(6, 16), end: at(6, 16, 30) },
]

export default function EventCalendarDemo() {
  const [events, setEvents] = useState(initial)
  const [picked, setPicked] = useState<string>()
  const [view, setView] = useState<EventCalendarView>('month')

  return (
    <div className="grid w-full gap-3">
      <EventCalendar
        events={events}
        view={view}
        onViewChange={setView}
        onEventClick={(e) => setPicked(e.title)}
        onSlotClick={(date) => {
          // A day of the month gets a meeting at nine; an hour of the week, at that hour.
          const start = new Date(date)
          if (view === 'month') start.setHours(9)
          const end = new Date(start.getTime() + 60 * 60 * 1000)
          setEvents((list) => [
            ...list,
            { id: String(list.length + 1), title: 'New event', start, end },
          ])
          setPicked('New event')
        }}
      />
      <p className="text-muted-foreground text-sm" aria-live="polite">
        {picked ? `Picked: ${picked}` : 'Click an empty slot to add an event.'}
      </p>
    </div>
  )
}
