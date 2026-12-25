'use client'

import { MoonIcon, SunIcon } from 'lucide-react'
import * as React from 'react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { DottedMap } from '@/components/ui/dotted-map'
import { cn } from '@/lib/utils'

export interface TeamMapMember {
  name: string
  role: string
  /** A square photo. Without one, the initials stand in. */
  photo?: string
  /** The city shown under the name, like "Lisbon". */
  city: string
  /** An IANA time zone, like `Europe/Lisbon`, for the local time. */
  timeZone: string
  /** Where the pin goes on the map. */
  lat: number
  lng: number
}

export interface Team02Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  /** An optional small line above the heading. Off unless you pass one. */
  eyebrow?: React.ReactNode
  title?: React.ReactNode
  description?: React.ReactNode
  members?: TeamMapMember[]
  /** The time to show. Default the real time, refreshed every half minute. */
  now?: Date
  /** Locale for the times. Default the browser's. */
  locale?: string
  /** The line over the list, from how many are inside working hours and how many there are. */
  onlineText?: (working: number, total: number) => string
  /** Read out after a time inside working hours, 9:00 to 18:00 local. */
  workingLabel?: string
  /** Read out after a time outside working hours. */
  awayLabel?: string
}

const defaultMembers: TeamMapMember[] = [
  {
    name: 'Ana Ruiz',
    role: 'Co-founder, product',
    photo: '/img/gallery-1.png',
    city: 'Buenos Aires',
    timeZone: 'America/Argentina/Buenos_Aires',
    lat: -34.6,
    lng: -58.4,
  },
  {
    name: 'Tom Becker',
    role: 'Co-founder, engineering',
    photo: '/img/gallery-2.png',
    city: 'Berlin',
    timeZone: 'Europe/Berlin',
    lat: 52.5,
    lng: 13.4,
  },
  {
    name: 'Priya Natarajan',
    role: 'Design',
    photo: '/img/gallery-3.png',
    city: 'Bangalore',
    timeZone: 'Asia/Kolkata',
    lat: 12.97,
    lng: 77.6,
  },
  {
    name: 'Leo Martins',
    role: 'Mobile',
    photo: '/img/gallery-4.png',
    city: 'Lisbon',
    timeZone: 'Europe/Lisbon',
    lat: 38.7,
    lng: -9.1,
  },
  {
    name: 'Sara Okafor',
    role: 'Customer success',
    photo: '/img/gallery-5.png',
    city: 'Lagos',
    timeZone: 'Africa/Lagos',
    lat: 6.5,
    lng: 3.4,
  },
  {
    name: 'Jon Park',
    role: 'Sales',
    city: 'Toronto',
    timeZone: 'America/Toronto',
    lat: 43.7,
    lng: -79.4,
  },
]

// The dotted map's default crop: the pins must use the same projection to land on the dots.
const MAX_LAT = 84
const MIN_LAT = -60

const initials = (name: string) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()

const localHour = (now: Date, timeZone: string) =>
  Number(
    new Intl.DateTimeFormat('en-US', { hour: 'numeric', hourCycle: 'h23', timeZone }).format(now),
  )

/**
 * Where the team lives: a dotted world map with a photo pinned on each city, beside a list
 * of everyone with their local time and whether they are inside working hours. Pointing at a
 * person, on the map or in the list, lifts their pin and shows their name and time on it. The
 * map is decoration; the list carries the same facts for screen readers.
 */
function Team02({
  eyebrow,
  title = 'Six cities, one shared week',
  description = 'Someone is always awake to answer you. Here is who, and what time it is for them.',
  members = defaultMembers,
  now: nowProp,
  locale,
  onlineText = (working, total) => `${working} of ${total} at their desks right now`,
  workingLabel = 'working',
  awayLabel = 'off hours',
  className,
  ...props
}: Team02Props) {
  const headingId = React.useId()
  const [tick, setTick] = React.useState(() => new Date())
  const [active, setActive] = React.useState<number | null>(null)
  const now = nowProp ?? tick

  React.useEffect(() => {
    if (nowProp) return
    const id = setInterval(() => setTick(new Date()), 30_000)
    return () => clearInterval(id)
  }, [nowProp])

  const people = members.map((member) => {
    const hour = localHour(now, member.timeZone)
    return {
      ...member,
      working: hour >= 9 && hour < 18,
      day: hour >= 7 && hour < 19,
      time: new Intl.DateTimeFormat(locale, {
        hour: 'numeric',
        minute: '2-digit',
        timeZone: member.timeZone,
      }).format(now),
    }
  })
  const working = people.filter((p) => p.working).length

  return (
    <section
      data-slot="block-team-02"
      aria-labelledby={headingId}
      className={cn('@container relative w-full', className)}
      {...props}
    >
      <div className="mx-auto max-w-6xl px-6 py-16 @3xl:py-24">
        <div className="max-w-2xl">
          {eyebrow && <p className="mb-3 text-eyebrow text-primary uppercase">{eyebrow}</p>}
          <h2 id={headingId} className="text-balance text-title">
            {title}
          </h2>
          {description && (
            <p className="mt-4 text-pretty text-lead text-muted-foreground">{description}</p>
          )}
        </div>

        <div className="mt-12 grid grid-cols-[minmax(0,1fr)] items-center gap-10 @4xl:grid-cols-[3fr_2fr]">
          {/* Decoration: the list beside it says the same for screen readers. */}
          <div aria-hidden="true" className="relative">
            <DottedMap className="text-muted-foreground" />
            {people.map((person, i) => (
              <span
                key={person.name}
                data-active={active === i ? '' : undefined}
                onPointerEnter={() => setActive(i)}
                onPointerLeave={() => setActive(null)}
                className="group/pin absolute -translate-x-1/2 -translate-y-1/2 data-active:z-10"
                style={{
                  left: `${((person.lng + 180) / 360) * 100}%`,
                  top: `${((MAX_LAT - person.lat) / (MAX_LAT - MIN_LAT)) * 100}%`,
                }}
              >
                <span className="absolute inset-0 hidden animate-ping rounded-full bg-primary/50 group-data-active/pin:block motion-reduce:hidden" />
                <Avatar className="size-7 ring-2 ring-background transition-transform duration-300 ease-out group-data-active/pin:scale-125 group-data-active/pin:ring-primary motion-reduce:transition-none @3xl:size-9">
                  {person.photo && <AvatarImage src={person.photo} alt="" />}
                  <AvatarFallback className="text-[0.6rem]">{initials(person.name)}</AvatarFallback>
                </Avatar>
                <span className="absolute top-full left-1/2 mt-2 hidden -translate-x-1/2 whitespace-nowrap rounded-md border bg-popover px-2 py-1 text-popover-foreground text-xs shadow-md group-data-active/pin:block">
                  {person.name} · <span suppressHydrationWarning>{person.time}</span>
                </span>
              </span>
            ))}
          </div>

          <div>
            <p className="flex items-center gap-2 font-medium text-sm" suppressHydrationWarning>
              <span className="size-2 rounded-full bg-emerald-500" aria-hidden="true" />
              {onlineText(working, people.length)}
            </p>
            <ul className="mt-4 divide-y rounded-xl border">
              {people.map((person, i) => (
                <li
                  key={person.name}
                  data-active={active === i ? '' : undefined}
                  onPointerEnter={() => setActive(i)}
                  onPointerLeave={() => setActive(null)}
                  className="flex items-center gap-3 px-4 py-3 transition-colors data-active:bg-muted/60"
                >
                  <Avatar className="size-9">
                    {person.photo && <AvatarImage src={person.photo} alt="" />}
                    <AvatarFallback className="text-xs">{initials(person.name)}</AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-sm">{person.name}</p>
                    <p className="truncate text-muted-foreground text-xs">
                      {person.role} · {person.city}
                    </p>
                  </div>
                  <p className="flex shrink-0 items-center gap-1.5 text-sm tabular-nums">
                    {person.day ? (
                      <SunIcon aria-hidden="true" className="size-3.5 text-amber-500" />
                    ) : (
                      <MoonIcon aria-hidden="true" className="size-3.5 text-sky-500" />
                    )}
                    <span suppressHydrationWarning>{person.time}</span>
                    <span
                      className={cn(
                        'size-1.5 rounded-full',
                        person.working ? 'bg-emerald-500' : 'bg-muted-foreground/40',
                      )}
                      aria-hidden="true"
                    />
                    <span className="sr-only" suppressHydrationWarning>
                      , {person.working ? workingLabel : awayLabel}
                    </span>
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  )
}

export { Team02 }
