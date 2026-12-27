'use client'

import { CheckIcon } from 'lucide-react'
import * as React from 'react'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { MapMarker, MapZoomControl, Map as VenueMap } from '@/components/ui/map'
import { TimezonePlanner } from '@/components/ui/timezone-planner'
import { cn } from '@/lib/utils'
import { Event02, type ScheduleSession, type ScheduleSpeaker } from './event-02'

export interface TemplateEventProps extends React.ComponentProps<'div'> {
  /** The event's name, set large at the top. */
  brand?: string
  /** One sentence on what the two days are about. */
  tagline?: string
  /** Called with the ticket's id when a buy button is pressed. Without it they link to #tickets. */
  onBuy?: (ticket: string) => void
}

interface Speaker extends ScheduleSpeaker {
  initials: string
  talk: string
  slot: string
}

const speakers: Speaker[] = [
  {
    name: 'Priya Raman',
    initials: 'PR',
    role: 'Director of UX research, Halden Health',
    talk: 'What research is for when AI writes the summary',
    slot: 'Keynote, Thu 09:30',
  },
  {
    name: 'Amara Okafor',
    initials: 'AO',
    role: 'Head of research, Ledgerline',
    talk: 'Research ops for a team of one',
    slot: 'Main hall, Thu 10:30',
  },
  {
    name: 'Mei Lin Zhou',
    initials: 'MZ',
    role: 'Staff researcher, Kitebox',
    talk: 'Sampling when your users are 40 hospitals',
    slot: 'Main hall, Thu 11:30',
  },
  {
    name: 'Rafael Duarte',
    initials: 'RD',
    role: 'Research lead, Paylo',
    talk: 'Turning 300 interviews into one decision',
    slot: 'Main hall, Thu 13:30',
  },
  {
    name: 'Sanne de Wit',
    initials: 'SW',
    role: 'Independent accessibility researcher',
    talk: 'Testing with screen reader users, without a lab',
    slot: 'Main hall, Thu 14:30',
  },
  {
    name: 'Joost Verhoeven',
    initials: 'JV',
    role: 'Principal researcher, Tramline',
    talk: 'Diary studies people actually finish',
    slot: 'Main hall, Fri 09:30',
  },
]

const by = (...names: string[]) => speakers.filter((s) => names.includes(s.name))
/** A time in Rotterdam on one of the two days. April is summer time there: UTC+2. */
const at = (day: 15 | 16, time: string) => `2027-04-${day}T${time}:00+02:00`

const sessions: ScheduleSession[] = [
  {
    id: 'keynote',
    title: 'What research is for when AI writes the summary',
    track: 'hall',
    start: at(15, '09:30'),
    end: at(15, '10:15'),
    speakers: by('Priya Raman'),
    description: 'Opening keynote. Streamed live.',
  },
  {
    id: 'ops',
    title: 'Research ops for a team of one',
    track: 'hall',
    start: at(15, '10:30'),
    end: at(15, '11:15'),
    speakers: by('Amara Okafor'),
  },
  {
    id: 'screener',
    title: 'Workshop: a screener that filters the right people',
    track: 'room',
    start: at(15, '10:30'),
    end: at(15, '12:00'),
    speakers: by('Joost Verhoeven'),
    description: 'Thirty seats. Bring a study you are recruiting for.',
  },
  {
    id: 'sampling',
    title: 'Sampling when your users are 40 hospitals',
    track: 'hall',
    start: at(15, '11:30'),
    end: at(15, '12:15'),
    speakers: by('Mei Lin Zhou'),
  },
  {
    id: 'decision',
    title: 'Turning 300 interviews into one decision',
    track: 'hall',
    start: at(15, '13:30'),
    end: at(15, '14:15'),
    speakers: by('Rafael Duarte'),
  },
  {
    id: 'cardsort',
    title: 'Workshop: a remote card sort in an hour',
    track: 'room',
    start: at(15, '13:30'),
    end: at(15, '15:00'),
    speakers: by('Sanne de Wit'),
  },
  {
    id: 'a11y',
    title: 'Testing with screen reader users, without a lab',
    track: 'hall',
    start: at(15, '14:30'),
    end: at(15, '15:15'),
    speakers: by('Sanne de Wit'),
  },
  {
    id: 'diary',
    title: 'Diary studies people actually finish',
    track: 'hall',
    start: at(16, '09:30'),
    end: at(16, '10:15'),
    speakers: by('Joost Verhoeven'),
  },
  {
    id: 'panel',
    title: 'Panel: should researchers own the roadmap?',
    track: 'hall',
    start: at(16, '10:30'),
    end: at(16, '11:15'),
    speakers: by('Amara Okafor', 'Rafael Duarte', 'Priya Raman'),
  },
  {
    id: 'tagging',
    title: 'Workshop: from transcript to tagged insight',
    track: 'room',
    start: at(16, '10:30'),
    end: at(16, '12:00'),
    speakers: by('Rafael Duarte'),
  },
  {
    id: 'closing',
    title: 'Measuring the research you did not do',
    track: 'hall',
    start: at(16, '13:30'),
    end: at(16, '14:15'),
    speakers: by('Mei Lin Zhou'),
    description: 'Closing talk. Streamed live.',
  },
]

const tickets = [
  {
    id: 'online',
    name: 'Online',
    price: '€95',
    note: 'From anywhere',
    includes: [
      'Every Main hall talk, live',
      'Recordings for a year',
      'Questions to speakers in the chat',
    ],
  },
  {
    id: 'in-person',
    name: 'In person',
    price: '€420',
    note: 'Both days at the Graanloods',
    includes: [
      'Every talk and the panel',
      'One workshop seat, picked when you book',
      'Lunch and coffee both days',
      'Recordings for a year',
    ],
    featured: true,
  },
  {
    id: 'team',
    name: 'Team of five',
    price: '€1,800',
    note: 'Five in-person passes',
    includes: [
      'Everything in In person, five times',
      'Names can change until 1 April',
      'One invoice with VAT',
    ],
  },
]

const audience = [
  { name: 'Rotterdam', timeZone: 'Europe/Amsterdam' },
  { name: 'New York', timeZone: 'America/New_York' },
  { name: 'São Paulo', timeZone: 'America/Sao_Paulo' },
  { name: 'Bengaluru', timeZone: 'Asia/Kolkata' },
]

const sections = [
  { id: 'schedule', label: 'Schedule' },
  { id: 'speakers', label: 'Speakers' },
  { id: 'tickets', label: 'Tickets' },
  { id: 'venue', label: 'Venue' },
]

/** A section under a heavy rule, the heading set large on the left of the grid. */
function Part({
  id,
  title,
  intro,
  children,
}: {
  id: string
  title: string
  intro?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <section id={id} aria-labelledby={`${id}-heading`} className="mx-auto max-w-6xl px-4 @md:px-6">
      <div className="grid gap-6 border-foreground border-t-2 py-12 @3xl:grid-cols-12">
        <div className="@3xl:col-span-4">
          <h2 id={`${id}-heading`} className="text-title">
            {title}
          </h2>
          {intro && <p className="mt-3 max-w-sm text-pretty text-muted-foreground">{intro}</p>}
        </div>
        <div className="min-w-0 @3xl:col-span-8">{children}</div>
      </div>
    </section>
  )
}

/**
 * The page of a two-day conference in a Swiss grid: the name set large, date, place and the
 * ticket button before any scrolling, then the schedule by time, the keynote across time zones
 * for the people watching online, speakers as a list, tickets with what each includes, and the
 * venue on a map with how to get there.
 */
function TemplateEvent({
  brand = 'Fieldwork 27',
  tagline = 'Two days on user research for product teams: finding the right people, asking better questions and getting decisions out of what you hear.',
  onBuy,
  className,
  ...props
}: TemplateEventProps) {
  const [keynote, setKeynote] = React.useState(9 * 60 + 30)
  const buy = (id: string, label: string, featured?: boolean) =>
    onBuy ? (
      <Button variant={featured ? 'default' : 'outline'} onClick={() => onBuy(id)}>
        {label}
      </Button>
    ) : (
      <Button variant={featured ? 'default' : 'outline'} asChild>
        <a href={`#tickets-${id}`}>{label}</a>
      </Button>
    )

  return (
    <div
      data-slot="block-template-event"
      className={cn('@container w-full bg-background text-foreground', className)}
      {...props}
    >
      <header className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 @md:px-6">
        <a href="#top" className="font-bold tracking-tight">
          {brand}
        </a>
        <nav aria-label="Sections" className="hidden @xl:block">
          <ul className="flex gap-6 text-sm">
            {sections.map((s) => (
              <li key={s.id}>
                <a
                  href={`#${s.id}`}
                  className="underline-offset-4 outline-none hover:underline focus-visible:underline"
                >
                  {s.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </header>

      <main>
        <section id="top" aria-labelledby="top-heading" className="mx-auto max-w-6xl px-4 @md:px-6">
          <div className="grid gap-8 border-foreground border-t-2 pt-6 pb-16 @3xl:grid-cols-12">
            <h1
              id="top-heading"
              className="text-[clamp(3.5rem,15cqi,10rem)] font-bold leading-[0.85] tracking-[-0.05em] @3xl:col-span-12"
            >
              {brand}
            </h1>
            <p className="max-w-xl text-pretty text-lead @3xl:col-span-5">{tagline}</p>
            <dl className="grid grid-cols-[auto_minmax(0,1fr)] content-start gap-x-6 gap-y-2 text-sm @3xl:col-span-4 @3xl:col-start-7">
              <dt className="text-muted-foreground">When</dt>
              <dd className="font-medium">Thursday 15 and Friday 16 April 2027</dd>
              <dt className="text-muted-foreground">Where</dt>
              <dd className="font-medium">Graanloods, Rotterdam, and streamed live</dd>
              <dt className="text-muted-foreground">For</dt>
              <dd>Researchers, designers and product managers who run their own studies</dd>
            </dl>
            <div className="flex flex-col items-start gap-2 @3xl:col-span-3">
              <Button size="lg" asChild>
                <a href="#tickets">Buy a ticket</a>
              </Button>
              <p className="text-muted-foreground text-xs">€95 online, €420 in person</p>
            </div>
          </div>
        </section>

        <div aria-hidden className="mx-auto max-w-6xl px-4 @md:px-6">
          <div className="border-foreground border-t-2" />
        </div>
        <Event02
          id="schedule"
          title="Schedule"
          description="Two rooms, two days. Star the talks you want and we flag any clash. Times are in your time zone."
          tracks={[
            { id: 'hall', name: 'Main hall' },
            { id: 'room', name: 'Workshop room' },
          ]}
          sessions={sessions}
          defaultSaved={[]}
        />

        <Part
          id="online"
          title="Watching from elsewhere"
          intro="Every Main hall talk streams live and stays online for a year. Turn the dial to see the keynote, 09:30 in Rotterdam, in other cities."
        >
          <TimezonePlanner
            people={audience}
            value={keynote}
            onValueChange={setKeynote}
            date={new Date(at(15, '12:00'))}
            className="max-w-md"
          />
        </Part>

        <Part
          id="speakers"
          title="Speakers"
          intro="Six talks, one panel, three workshops. Times here are Rotterdam time."
        >
          <ul>
            {speakers.map((s) => (
              <li
                key={s.name}
                className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 gap-y-1 border-t py-4 first:border-t-0 first:pt-0 @2xl:grid-cols-[auto_minmax(0,15rem)_minmax(0,1fr)]"
              >
                <Avatar className="size-11">
                  <AvatarFallback className="font-medium text-sm">{s.initials}</AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <p className="font-medium">{s.name}</p>
                  <p className="text-muted-foreground text-sm">{s.role}</p>
                </div>
                <div className="col-start-2 min-w-0 @2xl:col-start-3">
                  <p className="text-pretty">{s.talk}</p>
                  <p className="text-muted-foreground text-sm">{s.slot}</p>
                </div>
              </li>
            ))}
          </ul>
        </Part>

        <Part
          id="tickets"
          title="Tickets"
          intro="Prices exclude 21% Dutch VAT. Twelve free in-person seats go to students and people between jobs."
        >
          <ul className="grid grid-cols-[minmax(0,1fr)] @3xl:grid-cols-3">
            {tickets.map((t) => (
              <li
                key={t.id}
                id={`tickets-${t.id}`}
                className="flex flex-col gap-4 border-t py-6 first:border-t-0 first:pt-0 @3xl:border-t-0 @3xl:border-l @3xl:px-5 @3xl:py-0 @3xl:first:border-l-0 @3xl:first:pl-0"
              >
                <div>
                  <h3 className="font-semibold">{t.name}</h3>
                  <p className="text-muted-foreground text-sm">{t.note}</p>
                </div>
                <p className="font-bold text-4xl tabular-nums tracking-tight">{t.price}</p>
                <ul className="grid gap-2 text-sm">
                  {t.includes.map((line) => (
                    <li key={line} className="flex gap-2">
                      <CheckIcon aria-hidden className="mt-0.5 size-4 shrink-0" />
                      {line}
                    </li>
                  ))}
                </ul>
                <div className="mt-auto">
                  {buy(t.id, `Buy ${t.name.toLowerCase()}`, t.featured)}
                </div>
              </li>
            ))}
          </ul>
        </Part>

        <Part
          id="venue"
          title="Venue"
          intro="A grain warehouse on the Rijnhaven, step-free on every floor."
        >
          <div className="grid gap-6 @2xl:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
            <div className="grid content-start gap-4 text-sm">
              <address className="not-italic">
                <span className="font-medium">Graanloods</span>
                <br />
                Rijnhavenkade 12
                <br />
                3072 AP Rotterdam
              </address>
              <dl className="grid gap-3">
                <div>
                  <dt className="font-medium">By metro</dt>
                  <dd className="text-muted-foreground">
                    Line D or E from Rotterdam Centraal to Rijnhaven, six minutes, then a four
                    minute walk along the water.
                  </dd>
                </div>
                <div>
                  <dt className="font-medium">By bike</dt>
                  <dd className="text-muted-foreground">Free racks at the door, 200 places.</dd>
                </div>
                <div>
                  <dt className="font-medium">Staying over</dt>
                  <dd className="text-muted-foreground">
                    Ticket holders get 15% off at two hotels within ten minutes on foot.
                  </dd>
                </div>
              </dl>
            </div>
            <VenueMap
              defaultCenter={[4.4925, 51.9047]}
              defaultZoom={15}
              className="h-72 @2xl:h-full"
            >
              <MapMarker lngLat={[4.4925, 51.9047]} label="Graanloods" />
              <MapZoomControl />
            </VenueMap>
          </div>
        </Part>
      </main>

      <footer className="mx-auto max-w-6xl px-4 @md:px-6">
        <div className="flex flex-wrap justify-between gap-4 border-foreground border-t-2 py-6 text-muted-foreground text-sm">
          <span>{brand}. Organised by researchers, for researchers.</span>
          <a href="#conduct" className="underline underline-offset-4 hover:text-foreground">
            Code of conduct
          </a>
        </div>
      </footer>
    </div>
  )
}

export { TemplateEvent }
