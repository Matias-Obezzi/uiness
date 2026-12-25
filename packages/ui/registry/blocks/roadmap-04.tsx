'use client'

import { ChevronUpIcon, MessageSquareIcon, SearchIcon } from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import {
  CommentThread,
  type CommentUser,
  RelativeTime,
  type ThreadComment,
} from '@/components/ui/comment-thread'
import {
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from '@/components/ui/drawer'
import { SegmentedControl, SegmentedControlItem } from '@/components/ui/segmented-control'
import { Textarea } from '@/components/ui/textarea'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { cn } from '@/lib/utils'

export type FeatureRequestStatus = 'review' | 'planned' | 'progress' | 'shipped'

export interface FeatureRequest {
  /** Unique; it is what the callbacks receive. */
  id: string
  title: string
  description?: string
  status: FeatureRequestStatus
  /** Votes before the visitor's own. */
  votes: number
  /** Whether the visitor has already voted for it. */
  voted?: boolean
  /** Who posted it, an id in `users`. */
  authorId: string
  createdAt: Date | string | number
  comments?: ThreadComment[]
}

export interface FeatureIdea {
  title: string
  details: string
}

export interface Roadmap04Labels {
  review: string
  planned: string
  progress: string
  shipped: string
  /** Placeholder and name of the field that searches and starts a new idea. */
  search: string
  /** Name of the optional details field that opens under it. */
  details: string
  post: string
  posting: string
  /** Announced once an idea is on the board. */
  posted: string
  /** Shown when `onPost` throws without a message of its own. */
  postError: string
  /** Accessible name of the row of status chips. */
  filter: string
  all: string
  /** Accessible name of the sort switch. */
  sort: string
  top: string
  newest: string
  /** Name of a vote button. `{title}` and `{count}` are replaced. */
  vote: string
  /** Read after a comment count. */
  comments: string
  /** Shown when nothing matches. */
  empty: string
  /** Shown when a vote could not be saved and was taken back. */
  voteError: string
}

export interface Roadmap04Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  /** An optional small line above the heading. Off unless you pass one. */
  eyebrow?: React.ReactNode | null
  title?: React.ReactNode
  /** The lead under the heading. `null` hides it. */
  description?: React.ReactNode | null
  requests?: FeatureRequest[]
  /** Everyone who posted or commented. */
  users?: CommentUser[]
  /** The visitor. New ideas and comments are theirs. */
  currentUserId?: string
  /** Called after a vote is cast or taken back. Throw to take it back. */
  onVote?: (id: string, voted: boolean) => void | Promise<void>
  /** Called with a new idea. Throw to keep it in the field and show the error. */
  onPost?: (idea: FeatureIdea) => void | Promise<void>
  /** Called with a new comment on a request. `parentId` is the comment it answers. */
  onComment?: (requestId: string, body: string, parentId?: string) => void
  /** Locale for the dates. Default the reader's. */
  locale?: string
  labels?: Partial<Roadmap04Labels>
}

const days = (n: number) => new Date(Date.now() - n * 86_400_000)

const defaultUsers: CommentUser[] = [
  { id: 'me', name: 'You' },
  { id: 'ana', name: 'Ana Ruiz' },
  { id: 'kai', name: 'Kai Tanaka' },
  { id: 'lea', name: 'Lea Brandt' },
]

const defaultRequests: FeatureRequest[] = [
  {
    id: 'dark-mode',
    title: 'Dark mode for the mobile app',
    description: 'The desktop app has it; the phone blinds me at night.',
    status: 'progress',
    votes: 412,
    authorId: 'ana',
    createdAt: days(60),
    comments: [
      {
        id: 'c1',
        authorId: 'kai',
        body: 'Please follow the system setting too.',
        createdAt: days(40),
        replies: [
          {
            id: 'c2',
            authorId: 'lea',
            body: '@Kai it will, with a manual override.',
            createdAt: days(39),
          },
        ],
      },
    ],
  },
  {
    id: 'csv',
    title: 'Export a board to CSV',
    description: 'For the monthly report our finance team builds by hand.',
    status: 'planned',
    votes: 256,
    voted: true,
    authorId: 'kai',
    createdAt: days(30),
  },
  {
    id: 'recurring',
    title: 'Recurring tasks',
    description: 'Every Monday, every first of the month, and so on.',
    status: 'review',
    votes: 198,
    authorId: 'lea',
    createdAt: days(12),
  },
  {
    id: 'calendar',
    title: 'Two-way Google Calendar sync',
    description: 'Due dates on my calendar, and moving them there moves the task.',
    status: 'review',
    votes: 87,
    authorId: 'ana',
    createdAt: days(3),
  },
  {
    id: 'shortcuts',
    title: 'Keyboard shortcuts for everything',
    status: 'shipped',
    votes: 341,
    authorId: 'kai',
    createdAt: days(120),
  },
]

const defaultLabels: Roadmap04Labels = {
  review: 'Under review',
  planned: 'Planned',
  progress: 'In progress',
  shipped: 'Shipped',
  search: 'Search ideas or suggest a new one',
  details: 'Details (optional)',
  post: 'Post idea',
  posting: 'Posting…',
  posted: 'Your idea is on the board.',
  postError: 'Your idea did not go through. Try again in a moment.',
  filter: 'Filter by status',
  all: 'All',
  sort: 'Sort',
  top: 'Top',
  newest: 'New',
  vote: 'Vote for {title}, {count} votes',
  comments: 'comments',
  empty: 'No ideas match. Post yours.',
  voteError: 'Your vote could not be saved. Try again in a moment.',
}

const statuses: FeatureRequestStatus[] = ['review', 'planned', 'progress', 'shipped']

/** Status dots use the chart colours, so a theme recolours them too. */
const statusTone: Record<FeatureRequestStatus, string> = {
  review: 'bg-muted-foreground',
  planned: 'bg-chart-3',
  progress: 'bg-chart-1',
  shipped: 'bg-chart-2',
}

const fill = (template: string, values: Record<string, string | number>) =>
  template.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ''))

const time = (value: Date | string | number) => new Date(value).getTime()

/** Adds a comment at the top level, or as a reply to `parentId`. */
const addComment = (list: ThreadComment[], comment: ThreadComment, parentId?: string) =>
  parentId
    ? list.map((c) => (c.id === parentId ? { ...c, replies: [...(c.replies ?? []), comment] } : c))
    : [...list, comment]

const chip =
  'relative pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))] inline-flex h-8 items-center gap-2 rounded-full border px-3 font-medium text-sm outline-none transition-colors duration-(--duration-fast,150ms) focus-visible:ring-[3px] focus-visible:ring-ring/50'

/**
 * A feature request board ranked by votes. One field searches the ideas and, when yours is not
 * there yet, posts it. Rows slide to their new rank when a vote changes the order. A row opens a
 * side sheet with the whole request and its comment thread.
 */
function Roadmap04({
  eyebrow,
  title = 'Feature requests',
  description = 'Vote for the ideas you want most. The top of the list shapes our roadmap.',
  requests = defaultRequests,
  users = defaultUsers,
  currentUserId = 'me',
  onVote,
  onPost = () => new Promise<void>((resolve) => setTimeout(resolve, 600)),
  onComment,
  locale,
  labels: labelsProp,
  className,
  ...props
}: Roadmap04Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const headingId = React.useId()
  const searchId = React.useId()
  const detailsId = React.useId()
  const reduced = useReducedMotion()
  const listRef = React.useRef<HTMLUListElement>(null)
  const tops = React.useRef(new Map<string, number>())

  const [query, setQuery] = React.useState('')
  const [details, setDetails] = React.useState('')
  const [posting, setPosting] = React.useState(false)
  const [postError, setPostError] = React.useState<string | null>(null)
  const [announce, setAnnounce] = React.useState('')
  const [status, setStatus] = React.useState<FeatureRequestStatus | null>(null)
  const [sort, setSort] = React.useState<'top' | 'newest'>('top')
  // Kept apart from `requests`, so fresh data from the server keeps its own counts.
  const [posted, setPosted] = React.useState<FeatureRequest[]>([])
  const [voted, setVoted] = React.useState<Record<string, boolean>>({})
  const [voteError, setVoteError] = React.useState(false)
  const [threads, setThreads] = React.useState<Record<string, ThreadComment[]>>({})
  const [openId, setOpenId] = React.useState<string | null>(null)

  const all = [...posted, ...requests]
  const isVoted = (r: FeatureRequest) => voted[r.id] ?? !!r.voted
  const countOf = (r: FeatureRequest) =>
    r.votes + (isVoted(r) === !!r.voted ? 0 : isVoted(r) ? 1 : -1)
  const commentsOf = (r: FeatureRequest) => threads[r.id] ?? r.comments ?? []
  const commentCount = (r: FeatureRequest) =>
    commentsOf(r).reduce((n, c) => n + 1 + (c.replies?.length ?? 0), 0)

  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  const shown = all
    .filter((r) => !status || r.status === status)
    .filter((r) => {
      const text = `${r.title} ${r.description ?? ''}`.toLowerCase()
      return words.every((w) => text.includes(w))
    })
    .sort((a, b) =>
      sort === 'top' ? countOf(b) - countOf(a) : time(b.createdAt) - time(a.createdAt),
    )
  const order = shown.map((r) => r.id).join()
  const open = all.find((r) => r.id === openId)

  // Rows slide from where they were to their new rank (FLIP), and new rows grow in.
  React.useLayoutEffect(() => {
    const list = listRef.current
    if (!list || !order) return
    const next = new Map<string, number>()
    for (const row of list.querySelectorAll<HTMLElement>('[data-request]')) {
      const id = row.dataset.request as string
      const top = row.offsetTop
      next.set(id, top)
      const before = tops.current.get(id)
      if (reduced || typeof row.animate !== 'function' || tops.current.size === 0) continue
      if (before === undefined) {
        row.animate(
          [
            { opacity: 0, transform: 'scale(0.97)' },
            { opacity: 1, transform: 'none' },
          ],
          {
            duration: 320,
            easing: 'ease-out',
          },
        )
      } else if (before !== top) {
        row.animate(
          [{ transform: `translateY(${before - top}px)` }, { transform: 'translateY(0)' }],
          { duration: 420, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
        )
      }
    }
    tops.current = next
  }, [order, reduced])

  const vote = async (r: FeatureRequest) => {
    const was = isVoted(r)
    setVoted((prev) => ({ ...prev, [r.id]: !was }))
    setVoteError(false)
    try {
      await onVote?.(r.id, !was)
    } catch {
      setVoted((prev) => ({ ...prev, [r.id]: was }))
      setVoteError(true)
    }
  }

  const post = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const idea = { title: query.trim(), details: details.trim() }
    if (!idea.title || posting) return
    setPosting(true)
    setPostError(null)
    setAnnounce('')
    try {
      await onPost(idea)
      setPosted((prev) => [
        {
          id: `idea-${Date.now()}`,
          title: idea.title,
          description: idea.details || undefined,
          status: 'review',
          votes: 1,
          voted: true,
          authorId: currentUserId,
          createdAt: new Date(),
        },
        ...prev,
      ])
      setQuery('')
      setDetails('')
      setStatus(null)
      // Under Top a one-vote idea lands at the bottom; New puts it where its author is looking.
      setSort('newest')
      // Under Top a one-vote idea lands at the bottom; New puts it where its author is looking.
      setSort('newest')
      setAnnounce(labels.posted)
    } catch (err) {
      setPostError(err instanceof Error && err.message ? err.message : labels.postError)
    } finally {
      setPosting(false)
    }
  }

  const comment = (r: FeatureRequest, body: string, parentId?: string) => {
    const created: ThreadComment = {
      id: `c-${Date.now()}`,
      authorId: currentUserId,
      body,
      createdAt: new Date(),
    }
    setThreads((prev) => ({
      ...prev,
      [r.id]: addComment(prev[r.id] ?? r.comments ?? [], created, parentId),
    }))
    onComment?.(r.id, body, parentId)
  }

  const statusBadge = (s: FeatureRequestStatus) => (
    <span className="inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 font-medium text-xs">
      <span aria-hidden className={cn('size-1.5 rounded-full', statusTone[s])} />
      {labels[s]}
    </span>
  )

  const voteButton = (r: FeatureRequest, large = false) => {
    const pressed = isVoted(r)
    const count = countOf(r)
    return (
      <button
        type="button"
        aria-pressed={pressed}
        aria-label={fill(labels.vote, { title: r.title, count })}
        onClick={() => vote(r)}
        className={cn(
          'relative z-10 flex shrink-0 flex-col items-center justify-center rounded-xl border font-semibold text-sm tabular-nums outline-none transition-colors duration-(--duration-fast,150ms) focus-visible:ring-[3px] focus-visible:ring-ring/50',
          large ? 'h-12 flex-row gap-1.5 px-4' : 'size-12 pointer-coarse:size-14',
          pressed
            ? 'border-primary bg-primary text-primary-foreground'
            : 'bg-background hover:bg-accent',
        )}
      >
        <ChevronUpIcon aria-hidden className="size-4" />
        {count}
      </button>
    )
  }

  return (
    <section
      data-slot="block-roadmap-04"
      aria-labelledby={headingId}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto max-w-3xl px-6 py-16 @3xl:py-24">
        {eyebrow != null && (
          <p className="mb-3 text-eyebrow text-muted-foreground uppercase">{eyebrow}</p>
        )}
        <h2 id={headingId} className="text-balance text-title">
          {title}
        </h2>
        {description != null && (
          <p className="mt-4 text-pretty text-lead text-muted-foreground">{description}</p>
        )}

        <form
          onSubmit={post}
          className="mt-8 rounded-2xl border bg-card p-2 shadow-xs focus-within:ring-[3px] focus-within:ring-ring/50"
        >
          <div className="flex items-center gap-2 px-2">
            <SearchIcon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
            <label htmlFor={searchId} className="sr-only">
              {labels.search}
            </label>
            <input
              id={searchId}
              type="search"
              value={query}
              placeholder={labels.search}
              autoComplete="off"
              onChange={(event) => setQuery(event.target.value)}
              className="h-11 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground"
            />
          </div>
          {query.trim() && (
            <div className="flex flex-col gap-2 border-t p-2 pt-3 duration-(--duration-normal,200ms) animate-in fade-in-0 slide-in-from-top-1 motion-reduce:animate-none">
              <label htmlFor={detailsId} className="sr-only">
                {labels.details}
              </label>
              <Textarea
                id={detailsId}
                rows={2}
                value={details}
                placeholder={labels.details}
                onChange={(event) => setDetails(event.target.value)}
                className="resize-none"
              />
              {postError && (
                <p role="alert" className="text-destructive text-sm">
                  {postError}
                </p>
              )}
              <Button type="submit" loading={posting} className="self-end">
                {posting ? labels.posting : labels.post}
              </Button>
            </div>
          )}
        </form>
        <p role="status" className="sr-only">
          {announce}
        </p>

        <div className="mt-6 flex flex-col gap-3 @xl:flex-row @xl:items-center @xl:justify-between">
          {/* biome-ignore lint/a11y/useSemanticElements: a fieldset would bring a border and a legend to undo */}
          <div role="group" aria-label={labels.filter} className="flex flex-wrap gap-2">
            {[null, ...statuses].map((s) => {
              const pressed = status === s
              const count = all.filter((r) => !s || r.status === s).length
              return (
                <button
                  key={s ?? '*'}
                  type="button"
                  aria-pressed={pressed}
                  onClick={() => setStatus(s)}
                  className={cn(
                    chip,
                    pressed
                      ? 'border-foreground bg-foreground text-background'
                      : 'text-muted-foreground hover:bg-accent hover:text-foreground',
                  )}
                >
                  {s && <span aria-hidden className={cn('size-2 rounded-full', statusTone[s])} />}
                  {s ? labels[s] : labels.all}
                  <span className="tabular-nums opacity-70">{count}</span>
                </button>
              )
            })}
          </div>
          <SegmentedControl
            aria-label={labels.sort}
            size="sm"
            value={sort}
            onValueChange={(next) => setSort(next as 'top' | 'newest')}
            className="shrink-0"
          >
            <SegmentedControlItem value="top">{labels.top}</SegmentedControlItem>
            <SegmentedControlItem value="newest">{labels.newest}</SegmentedControlItem>
          </SegmentedControl>
        </div>

        {voteError && (
          <p role="alert" className="mt-4 text-destructive text-sm">
            {labels.voteError}
          </p>
        )}

        {shown.length === 0 ? (
          <p className="mt-6 rounded-2xl border border-dashed px-6 py-10 text-center text-muted-foreground">
            {labels.empty}
          </p>
        ) : (
          <ul ref={listRef} className="relative mt-6 flex flex-col gap-2">
            {shown.map((r) => (
              <li
                key={r.id}
                data-request={r.id}
                className="relative flex items-start gap-4 rounded-2xl border bg-card p-4 text-card-foreground transition-colors duration-(--duration-fast,150ms) has-[[data-open]:hover]:bg-accent/50"
              >
                {voteButton(r)}
                <div className="min-w-0 flex-1">
                  <h3 className="font-medium">
                    {/* The ::after stretches over the row, so the whole card opens it. */}
                    <button
                      type="button"
                      data-open
                      onClick={() => setOpenId(r.id)}
                      className="rounded-sm text-left outline-none after:absolute after:inset-0 after:rounded-2xl focus-visible:after:ring-[3px] focus-visible:after:ring-ring/50"
                    >
                      {r.title}
                    </button>
                  </h3>
                  {r.description && (
                    <p className="mt-1 line-clamp-1 text-muted-foreground text-sm">
                      {r.description}
                    </p>
                  )}
                  <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-caption text-muted-foreground">
                    {statusBadge(r.status)}
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <MessageSquareIcon aria-hidden className="size-3.5" />
                      {commentCount(r)}
                      <span className="sr-only">{labels.comments}</span>
                    </span>
                    <RelativeTime date={r.createdAt} locale={locale} />
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <Drawer open={open != null} onOpenChange={(next) => !next && setOpenId(null)}>
        <DrawerContent side="right" className="w-full max-w-md">
          {open && (
            <>
              <DrawerHeader className="pt-6">
                <div className="mb-2">{statusBadge(open.status)}</div>
                <DrawerTitle>{open.title}</DrawerTitle>
                {open.description && <DrawerDescription>{open.description}</DrawerDescription>}
                <p className="text-caption text-muted-foreground">
                  {users.find((u) => u.id === open.authorId)?.name}
                  {' · '}
                  <RelativeTime date={open.createdAt} locale={locale} />
                </p>
                <div className="mt-3">{voteButton(open, true)}</div>
              </DrawerHeader>
              <DrawerBody>
                <CommentThread
                  comments={commentsOf(open)}
                  users={users}
                  currentUserId={currentUserId}
                  locale={locale}
                  onComment={(body, parentId) => comment(open, body, parentId)}
                />
              </DrawerBody>
            </>
          )}
        </DrawerContent>
      </Drawer>
    </section>
  )
}

export { Roadmap04 }
