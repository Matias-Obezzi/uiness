'use client'

import {
  ArrowDownWideNarrowIcon,
  ArrowUpRightIcon,
  CalendarRangeIcon,
  CheckIcon,
  ChevronUpIcon,
  KanbanSquareIcon,
  LightbulbIcon,
  MessageSquareIcon,
} from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { GlassCard } from '@/components/ui/glass-card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { SegmentedControl, SegmentedControlItem } from '@/components/ui/segmented-control'
import { Textarea } from '@/components/ui/textarea'
import { Toggle } from '@/components/ui/toggle'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { cn } from '@/lib/utils'

export type RoadmapStatus = 'planned' | 'progress' | 'shipped'

export interface RoadmapItem {
  /** Unique; it is what `onVote` receives. */
  id: string
  title: string
  /** A line or two under the title. */
  description?: React.ReactNode
  status: RoadmapStatus
  /** Labels the board can be filtered by, like `API` or `Mobile`. */
  tags?: string[]
  /** Votes before the visitor's own. */
  votes: number
  /** Whether the visitor has already voted for it. */
  voted?: boolean
  comments?: number
  /** The quarter it is aimed at or shipped in, like `Q1 2027`. The timeline groups by it. */
  quarter: string
  /** Where a shipped card links, usually its changelog entry. Ignored on the other columns. */
  href?: string
}

export interface RoadmapSuggestion {
  title: string
  details: string
}

export interface RoadmapLabels {
  planned: string
  progress: string
  shipped: string
  /** Accessible name of the view switch. */
  view: string
  board: string
  timeline: string
  /** Accessible name of the row of tag chips. */
  filter: string
  all: string
  sortByVotes: string
  /** Name of a vote button. `{title}` and `{count}` are replaced. */
  vote: string
  /** Read after the comment count. */
  comments: string
  /** The link on a shipped card. */
  changelog: string
  /** Shown when the chosen tag has nothing in a column or the timeline. */
  empty: string
  /** Shown when a vote could not be saved and was taken back. */
  voteError: string
  suggest: string
  suggestDescription: string
  suggestTitle: string
  suggestDetails: string
  optional: string
  required: string
  submit: string
  pending: string
  /** Shown when `onSuggest` throws without a message of its own. */
  error: string
  successTitle: string
  successDescription: string
  done: string
}

export interface Roadmap01Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  /** An optional small line above the heading. Off unless you pass one. */
  eyebrow?: React.ReactNode | null
  title?: React.ReactNode
  /** The lead under the heading. `null` hides it. */
  description?: React.ReactNode | null
  items?: RoadmapItem[]
  /** The tags offered as chips. Defaults to every tag in `items`, in the order met. */
  tags?: string[]
  /** The view it opens on. Default `board`. */
  defaultView?: 'board' | 'timeline'
  /**
   * Called after a vote is cast or taken back. The count moves at once; return a promise and
   * throw to take it back.
   */
  onVote?: (id: string, voted: boolean) => void | Promise<void>
  /** Called with a suggestion once it has a title. Return a promise to wait; throw to show an error. `null` hides the button. */
  onSuggest?: ((suggestion: RoadmapSuggestion) => void | Promise<void>) | null
  labels?: Partial<RoadmapLabels>
}

const defaultItems: RoadmapItem[] = [
  {
    id: 'offline',
    title: 'Offline mode',
    description: 'Keep working on a plane; changes sync when you are back.',
    status: 'planned',
    tags: ['Mobile', 'Sync'],
    votes: 284,
    comments: 41,
    quarter: 'Q2 2027',
  },
  {
    id: 'sso',
    title: 'SAML single sign on',
    description: 'Sign in through Okta, Entra ID or Google Workspace.',
    status: 'planned',
    tags: ['Security'],
    votes: 167,
    comments: 12,
    quarter: 'Q1 2027',
  },
  {
    id: 'webhooks',
    title: 'Webhooks for every event',
    description: 'Subscribe to any change and get a signed request within a second.',
    status: 'planned',
    tags: ['API'],
    votes: 98,
    comments: 9,
    quarter: 'Q2 2027',
  },
  {
    id: 'ai-summaries',
    title: 'Thread summaries',
    description: 'A short recap at the top of long discussions.',
    status: 'progress',
    tags: ['AI'],
    votes: 342,
    voted: true,
    comments: 57,
    quarter: 'Q1 2027',
  },
  {
    id: 'widgets',
    title: 'Home screen widgets',
    description: 'Today’s tasks on iOS and Android without opening the app.',
    status: 'progress',
    tags: ['Mobile'],
    votes: 121,
    comments: 18,
    quarter: 'Q4 2026',
  },
  {
    id: 'saved-views',
    title: 'Saved views',
    description: 'Keep a filter and a sort under a name, and share it.',
    status: 'shipped',
    tags: ['Workflow'],
    votes: 410,
    comments: 63,
    quarter: 'Q3 2026',
    href: '#',
  },
  {
    id: 'rest-v2',
    title: 'REST API v2',
    description: 'Cursor pagination, bulk writes and typed errors.',
    status: 'shipped',
    tags: ['API'],
    votes: 205,
    comments: 22,
    quarter: 'Q4 2026',
    href: '#',
  },
]

const defaultLabels: RoadmapLabels = {
  planned: 'Planned',
  progress: 'In progress',
  shipped: 'Shipped',
  view: 'View',
  board: 'Board',
  timeline: 'Timeline',
  filter: 'Filter by tag',
  all: 'All',
  sortByVotes: 'Most votes',
  vote: 'Vote for {title}, {count} votes',
  comments: 'comments',
  changelog: 'Changelog',
  empty: 'Nothing here yet.',
  voteError: 'Your vote could not be saved. Try again in a moment.',
  suggest: 'Suggest a feature',
  suggestDescription: 'Tell us what would make your day easier. We read every idea.',
  suggestTitle: 'Feature',
  suggestDetails: 'Details',
  optional: 'optional',
  required: 'This field is required.',
  submit: 'Send idea',
  pending: 'Sending…',
  error: 'Your idea did not go through. Try again in a moment.',
  successTitle: 'Thanks for the idea',
  successDescription: 'We will add it to the board once the team has had a look.',
  done: 'Done',
}

const statuses: RoadmapStatus[] = ['planned', 'progress', 'shipped']

/** Status dots use the chart colours, so a theme recolours them too. */
const statusTone: Record<RoadmapStatus, string> = {
  planned: 'bg-chart-3',
  progress: 'bg-chart-1',
  shipped: 'bg-chart-2',
}
const tagTones = ['bg-chart-1', 'bg-chart-2', 'bg-chart-3', 'bg-chart-4', 'bg-chart-5']

/** `Q1 2027` as a number that sorts by time. Anything else goes last, in the order met. */
const quarterOrder = (quarter: string) => {
  const match = /Q([1-4])\D*(\d{4})/.exec(quarter)
  return match ? Number(match[2]) * 4 + Number(match[1]) : Number.POSITIVE_INFINITY
}

const fill = (template: string, values: Record<string, string | number>) =>
  template.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ''))

const chip =
  'relative pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))] inline-flex h-8 items-center gap-2 rounded-full border px-3 font-medium text-sm outline-none transition-colors duration-(--duration-fast,150ms) focus-visible:ring-[3px] focus-visible:ring-ring/50'

/**
 * A public roadmap: Planned, In progress and Shipped columns of glass cards, or the same cards
 * on a timeline by quarter. Chips filter by tag, a toggle sorts by votes, and a vote moves the
 * count at once with a little pop, taking it back if saving fails. Shipped cards link to their
 * changelog entry, and a dialog takes new ideas.
 */
function Roadmap01({
  eyebrow,
  title = 'What we are building',
  description = 'Vote for what matters to you. The most wanted ideas move up the list.',
  items = defaultItems,
  tags: tagsProp,
  defaultView = 'board',
  onVote,
  onSuggest = () => new Promise<void>((resolve) => setTimeout(resolve, 700)),
  labels: labelsProp,
  className,
  ...props
}: Roadmap01Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const headingId = React.useId()
  const reduced = useReducedMotion()
  const [view, setView] = React.useState(defaultView)
  const [tag, setTag] = React.useState<string | null>(null)
  const [byVotes, setByVotes] = React.useState(false)
  // The visitor's votes, kept apart from `items` so new items from the server keep their own counts.
  const [voted, setVoted] = React.useState<Record<string, boolean>>({})
  const [voteError, setVoteError] = React.useState(false)

  const tags = React.useMemo(
    () => tagsProp ?? [...new Set(items.flatMap((item) => item.tags ?? []))],
    [tagsProp, items],
  )
  const toneOf = (name: string) => tagTones[Math.max(0, tags.indexOf(name)) % tagTones.length]

  const isVoted = (item: RoadmapItem) => voted[item.id] ?? !!item.voted
  const countOf = (item: RoadmapItem) =>
    item.votes + (isVoted(item) === !!item.voted ? 0 : isVoted(item) ? 1 : -1)

  const shown = items.filter((item) => !tag || item.tags?.includes(tag))
  if (byVotes) shown.sort((a, b) => countOf(b) - countOf(a))

  const vote = async (item: RoadmapItem, button: HTMLElement) => {
    const was = isVoted(item)
    setVoted((prev) => ({ ...prev, [item.id]: !was }))
    setVoteError(false)
    if (!was && !reduced && typeof button.animate === 'function') {
      button.animate(
        [
          { transform: 'scale(1)' },
          { transform: 'scale(1.18)', offset: 0.35 },
          { transform: 'scale(0.96)', offset: 0.7 },
          { transform: 'scale(1)' },
        ],
        { duration: 360, easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)' },
      )
    }
    try {
      await onVote?.(item.id, !was)
    } catch {
      setVoted((prev) => ({ ...prev, [item.id]: was }))
      setVoteError(true)
    }
  }

  const card = (item: RoadmapItem, showStatus: boolean) => (
    <RoadmapCard
      key={item.id}
      item={item}
      voted={isVoted(item)}
      count={countOf(item)}
      showStatus={showStatus}
      onVote={vote}
      toneOf={toneOf}
      labels={labels}
    />
  )

  const groups = new Map<string, RoadmapItem[]>()
  for (const item of shown) groups.set(item.quarter, [...(groups.get(item.quarter) ?? []), item])
  const quarters = [...groups].sort(([a], [b]) => quarterOrder(a) - quarterOrder(b))

  return (
    <section
      data-slot="block-roadmap-01"
      aria-labelledby={headingId}
      className={cn('@container relative isolate w-full overflow-hidden', className)}
      {...props}
    >
      {/* Colour behind the glass, or there is nothing for it to frost. */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute top-1/4 -left-24 size-96 rounded-full bg-chart-1/15 blur-3xl" />
        <div className="absolute right-0 bottom-0 size-[28rem] rounded-full bg-chart-2/15 blur-3xl" />
      </div>
      <div className="mx-auto max-w-6xl px-6 py-16 @3xl:py-24">
        <div className="flex flex-col gap-6 @2xl:flex-row @2xl:items-end @2xl:justify-between">
          <div className="max-w-2xl">
            {eyebrow != null && (
              <p className="mb-3 text-eyebrow text-muted-foreground uppercase">{eyebrow}</p>
            )}
            <h2 id={headingId} className="text-balance text-title">
              {title}
            </h2>
            {description != null && (
              <p className="mt-4 text-pretty text-lead text-muted-foreground">{description}</p>
            )}
          </div>
          {onSuggest && <SuggestDialog onSuggest={onSuggest} labels={labels} />}
        </div>

        <div className="mt-10 flex flex-col gap-4 @3xl:flex-row @3xl:items-center @3xl:justify-between">
          {tags.length > 0 && (
            // biome-ignore lint/a11y/useSemanticElements: a fieldset would bring a border and a legend to undo
            <div role="group" aria-label={labels.filter} className="flex flex-wrap gap-2">
              {[null, ...tags].map((name) => {
                const pressed = tag === name
                return (
                  <button
                    key={name ?? '*'}
                    type="button"
                    aria-pressed={pressed}
                    onClick={() => setTag(name)}
                    className={cn(
                      chip,
                      pressed
                        ? 'border-foreground bg-foreground text-background'
                        : 'bg-background/60 text-muted-foreground hover:bg-accent hover:text-foreground',
                    )}
                  >
                    {name && (
                      <span aria-hidden className={cn('size-2 rounded-full', toneOf(name))} />
                    )}
                    {name ?? labels.all}
                  </button>
                )
              })}
            </div>
          )}
          <div className="flex shrink-0 items-center gap-2">
            <Toggle
              variant="outline"
              size="sm"
              pressed={byVotes}
              onPressedChange={setByVotes}
              className="bg-background/60 px-2.5"
            >
              <ArrowDownWideNarrowIcon aria-hidden />
              {labels.sortByVotes}
            </Toggle>
            <SegmentedControl
              aria-label={labels.view}
              size="sm"
              value={view}
              onValueChange={(next) => setView(next as 'board' | 'timeline')}
            >
              <SegmentedControlItem value="board">
                <KanbanSquareIcon aria-hidden />
                {labels.board}
              </SegmentedControlItem>
              <SegmentedControlItem value="timeline">
                <CalendarRangeIcon aria-hidden />
                {labels.timeline}
              </SegmentedControlItem>
            </SegmentedControl>
          </div>
        </div>

        {voteError && (
          <p role="alert" className="mt-4 text-destructive text-sm">
            {labels.voteError}
          </p>
        )}

        <div
          key={`${view}:${tag}`}
          className="mt-8 duration-(--duration-slow,300ms) animate-in fade-in-0 slide-in-from-bottom-2 motion-reduce:animate-none"
        >
          {view === 'board' ? (
            <div className="grid gap-6 @3xl:grid-cols-3">
              {statuses.map((status) => {
                const column = shown.filter((item) => item.status === status)
                const columnId = `${headingId}-${status}`
                return (
                  <section key={status} aria-labelledby={columnId} className="flex flex-col gap-3">
                    <h3 id={columnId} className="flex items-center gap-2 font-medium text-sm">
                      <span className="relative flex size-2">
                        {status === 'progress' && (
                          <span
                            aria-hidden
                            className={cn(
                              'absolute inset-0 animate-ping rounded-full opacity-60 motion-reduce:hidden',
                              statusTone[status],
                            )}
                          />
                        )}
                        <span
                          aria-hidden
                          className={cn('relative size-2 rounded-full', statusTone[status])}
                        />
                      </span>
                      {labels[status]}
                      <span className="text-muted-foreground tabular-nums">{column.length}</span>
                    </h3>
                    {column.length === 0 ? (
                      <p className="rounded-2xl border border-dashed px-4 py-8 text-center text-muted-foreground text-sm">
                        {labels.empty}
                      </p>
                    ) : (
                      <ul className="flex flex-col gap-3">
                        {column.map((item) => card(item, false))}
                      </ul>
                    )}
                  </section>
                )
              })}
            </div>
          ) : quarters.length === 0 ? (
            <p className="rounded-2xl border border-dashed px-6 py-12 text-center text-muted-foreground">
              {labels.empty}
            </p>
          ) : (
            <ol className="relative flex flex-col gap-10 before:absolute before:top-2 before:bottom-2 before:left-[3px] before:w-px before:bg-border @3xl:before:left-[calc(8rem+3px)]">
              {quarters.map(([quarter, group]) => (
                <li
                  key={quarter}
                  className="relative grid gap-4 pl-6 @3xl:grid-cols-[8rem_minmax(0,1fr)] @3xl:gap-6 @3xl:pl-0"
                >
                  <h3 className="flex items-center gap-2 font-medium text-sm @3xl:self-start">
                    <span
                      aria-hidden
                      className="absolute top-1.5 left-0 size-[7px] rounded-full bg-foreground ring-4 ring-background @3xl:left-[8rem]"
                    />
                    {quarter}
                  </h3>
                  <ul className="grid gap-3 @xl:grid-cols-2 @3xl:pl-6 @5xl:grid-cols-3">
                    {group.map((item) => card(item, true))}
                  </ul>
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>
    </section>
  )
}

function RoadmapCard({
  item,
  voted,
  count,
  showStatus,
  onVote,
  toneOf,
  labels,
}: {
  item: RoadmapItem
  voted: boolean
  count: number
  showStatus: boolean
  onVote: (item: RoadmapItem, button: HTMLElement) => void
  toneOf: (tag: string) => string | undefined
  labels: RoadmapLabels
}) {
  return (
    <li>
      <GlassCard
        data-slot="roadmap-card"
        className="flex flex-col gap-3 p-4 transition-transform duration-(--duration-normal,200ms) hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
      >
        {(showStatus || (item.tags?.length ?? 0) > 0) && (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-caption">
            {showStatus && (
              <span className="inline-flex items-center gap-1.5 font-medium">
                <span
                  aria-hidden
                  className={cn('size-1.5 rounded-full', statusTone[item.status])}
                />
                {labels[item.status]}
              </span>
            )}
            {item.tags?.map((name) => (
              <span key={name} className="inline-flex items-center gap-1.5 text-muted-foreground">
                <span aria-hidden className={cn('size-1.5 rounded-full', toneOf(name))} />
                {name}
              </span>
            ))}
          </div>
        )}
        <div>
          <h4 className="font-medium">{item.title}</h4>
          {item.description != null && (
            <p className="mt-1 text-pretty text-muted-foreground text-sm">{item.description}</p>
          )}
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            aria-pressed={voted}
            aria-label={fill(labels.vote, { title: item.title, count })}
            onClick={(event) => onVote(item, event.currentTarget)}
            className={cn(
              'relative pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))] inline-flex h-8 items-center gap-1 rounded-full border px-2.5 font-medium text-sm tabular-nums outline-none transition-colors duration-(--duration-fast,150ms) focus-visible:ring-[3px] focus-visible:ring-ring/50',
              voted
                ? 'border-primary bg-primary text-primary-foreground'
                : 'bg-background/70 hover:bg-accent',
            )}
          >
            <ChevronUpIcon aria-hidden className="size-4" />
            {count}
          </button>
          {item.comments != null && (
            <span className="inline-flex items-center gap-1 text-muted-foreground text-sm tabular-nums">
              <MessageSquareIcon aria-hidden className="size-3.5" />
              {item.comments}
              <span className="sr-only">{labels.comments}</span>
            </span>
          )}
          {item.status === 'shipped' && item.href && (
            <a
              href={item.href}
              className="relative pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))] ml-auto inline-flex items-center gap-1 rounded-sm font-medium text-sm underline-offset-4 outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              {labels.changelog}
              <span className="sr-only">: {item.title}</span>
              <ArrowUpRightIcon aria-hidden className="size-3.5" />
            </a>
          )}
        </div>
      </GlassCard>
    </li>
  )
}

function SuggestDialog({
  onSuggest,
  labels,
}: {
  onSuggest: (suggestion: RoadmapSuggestion) => void | Promise<void>
  labels: RoadmapLabels
}) {
  const titleId = React.useId()
  const detailsId = React.useId()
  const [title, setTitle] = React.useState('')
  const [details, setDetails] = React.useState('')
  const [error, setError] = React.useState<string | null>(null)
  const [failure, setFailure] = React.useState<string | null>(null)
  const [status, setStatus] = React.useState<'idle' | 'pending' | 'sent'>('idle')

  const reset = () => {
    setTitle('')
    setDetails('')
    setError(null)
    setFailure(null)
    setStatus('idle')
  }

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (status === 'pending') return
    if (!title.trim()) {
      setError(labels.required)
      document.getElementById(titleId)?.focus()
      return
    }
    setFailure(null)
    setStatus('pending')
    try {
      await onSuggest({ title: title.trim(), details: details.trim() })
      setStatus('sent')
    } catch (err) {
      setFailure(err instanceof Error && err.message ? err.message : labels.error)
      setStatus('idle')
    }
  }

  return (
    <Dialog
      onOpenChange={(open) => {
        // A sent idea starts a fresh form next time; a half written one waits for its author.
        if (!open && status === 'sent') reset()
      }}
    >
      <DialogTrigger asChild>
        <Button className="w-fit shrink-0">
          <LightbulbIcon aria-hidden />
          {labels.suggest}
        </Button>
      </DialogTrigger>
      <DialogContent>
        {status === 'sent' ? (
          <div
            role="status"
            className="flex flex-col items-center py-6 text-center duration-(--duration-slow,300ms) animate-in fade-in-0 zoom-in-95 motion-reduce:animate-none"
          >
            <span className="flex size-12 items-center justify-center rounded-full bg-primary text-primary-foreground">
              <CheckIcon aria-hidden className="size-6" />
            </span>
            <DialogTitle className="mt-5">{labels.successTitle}</DialogTitle>
            <DialogDescription className="mt-2 max-w-xs">
              {labels.successDescription}
            </DialogDescription>
            <DialogClose asChild>
              <Button variant="outline" className="mt-6">
                {labels.done}
              </Button>
            </DialogClose>
          </div>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>{labels.suggest}</DialogTitle>
              <DialogDescription>{labels.suggestDescription}</DialogDescription>
            </DialogHeader>
            <form noValidate onSubmit={submit} className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <Label htmlFor={titleId}>{labels.suggestTitle}</Label>
                <Input
                  id={titleId}
                  value={title}
                  onChange={(event) => {
                    setTitle(event.target.value)
                    if (error && event.target.value.trim()) setError(null)
                  }}
                  aria-invalid={error ? true : undefined}
                  aria-describedby={error ? `${titleId}-error` : undefined}
                />
                {error && (
                  <p id={`${titleId}-error`} className="text-destructive text-xs">
                    {error}
                  </p>
                )}
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor={detailsId}>
                  {labels.suggestDetails}
                  <span className="font-normal text-muted-foreground">({labels.optional})</span>
                </Label>
                <Textarea
                  id={detailsId}
                  rows={4}
                  value={details}
                  onChange={(event) => setDetails(event.target.value)}
                  className="resize-none"
                />
              </div>
              {failure && (
                <p
                  role="alert"
                  className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-destructive text-sm"
                >
                  {failure}
                </p>
              )}
              <Button type="submit" loading={status === 'pending'}>
                {status === 'pending' ? labels.pending : labels.submit}
              </Button>
            </form>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}

export { Roadmap01 }
