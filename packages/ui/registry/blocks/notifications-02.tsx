'use client'

import {
  AtSignIcon,
  CheckIcon,
  HeartIcon,
  KeyRoundIcon,
  type LucideIcon,
  MessageCircleIcon,
  UserPlusIcon,
  XIcon,
} from 'lucide-react'
import * as React from 'react'
import { AvatarGroup } from '@/components/ui/avatar-group'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export type ActivityKind = 'like' | 'follow' | 'comment' | 'mention' | 'request'

export interface ActivityEvent {
  id: string
  kind: ActivityKind
  actor: { name: string; src?: string }
  /** What it happened to, like a post title. Likes and follows on the same target merge. */
  target?: string
  /** When it happened, ISO. */
  time: string
  /** A quote under the line, for comments and mentions. */
  text?: string
}

export type ActivityDecision = 'approve' | 'decline'

export interface Notifications02Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  title?: React.ReactNode
  /** The line under the heading. `null` hides it. */
  description?: React.ReactNode | null
  /** Newest first. Likes and follows on the same target and day fold into one line. */
  events?: ActivityEvent[]
  /** Called when a request is approved or declined, and with `null` when that is undone. */
  onDecide?: (id: string, decision: ActivityDecision | null) => void
  /** The moment relative times are measured from. Defaults to now. */
  now?: Date
  locale?: string
  /** What each kind of event did, after the names. */
  verbs?: Partial<Record<ActivityKind, string>>
  /** Words around the names and on the buttons. */
  labels?: Partial<Notifications02Labels>
}

export interface Notifications02Labels {
  /** "and 3 others" after the first name. */
  others: (count: number) => string
  approve: string
  decline: string
  approved: string
  declined: string
  undo: string
  empty: string
}

const defaultVerbs: Record<ActivityKind, string> = {
  like: 'liked',
  follow: 'started following you',
  comment: 'commented on',
  mention: 'mentioned you in',
  request: 'asked for access to',
}

const defaultLabels: Notifications02Labels = {
  others: (count) => (count === 1 ? 'and 1 other' : `and ${count} others`),
  approve: 'Approve',
  decline: 'Decline',
  approved: 'Approved',
  declined: 'Declined',
  undo: 'Undo',
  empty: 'Nothing new yet.',
}

const kinds: Record<ActivityKind, { icon: LucideIcon; tone: string }> = {
  like: { icon: HeartIcon, tone: 'bg-rose-500 text-white' },
  follow: { icon: UserPlusIcon, tone: 'bg-chart-2 text-white' },
  comment: { icon: MessageCircleIcon, tone: 'bg-chart-1 text-white' },
  mention: { icon: AtSignIcon, tone: 'bg-chart-4 text-white' },
  request: { icon: KeyRoundIcon, tone: 'bg-amber-500 text-white' },
}

const ago = (minutes: number) => new Date(Date.now() - minutes * 60 * 1000).toISOString()

/** Written relative to the moment it is shown, so the demo never looks stale. */
const makeDefaults = (): ActivityEvent[] => [
  {
    id: 'a1',
    kind: 'request',
    actor: { name: 'Lucía Fernández' },
    target: 'Q1 roadmap',
    time: ago(3),
  },
  {
    id: 'a2',
    kind: 'like',
    actor: { name: 'Ana Ruiz', src: '/img/gallery-1.png' },
    target: 'Designing for slow networks',
    time: ago(8),
  },
  {
    id: 'a3',
    kind: 'like',
    actor: { name: 'Tomás Weber' },
    target: 'Designing for slow networks',
    time: ago(14),
  },
  {
    id: 'a4',
    kind: 'comment',
    actor: { name: 'Priya Raman', src: '/img/gallery-2.png' },
    target: 'Designing for slow networks',
    time: ago(22),
    text: 'The part about skeletons that lie was so good. Sending it to the whole team.',
  },
  {
    id: 'a5',
    kind: 'like',
    actor: { name: 'Kenji Mori' },
    target: 'Designing for slow networks',
    time: ago(40),
  },
  {
    id: 'a6',
    kind: 'like',
    actor: { name: 'Sara Lindqvist', src: '/img/gallery-3.png' },
    target: 'Designing for slow networks',
    time: ago(65),
  },
  {
    id: 'a7',
    kind: 'follow',
    actor: { name: 'Diego Alves' },
    time: ago(90),
  },
  {
    id: 'a8',
    kind: 'follow',
    actor: { name: 'Mei Chen', src: '/img/gallery-4.png' },
    time: ago(130),
  },
  {
    id: 'a9',
    kind: 'request',
    actor: { name: 'Jonas Becker' },
    target: 'Brand guidelines',
    time: ago(180),
  },
  {
    id: 'a10',
    kind: 'mention',
    actor: { name: 'Amara Nwosu' },
    target: 'Launch retro',
    time: ago(60 * 26),
    text: '@you owned the rollout plan, so you get the first slide.',
  },
]

/** Likes and follows merge into one line per target and day; everything else stays alone. */
const MERGES: ActivityKind[] = ['like', 'follow']

export interface ActivityGroup {
  id: string
  kind: ActivityKind
  target?: string
  /** Newest first. */
  events: ActivityEvent[]
}

/** Folds the feed into lines, keeping the order of each line's newest event. */
export function groupActivity(events: ActivityEvent[]): ActivityGroup[] {
  const groups: ActivityGroup[] = []
  const byKey = new Map<string, ActivityGroup>()
  for (const event of events) {
    const key = MERGES.includes(event.kind)
      ? `${event.kind}|${event.target ?? ''}|${event.time.slice(0, 10)}`
      : event.id
    const group = byKey.get(key)
    if (group) group.events.push(event)
    else {
      const next = { id: event.id, kind: event.kind, target: event.target, events: [event] }
      byKey.set(key, next)
      groups.push(next)
    }
  }
  return groups
}

/**
 * A social activity feed on a rail: likes and follows on the same thing fold into one line
 * ("Ana Ruiz and 3 others liked…") with a stack of faces, comments and mentions quote what was
 * said, and access requests carry Approve and Decline that settle in place and can be undone.
 */
function Notifications02({
  title = 'Activity',
  description = 'What people did with your work this week.',
  events: eventsProp,
  onDecide,
  now: nowProp,
  locale,
  verbs: verbsProp,
  labels: labelsProp,
  className,
  ...props
}: Notifications02Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const verbs = { ...defaultVerbs, ...verbsProp }
  const headingId = React.useId()
  const [defaults] = React.useState(makeDefaults)
  const events = eventsProp ?? defaults
  const groups = groupActivity(events)
  const [decisions, setDecisions] = React.useState<Record<string, ActivityDecision>>({})
  const now = nowProp ?? new Date()

  const decide = (id: string, decision: ActivityDecision | null) => {
    setDecisions((prev) => {
      const next = { ...prev }
      if (decision) next[id] = decision
      else delete next[id]
      return next
    })
    onDecide?.(id, decision)
  }

  const relative = new Intl.RelativeTimeFormat(locale, { numeric: 'auto', style: 'short' })
  const when = (iso: string) => {
    const minutes = Math.round((new Date(iso).getTime() - now.getTime()) / 60000)
    if (Math.abs(minutes) < 60) return relative.format(minutes, 'minute')
    if (Math.abs(minutes) < 60 * 24) return relative.format(Math.round(minutes / 60), 'hour')
    return relative.format(Math.round(minutes / 1440), 'day')
  }

  return (
    <section
      data-slot="block-notifications-02"
      aria-labelledby={headingId}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto max-w-2xl px-4 py-12 @md:px-6 @3xl:py-16">
        <h2 id={headingId} className="text-heading">
          {title}
        </h2>
        {description != null && (
          <p className="mt-1.5 text-muted-foreground text-sm">{description}</p>
        )}

        {groups.length === 0 ? (
          <p className="mt-8 rounded-2xl border border-dashed px-6 py-12 text-center text-muted-foreground text-sm">
            {labels.empty}
          </p>
        ) : (
          <ol className="relative mt-8 flex flex-col gap-6 before:absolute before:top-2 before:bottom-2 before:left-[1.1875rem] before:w-px before:bg-border">
            {groups.map((group) => {
              const { icon: Icon, tone } = kinds[group.kind]
              const [first] = group.events
              if (!first) return null
              const rest = group.events.length - 1
              const decision = decisions[group.id]
              return (
                <li key={group.id} className="relative flex gap-4">
                  <span
                    className={cn(
                      'relative z-(--z-raised,10) mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-full ring-4 ring-background',
                      tone,
                    )}
                  >
                    <Icon aria-hidden className="size-4.5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    {group.events.length > 1 && (
                      <AvatarGroup
                        size="sm"
                        max={5}
                        items={group.events.map((e) => e.actor)}
                        className="mb-2"
                      />
                    )}
                    <p className="text-pretty text-sm leading-relaxed">
                      <span className="font-semibold">{first.actor.name}</span>
                      {rest > 0 && <> {labels.others(rest)}</>}{' '}
                      <span className="text-muted-foreground">{verbs[group.kind]}</span>
                      {group.target && (
                        <>
                          {' '}
                          <span className="font-medium">{group.target}</span>
                        </>
                      )}{' '}
                      <time
                        dateTime={first.time}
                        className="whitespace-nowrap text-caption text-muted-foreground"
                      >
                        · {when(first.time)}
                      </time>
                    </p>
                    {first.text && (
                      <blockquote className="mt-2 rounded-xl border-l-2 border-chart-1 bg-muted/50 px-3 py-2 text-pretty text-muted-foreground text-sm">
                        {first.text}
                      </blockquote>
                    )}
                    {group.kind === 'request' && (
                      <div className="mt-3 flex flex-wrap items-center gap-2" aria-live="polite">
                        {decision ? (
                          <>
                            <span
                              className={cn(
                                'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-medium text-xs duration-(--duration-normal,200ms) animate-in fade-in-0 zoom-in-95 motion-reduce:animate-none',
                                decision === 'approve'
                                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                  : 'bg-muted text-muted-foreground',
                              )}
                            >
                              {decision === 'approve' ? (
                                <CheckIcon aria-hidden className="size-3.5" />
                              ) : (
                                <XIcon aria-hidden className="size-3.5" />
                              )}
                              {decision === 'approve' ? labels.approved : labels.declined}
                            </span>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-7 px-2"
                              onClick={() => decide(group.id, null)}
                            >
                              {labels.undo}
                              <span className="sr-only">, {first.actor.name}</span>
                            </Button>
                          </>
                        ) : (
                          <>
                            <Button
                              size="sm"
                              className="h-8"
                              onClick={() => decide(group.id, 'approve')}
                            >
                              {labels.approve}
                              <span className="sr-only">, {first.actor.name}</span>
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-8"
                              onClick={() => decide(group.id, 'decline')}
                            >
                              {labels.decline}
                              <span className="sr-only">, {first.actor.name}</span>
                            </Button>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                </li>
              )
            })}
          </ol>
        )}
      </div>
    </section>
  )
}

export { Notifications02 }
