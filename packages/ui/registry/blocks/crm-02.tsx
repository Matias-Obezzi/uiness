'use client'

import { CalendarIcon, type LucideIcon, MailIcon, PhoneIcon, StickyNoteIcon } from 'lucide-react'
import * as React from 'react'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ChipGroup, ChipGroupItem } from '@/components/ui/chip-group'
import { InlineEdit } from '@/components/ui/inline-edit'
import { SegmentedControl, SegmentedControlItem } from '@/components/ui/segmented-control'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'

export type CrmActivityType = 'note' | 'call' | 'email' | 'meeting'

export interface CrmActivity {
  id: string
  type: CrmActivityType
  /** Who logged it. */
  author: string
  /** When it happened, as an ISO date or date and time. */
  date: string
  body: string
}

export interface CrmProperty {
  id: string
  label: string
  value: string
  /** Also shown in the header, under the name. */
  key?: boolean
}

export interface CrmRelatedDeal {
  id: string
  name: string
  stage: string
  amount: number
}

export interface CrmRelatedPerson {
  id: string
  name: string
  role: string
}

export interface Crm02Labels {
  activity: string
  types: Record<CrmActivityType, string>
  /** Name of the filter chips. */
  filter: string
  /** Name of the type picker in the composer. */
  logType: string
  /** Placeholder of the composer. `{type}` is replaced, in lower case. */
  placeholder: string
  /** `{type}` is replaced. */
  log: string
  noActivity: string
  properties: string
  deals: string
  people: string
}

export interface Crm02Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  /** The contact or company name. */
  name?: string
  /** One line under the name, like a job title and company. */
  subtitle?: React.ReactNode
  /** A badge beside the name, like the lifecycle stage. */
  status?: React.ReactNode
  properties?: CrmProperty[]
  /** Newest first. */
  activities?: CrmActivity[]
  deals?: CrmRelatedDeal[]
  people?: CrmRelatedPerson[]
  /** Credited with what is logged here. */
  author?: string
  onActivityAdd?: (activity: CrmActivity) => void
  onPropertyChange?: (id: string, value: string) => void
  currency?: string
  locale?: string
  labels?: Partial<Crm02Labels>
}

const defaultLabels: Crm02Labels = {
  activity: 'Activity',
  types: { note: 'Note', call: 'Call', email: 'Email', meeting: 'Meeting' },
  filter: 'Show activity',
  logType: 'Activity type',
  placeholder: 'What happened on this {type}?',
  log: 'Log {type}',
  noActivity: 'Nothing logged of this kind yet.',
  properties: 'Properties',
  deals: 'Deals',
  people: 'People',
}

const defaultProperties: CrmProperty[] = [
  { id: 'email', label: 'Email', value: 'maya@northwind.io', key: true },
  { id: 'phone', label: 'Phone', value: '+1 415 555 0134', key: true },
  { id: 'owner', label: 'Owner', value: 'Ana Ruiz', key: true },
  { id: 'city', label: 'City', value: 'San Francisco' },
  { id: 'source', label: 'Source', value: 'Webinar' },
  { id: 'linkedin', label: 'LinkedIn', value: 'in/mayachen' },
]

const defaultActivities: CrmActivity[] = [
  {
    id: 'a1',
    type: 'meeting',
    author: 'Ana Ruiz',
    date: '2026-12-18T16:00:00Z',
    body: 'Rollout review with Maya and two team leads. They want the reporting add-on before Q1 planning.',
  },
  {
    id: 'a2',
    type: 'email',
    author: 'Ana Ruiz',
    date: '2026-12-16T09:30:00Z',
    body: 'Sent the pricing for 40 extra seats and the reporting add-on.',
  },
  {
    id: 'a3',
    type: 'call',
    author: 'Tom Becker',
    date: '2026-12-12T14:15:00Z',
    body: 'Support check-in. Single sign-on works now; they asked about audit logs.',
  },
  {
    id: 'a4',
    type: 'note',
    author: 'Ana Ruiz',
    date: '2026-12-05T11:00:00Z',
    body: 'Budget for next year is approved. Finance signs anything under $50K without a committee.',
  },
]

const defaultDeals: CrmRelatedDeal[] = [
  { id: 'd1', name: 'Northwind · 40 seats', stage: 'Proposal', amount: 24000 },
  { id: 'd2', name: 'Northwind · Reporting add-on', stage: 'Qualified', amount: 9600 },
]

const defaultPeople: CrmRelatedPerson[] = [
  { id: 'p1', name: 'Jonas Berg', role: 'CFO' },
  { id: 'p2', name: 'Aisha Khan', role: 'Team lead, support' },
  { id: 'p3', name: 'Rafael Gómez', role: 'IT administrator' },
]

const icons: Record<CrmActivityType, LucideIcon> = {
  note: StickyNoteIcon,
  call: PhoneIcon,
  email: MailIcon,
  meeting: CalendarIcon,
}

const types: CrmActivityType[] = ['note', 'call', 'email', 'meeting']

const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

/**
 * A contact record: the name and key fields up top, an activity feed of calls, emails, meetings
 * and notes with a composer to log a new one and chips to filter by kind, and a sidebar of
 * properties you edit in place beside the related deals and people. The sidebar moves under the
 * feed on a narrow container.
 */
function Crm02({
  name = 'Maya Chen',
  subtitle = 'Head of Operations at Northwind',
  status = 'Customer',
  properties: propertiesProp = defaultProperties,
  activities: activitiesProp = defaultActivities,
  deals = defaultDeals,
  people = defaultPeople,
  author = 'You',
  onActivityAdd,
  onPropertyChange,
  currency = 'USD',
  locale = 'en-US',
  labels: labelsProp,
  className,
  ...props
}: Crm02Props) {
  const labels = {
    ...defaultLabels,
    ...labelsProp,
    types: { ...defaultLabels.types, ...labelsProp?.types },
  }
  const id = React.useId()
  const [properties, setProperties] = React.useState(propertiesProp)
  const [activities, setActivities] = React.useState(activitiesProp)
  const [filter, setFilter] = React.useState<CrmActivityType | ''>('')
  const [type, setType] = React.useState<CrmActivityType>('note')
  const [draft, setDraft] = React.useState('')

  const shown = filter ? activities.filter((a) => a.type === filter) : activities
  const formatMoney = new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  })
  const formatDate = new Intl.DateTimeFormat(locale, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  })

  const log = (event: React.FormEvent) => {
    event.preventDefault()
    const body = draft.trim()
    if (!body) return
    const activity: CrmActivity = {
      id: `a${Date.now()}`,
      type,
      author,
      date: new Date().toISOString(),
      body,
    }
    setActivities([activity, ...activities])
    setDraft('')
    onActivityAdd?.(activity)
  }

  return (
    <section
      data-slot="block-crm-02"
      aria-labelledby={`${id}-name`}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 @xl:px-6">
        <header className="flex flex-col gap-4 rounded-xl border bg-card p-4 @xl:flex-row @xl:items-center @3xl:p-6">
          <Avatar className="size-16">
            <AvatarFallback className="text-xl">{initials(name)}</AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 id={`${id}-name`} className="text-heading">
                {name}
              </h2>
              {status && <Badge>{status}</Badge>}
            </div>
            {subtitle && <p className="mt-1 text-muted-foreground text-sm">{subtitle}</p>}
          </div>
          <dl className="grid gap-x-6 gap-y-2 text-sm @xl:grid-flow-col @xl:grid-rows-[auto_auto]">
            {properties
              .filter((p) => p.key)
              .map((p) => (
                <div key={p.id} className="grid @xl:contents">
                  <dt className="text-muted-foreground text-xs">{p.label}</dt>
                  <dd className="truncate font-medium">{p.value}</dd>
                </div>
              ))}
          </dl>
        </header>

        <div className="grid gap-6 @4xl:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="flex min-w-0 flex-col gap-4">
            <form onSubmit={log} className="grid gap-3 rounded-xl border bg-card p-4">
              <SegmentedControl
                aria-label={labels.logType}
                value={type}
                onValueChange={(value) => setType(value as CrmActivityType)}
                size="sm"
                className="max-w-full"
              >
                {types.map((t) => (
                  <SegmentedControlItem key={t} value={t}>
                    {labels.types[t]}
                  </SegmentedControlItem>
                ))}
              </SegmentedControl>
              <Textarea
                aria-label={labels.placeholder.replace('{type}', labels.types[type].toLowerCase())}
                placeholder={labels.placeholder.replace('{type}', labels.types[type].toLowerCase())}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                rows={3}
              />
              <Button type="submit" size="sm" className="justify-self-end" disabled={!draft.trim()}>
                {labels.log.replace('{type}', labels.types[type].toLowerCase())}
              </Button>
            </form>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 id={`${id}-activity`} className="font-medium">
                {labels.activity}
              </h3>
              <ChipGroup
                type="single"
                size="sm"
                aria-label={labels.filter}
                value={filter}
                onValueChange={(value) => setFilter(value as CrmActivityType | '')}
              >
                {types.map((t) => (
                  <ChipGroupItem key={t} value={t}>
                    {labels.types[t]}
                  </ChipGroupItem>
                ))}
              </ChipGroup>
            </div>

            {shown.length === 0 ? (
              <p className="rounded-xl border border-dashed p-6 text-center text-muted-foreground text-sm">
                {labels.noActivity}
              </p>
            ) : (
              <ol aria-labelledby={`${id}-activity`} className="grid">
                {shown.map((a) => {
                  const Icon = icons[a.type]
                  return (
                    <li
                      key={a.id}
                      className="relative grid grid-cols-[2rem_minmax(0,1fr)] gap-3 pb-5 last:pb-0"
                    >
                      {/* The line that joins one entry to the next. */}
                      <span
                        aria-hidden
                        className="absolute top-9 bottom-1 left-4 w-px bg-border [li:last-child>&]:hidden"
                      />
                      <span className="grid size-8 place-items-center rounded-full border bg-card text-muted-foreground">
                        <Icon aria-hidden className="size-4" />
                      </span>
                      <div className="min-w-0 rounded-xl border bg-card p-3">
                        <p className="flex flex-wrap items-baseline gap-x-2 text-sm">
                          <span className="font-medium">{labels.types[a.type]}</span>
                          <span className="text-muted-foreground">
                            {a.author} ·{' '}
                            <time dateTime={a.date}>{formatDate.format(new Date(a.date))}</time>
                          </span>
                        </p>
                        <p className="mt-1 text-pretty text-sm">{a.body}</p>
                      </div>
                    </li>
                  )
                })}
              </ol>
            )}
          </div>

          <aside className="grid content-start gap-4 @xl:grid-cols-2 @4xl:grid-cols-1">
            <div className="rounded-xl border bg-card p-4 @xl:row-span-2 @4xl:row-span-1">
              <h3 className="mb-3 font-medium">{labels.properties}</h3>
              <dl className="grid gap-3 text-sm">
                {properties.map((p) => (
                  <div key={p.id} className="grid gap-0.5">
                    <dt className="text-muted-foreground text-xs">{p.label}</dt>
                    <dd className="min-w-0">
                      <InlineEdit
                        aria-label={p.label}
                        value={p.value}
                        onSave={(value) => {
                          setProperties((list) =>
                            list.map((x) => (x.id === p.id ? { ...x, value } : x)),
                          )
                          onPropertyChange?.(p.id, value)
                        }}
                      />
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
            <div className="rounded-xl border bg-card p-4">
              <h3 className="mb-3 font-medium">{labels.deals}</h3>
              <ul className="grid gap-3 text-sm">
                {deals.map((deal) => (
                  <li key={deal.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3">
                    <span className="truncate font-medium">{deal.name}</span>
                    <span className="text-right tabular-nums">
                      {formatMoney.format(deal.amount)}
                    </span>
                    <span className="text-muted-foreground text-xs">{deal.stage}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-xl border bg-card p-4">
              <h3 className="mb-3 font-medium">{labels.people}</h3>
              <ul className="grid gap-3 text-sm">
                {people.map((person) => (
                  <li key={person.id} className="flex items-center gap-3">
                    <Avatar>
                      <AvatarFallback className="text-xs">{initials(person.name)}</AvatarFallback>
                    </Avatar>
                    <span className="grid min-w-0">
                      <span className="truncate font-medium">{person.name}</span>
                      <span className="truncate text-muted-foreground text-xs">{person.role}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        </div>
      </div>
    </section>
  )
}

export { Crm02 }
