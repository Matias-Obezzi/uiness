'use client'

import { CheckIcon, ChevronLeftIcon, ChevronRightIcon, PencilLineIcon } from 'lucide-react'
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
import { ChipGroup, ChipGroupItem } from '@/components/ui/chip-group'
import { DatePicker } from '@/components/ui/date-picker'
import { Kanban, KanbanCard, KanbanColumn } from '@/components/ui/kanban'
import { Label } from '@/components/ui/label'
import { NativeSelect } from '@/components/ui/native-select'
import { cn } from '@/lib/utils'

export interface ContentChannel {
  id: string
  name: string
  /** Any CSS color. */
  color: string
}

export type PostStatus = 'draft' | 'scheduled' | 'published'

export interface ContentPost {
  id: string
  title: string
  /** The `id` of its channel. */
  channel: string
  status: PostStatus
  /** When it goes out. Moving it to another day keeps the time. */
  date: Date
}

export interface Calendar05Labels {
  title: string
  previousMonth: string
  nextMonth: string
  today: string
  channels: string
  status: Record<PostStatus, string>
  statusField: string
  date: string
  /** The panel, before a post is picked. */
  pick: string
  /** What a screen reader calls a post. */
  post: string
  picked: (title: string) => string
  over: (day: string) => string
  moved: (title: string, day: string) => string
  cancelled: (title: string) => string
}

export interface Calendar05Props extends Omit<React.ComponentProps<'section'>, 'onChange'> {
  channels?: ContentChannel[]
  /** Read once, on mount; the block keeps the moves and status changes after that. */
  posts?: ContentPost[]
  /** Called with a post after it moves to another day or changes status. */
  onChange?: (post: ContentPost) => void
  locale?: string
  labels?: Partial<Calendar05Labels>
}

const defaultLabels: Calendar05Labels = {
  title: 'Content calendar',
  previousMonth: 'Previous month',
  nextMonth: 'Next month',
  today: 'Today',
  channels: 'Channels',
  status: { draft: 'Draft', scheduled: 'Scheduled', published: 'Published' },
  statusField: 'Status',
  date: 'Date',
  pick: 'Pick a post to see it here. Drag posts to another day to reschedule them.',
  post: 'post',
  picked: (title) => `Picked up ${title}. Arrows move it to another day, space drops it.`,
  over: (day) => `Over ${day}.`,
  moved: (title, day) => `${title} moved to ${day}.`,
  cancelled: (title) => `${title} put back.`,
}

const defaultChannels: ContentChannel[] = [
  { id: 'instagram', name: 'Instagram', color: 'var(--chart-1)' },
  { id: 'linkedin', name: 'LinkedIn', color: 'var(--chart-2)' },
  { id: 'blog', name: 'Blog', color: 'var(--chart-3)' },
  { id: 'newsletter', name: 'Newsletter', color: 'var(--chart-4)' },
]

/** A month of posts around the day the block is shown, so the default never looks stale. */
function makeDefaults(): ContentPost[] {
  const today = startOfDay(new Date())
  const plan: [number, number, string, string, PostStatus?][] = [
    [-9, 10, 'instagram', 'Behind the scenes: studio tour'],
    [-7, 9, 'blog', 'How we design for keyboard users'],
    [-6, 12, 'linkedin', 'We are hiring two engineers'],
    [-3, 8, 'newsletter', 'Monthly digest #18'],
    [-2, 17, 'instagram', 'Customer story: Northwind'],
    [-1, 11, 'linkedin', 'Quarter in numbers'],
    [1, 10, 'instagram', 'Launch teaser'],
    [2, 9, 'blog', 'Release notes: version 4', 'draft'],
    [2, 15, 'linkedin', 'Launch announcement'],
    [4, 8, 'newsletter', 'Launch week special'],
    [6, 18, 'instagram', 'Live Q&A reminder'],
    [8, 10, 'blog', 'Migrating in ten minutes', 'draft'],
    [11, 12, 'linkedin', 'Meet the team: support'],
    [13, 9, 'instagram', 'Tips carousel', 'draft'],
    [15, 8, 'newsletter', 'Monthly digest #19', 'draft'],
    [18, 14, 'blog', 'Year in review', 'draft'],
  ]
  return plan.map(([day, hour, channel, title, status], i) => {
    const date = addDays(today, day)
    date.setHours(hour)
    return {
      id: `post-${i}`,
      title,
      channel,
      date,
      status: day < 0 ? 'published' : (status ?? 'scheduled'),
    }
  })
}

const statusIcon: Record<PostStatus, React.ReactNode> = {
  draft: <PencilLineIcon aria-hidden className="size-3" />,
  scheduled: null,
  published: <CheckIcon aria-hidden className="size-3" />,
}

/**
 * An editorial calendar: a month of posts, colored by channel and marked by status. Drag a post
 * to another day, or pick it up with space and move it with the arrows, to reschedule it; the
 * panel beside the month changes its status or sends it to any date.
 */
function Calendar05({
  channels = defaultChannels,
  posts: initialPosts,
  onChange,
  locale,
  labels: labelsProp,
  className,
  ...props
}: Calendar05Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const id = React.useId()
  const [posts, setPosts] = React.useState(() => initialPosts ?? makeDefaults())
  const [month, setMonth] = React.useState(() => startOfMonth(new Date()))
  const [visible, setVisible] = React.useState(() => channels.map((c) => c.id))
  const [selectedId, setSelectedId] = React.useState<string | null>(null)
  const selected = posts.find((p) => p.id === selectedId)

  const fmt = {
    month: new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }),
    weekday: new Intl.DateTimeFormat(locale, { weekday: 'short' }),
    day: new Intl.DateTimeFormat(locale, { weekday: 'long', month: 'long', day: 'numeric' }),
    short: new Intl.DateTimeFormat(locale, { weekday: 'short', month: 'short', day: 'numeric' }),
    time: new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit' }),
  }
  const colorOf = (channel: string) => channels.find((c) => c.id === channel)?.color
  const nameOf = (channel: string) => channels.find((c) => c.id === channel)?.name ?? channel
  const titleOf = (postId: string) => posts.find((p) => p.id === postId)?.title ?? postId
  const dayOf = (key: string) => fmt.day.format(new Date(`${key}T00:00`))

  const gridStart = addDays(month, -((month.getDay() + 6) % 7))
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()
  const weeks = Math.ceil((((month.getDay() + 6) % 7) + daysInMonth) / 7)
  const days = Array.from({ length: weeks * 7 }, (_, i) => addDays(gridStart, i))
  const order = days.map(dateKey)
  const groups: Record<string, string[]> = Object.fromEntries(order.map((k) => [k, []]))
  for (const post of [...posts].sort((a, b) => a.date.getTime() - b.date.getTime())) {
    if (visible.includes(post.channel)) groups[dateKey(post.date)]?.push(post.id)
  }

  const update = (postId: string, change: Partial<ContentPost>) => {
    const post = posts.find((p) => p.id === postId)
    if (!post) return
    const next = { ...post, ...change }
    setPosts((list) => list.map((p) => (p.id === postId ? next : p)))
    onChange?.(next)
  }
  const moveTo = (postId: string, day: Date) => {
    const post = posts.find((p) => p.id === postId)
    if (!post || isSameDay(post.date, day)) return
    const date = new Date(day)
    date.setHours(post.date.getHours(), post.date.getMinutes())
    update(postId, { date })
  }

  return (
    <section
      data-slot="block-calendar-05"
      aria-labelledby={`${id}-title`}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto max-w-7xl px-4 py-10 @xl:px-6">
        <div className="grid overflow-clip rounded-2xl border bg-card shadow-sm @5xl:grid-cols-[minmax(0,1fr)_17rem]">
          <div className="grid min-w-0 content-start gap-4 p-4 @xl:p-5">
            <div className="flex flex-wrap items-center gap-2">
              <h2 id={`${id}-title`} className="text-subheading">
                {labels.title}
              </h2>
              <p aria-live="polite" className="me-auto text-muted-foreground">
                {fmt.month.format(month)}
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setMonth(startOfMonth(new Date()))}
              >
                {labels.today}
              </Button>
              <Button
                variant="ghost"
                size="icon"
                aria-label={labels.previousMonth}
                onClick={() => setMonth(addMonths(month, -1))}
              >
                <ChevronLeftIcon />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                aria-label={labels.nextMonth}
                onClick={() => setMonth(addMonths(month, 1))}
              >
                <ChevronRightIcon />
              </Button>
            </div>

            <ChipGroup
              type="multiple"
              size="sm"
              aria-label={labels.channels}
              value={visible}
              onValueChange={setVisible}
              className="flex-wrap"
            >
              {channels.map((c) => (
                <ChipGroupItem
                  key={c.id}
                  value={c.id}
                  icon={
                    <span
                      aria-hidden
                      className="size-2 rounded-full"
                      style={{ background: c.color }}
                    />
                  }
                >
                  {c.name}
                </ChipGroupItem>
              ))}
            </ChipGroup>

            <div className="overflow-hidden rounded-lg border">
              <div aria-hidden className="hidden grid-cols-7 border-b bg-muted/40 @2xl:grid">
                {days.slice(0, 7).map((d) => (
                  <span
                    key={d.getDay()}
                    className="py-1.5 text-center text-muted-foreground text-xs"
                  >
                    {fmt.weekday.format(d)}
                  </span>
                ))}
              </div>
              <Kanban
                groups={groups}
                order={order}
                onChange={(_, change) =>
                  moveTo(change.id, new Date(`${change.to.containerId}T00:00`))
                }
                roleDescription={labels.post}
                announcements={{
                  start: ({ id: postId }) => labels.picked(titleOf(postId)),
                  move: ({ to }) => labels.over(dayOf(to.containerId)),
                  drop: ({ id: postId, to }) =>
                    labels.moved(titleOf(postId), dayOf(to.containerId)),
                  cancel: ({ id: postId }) => labels.cancelled(titleOf(postId)),
                }}
                className="grid items-stretch gap-px overflow-visible bg-border @2xl:grid-cols-7"
              >
                {(key, ids) => {
                  const d = new Date(`${key}T00:00`)
                  const outside = !isSameMonth(d, month)
                  const today = isSameDay(d, new Date())
                  return (
                    <KanbanColumn
                      key={key}
                      id={key}
                      data-outside={outside || undefined}
                      data-empty={ids.length ? undefined : ''}
                      title={
                        <>
                          <span className="normal-case @2xl:hidden">{fmt.short.format(d)}</span>
                          <span
                            className={cn(
                              'hidden size-6 items-center justify-center rounded-full tabular-nums @2xl:inline-flex',
                              today && 'bg-primary font-semibold text-primary-foreground',
                            )}
                          >
                            <span aria-hidden>{d.getDate()}</span>
                            <span className="sr-only">{fmt.day.format(d)}</span>
                          </span>
                        </>
                      }
                      className={cn(
                        'w-auto min-w-0 gap-1 rounded-none border-0 bg-background p-1.5 @2xl:min-h-28',
                        'data-empty:hidden data-outside:hidden data-outside:bg-muted/40 @2xl:data-empty:flex @2xl:data-outside:flex',
                      )}
                    >
                      {ids.map((postId) => {
                        const post = posts.find((p) => p.id === postId)
                        if (!post) return null
                        return (
                          <KanbanCard
                            key={postId}
                            id={postId}
                            data-status={post.status}
                            data-selected={postId === selectedId || undefined}
                            onClick={() => setSelectedId(postId)}
                            onFocus={() => setSelectedId(postId)}
                            style={{ '--post-color': colorOf(post.channel) } as React.CSSProperties}
                            className={cn(
                              'flex-col items-stretch gap-0.5 border-s-2 border-s-(--post-color) p-1.5 text-xs shadow-none',
                              'data-[status=draft]:border-dashed data-[status=published]:opacity-70',
                              'data-selected:ring-2 data-selected:ring-ring/40',
                            )}
                          >
                            <span className="flex items-center gap-1 text-muted-foreground tabular-nums">
                              {fmt.time.format(post.date)}
                              {statusIcon[post.status]}
                              <span className="sr-only">
                                , {nameOf(post.channel)}, {labels.status[post.status]}
                              </span>
                            </span>
                            <span className="line-clamp-2 font-medium leading-snug">
                              {post.title}
                            </span>
                          </KanbanCard>
                        )
                      })}
                    </KanbanColumn>
                  )
                }}
              </Kanban>
            </div>
          </div>

          <aside
            aria-label={selected?.title ?? labels.pick}
            className="grid content-start gap-4 border-t p-4 @5xl:border-s @5xl:border-t-0 @xl:p-5"
          >
            {selected ? (
              <>
                <div className="grid gap-1">
                  <p className="flex items-center gap-2 text-muted-foreground text-xs">
                    <span
                      aria-hidden
                      className="size-2 rounded-full"
                      style={{ background: colorOf(selected.channel) }}
                    />
                    {nameOf(selected.channel)}
                  </p>
                  <h3 className="font-semibold leading-snug">{selected.title}</h3>
                  <p className="text-muted-foreground text-sm">
                    {fmt.day.format(selected.date)} · {fmt.time.format(selected.date)}
                  </p>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor={`${id}-status`}>{labels.statusField}</Label>
                  <NativeSelect
                    id={`${id}-status`}
                    value={selected.status}
                    onChange={(e) => update(selected.id, { status: e.target.value as PostStatus })}
                    className="w-full"
                  >
                    {(Object.keys(labels.status) as PostStatus[]).map((s) => (
                      <option key={s} value={s}>
                        {labels.status[s]}
                      </option>
                    ))}
                  </NativeSelect>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor={`${id}-date`}>{labels.date}</Label>
                  <DatePicker
                    id={`${id}-date`}
                    aria-label={`${labels.date}, ${fmt.day.format(selected.date)}`}
                    value={selected.date}
                    onValueChange={(d) => {
                      if (!d) return
                      moveTo(selected.id, d)
                      setMonth(startOfMonth(d))
                    }}
                    locale={locale}
                    className="w-full"
                  />
                </div>
              </>
            ) : (
              <p className="text-muted-foreground text-sm">{labels.pick}</p>
            )}
          </aside>
        </div>
      </div>
    </section>
  )
}

export { Calendar05 }
