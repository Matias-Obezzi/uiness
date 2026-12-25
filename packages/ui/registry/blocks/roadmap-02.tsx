'use client'

import { CheckIcon, ChevronLeftIcon, ChevronRightIcon } from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { useInView } from '@/hooks/use-in-view'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { cn } from '@/lib/utils'

export interface RoadmapMilestone {
  id: string
  title: string
  description?: React.ReactNode
  /** The quarter it lands in, one of `quarters`. */
  quarter: string
  /** How far along it is, 0 to 100. 100 reads as done, 0 as planned. */
  progress: number
  /** A short label above the title, like `Mobile`. */
  tag?: string
}

export interface Roadmap02Labels {
  /** Accessible name of the scrolling row of quarters. */
  region: string
  previous: string
  next: string
  /** The badge on the current quarter. */
  now: string
  planned: string
  progress: string
  done: string
  /** Under a quarter's bar. `{done}` and `{total}` are replaced. */
  summary: string
}

export interface Roadmap02Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  /** An optional small line above the heading. Off unless you pass one. */
  eyebrow?: React.ReactNode | null
  title?: React.ReactNode
  /** The lead under the heading. `null` hides it. */
  description?: React.ReactNode | null
  /** The columns, in order. */
  quarters?: string[]
  /** The quarter we are in. It is marked and scrolled into view on load. */
  current?: string
  milestones?: RoadmapMilestone[]
  labels?: Partial<Roadmap02Labels>
}

const defaultMilestones: RoadmapMilestone[] = [
  {
    id: 'views',
    title: 'Saved views',
    description: 'Keep a filter and a sort under a name.',
    quarter: 'Q3 2026',
    progress: 100,
    tag: 'Workflow',
  },
  {
    id: 'api',
    title: 'REST API v2',
    description: 'Cursor pagination and bulk writes.',
    quarter: 'Q3 2026',
    progress: 100,
    tag: 'API',
  },
  {
    id: 'sso',
    title: 'SAML single sign on',
    description: 'Okta, Entra ID and Google Workspace.',
    quarter: 'Q4 2026',
    progress: 100,
    tag: 'Security',
  },
  {
    id: 'audit',
    title: 'Audit log export',
    description: 'Stream every event to your SIEM.',
    quarter: 'Q4 2026',
    progress: 80,
    tag: 'Security',
  },
  {
    id: 'summaries',
    title: 'Thread summaries',
    description: 'A short recap on top of long discussions.',
    quarter: 'Q1 2027',
    progress: 45,
    tag: 'AI',
  },
  {
    id: 'widgets',
    title: 'Home screen widgets',
    description: 'Today’s tasks without opening the app.',
    quarter: 'Q1 2027',
    progress: 20,
    tag: 'Mobile',
  },
  {
    id: 'offline',
    title: 'Offline mode',
    description: 'Work on a plane, sync when you land.',
    quarter: 'Q2 2027',
    progress: 5,
    tag: 'Mobile',
  },
  {
    id: 'webhooks',
    title: 'Webhooks for every event',
    description: 'Signed requests within a second.',
    quarter: 'Q3 2027',
    progress: 0,
    tag: 'API',
  },
  {
    id: 'marketplace',
    title: 'Plugin marketplace',
    description: 'Install what others built in one click.',
    quarter: 'Q4 2027',
    progress: 0,
    tag: 'Platform',
  },
]

const defaultLabels: Roadmap02Labels = {
  region: 'Quarters',
  previous: 'Previous quarter',
  next: 'Next quarter',
  now: 'Now',
  planned: 'Planned',
  progress: 'In progress',
  done: 'Done',
  summary: '{done} of {total} done',
}

const fill = (template: string, values: Record<string, string | number>) =>
  template.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ''))

const statusOf = (progress: number) =>
  progress >= 100 ? 'done' : progress > 0 ? 'progress' : 'planned'

/**
 * A year of quarters side by side on a row that scrolls and snaps to each quarter. Drag it with
 * the mouse, swipe it, use the arrow keys or the buttons; it opens on the current quarter. Each
 * milestone shows how far along it is, and the bars fill in as the row comes into view.
 */
function Roadmap02({
  eyebrow,
  title = 'The year ahead',
  description = 'Where each milestone stands, quarter by quarter.',
  quarters = ['Q3 2026', 'Q4 2026', 'Q1 2027', 'Q2 2027', 'Q3 2027', 'Q4 2027'],
  current = 'Q4 2026',
  milestones = defaultMilestones,
  labels: labelsProp,
  className,
  ...props
}: Roadmap02Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const headingId = React.useId()
  const reduced = useReducedMotion()
  const scrollerRef = React.useRef<HTMLElement>(null)
  const inView = useInView(scrollerRef, { amount: 0.3 })
  const [edges, setEdges] = React.useState({ start: true, end: false })
  const [dragging, setDragging] = React.useState(false)
  const drag = React.useRef<{ x: number; left: number; moved: boolean } | null>(null)
  const suppressClick = React.useRef(false)

  const columns = () => [
    ...(scrollerRef.current?.querySelectorAll<HTMLElement>('[data-quarter]') ?? []),
  ]
  const offsetOf = (el: HTMLElement) => {
    const scroller = scrollerRef.current
    const pad = scroller ? Number.parseFloat(getComputedStyle(scroller).scrollPaddingLeft) || 0 : 0
    return el.offsetLeft - pad
  }
  const nearest = () => {
    const left = scrollerRef.current?.scrollLeft ?? 0
    const list = columns()
    let best = 0
    for (const [i, el] of list.entries()) {
      if (Math.abs(offsetOf(el) - left) < Math.abs(offsetOf(list[best] as HTMLElement) - left))
        best = i
    }
    return best
  }
  const scrollToColumn = (index: number, smooth = !reduced) => {
    const el = columns()[index]
    const scroller = scrollerRef.current
    if (!el || !scroller) return
    if (typeof scroller.scrollTo === 'function')
      scroller.scrollTo({ left: offsetOf(el), behavior: smooth ? 'smooth' : 'auto' })
    else scroller.scrollLeft = offsetOf(el)
  }

  React.useEffect(() => {
    const scroller = scrollerRef.current
    if (!scroller) return
    const update = () => {
      const max = scroller.scrollWidth - scroller.clientWidth
      setEdges({ start: scroller.scrollLeft <= 1, end: scroller.scrollLeft >= max - 1 })
    }
    update()
    scroller.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      scroller.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [])

  // Open on the current quarter, without a scroll the reader would see.
  React.useEffect(() => {
    const scroller = scrollerRef.current
    const el = scroller?.querySelector<HTMLElement>('[data-current]')
    if (!scroller || !el) return
    const pad = Number.parseFloat(getComputedStyle(scroller).scrollPaddingLeft) || 0
    scroller.scrollLeft = el.offsetLeft - pad
  }, [])

  // Mouse only: touch and pens already scroll the row natively.
  const onPointerDown = (event: React.PointerEvent<HTMLElement>) => {
    if (event.pointerType !== 'mouse' || event.button !== 0) return
    drag.current = { x: event.clientX, left: event.currentTarget.scrollLeft, moved: false }
  }
  const onPointerMove = (event: React.PointerEvent<HTMLElement>) => {
    const state = drag.current
    if (!state) return
    const dx = event.clientX - state.x
    if (!state.moved && Math.abs(dx) > 4) {
      state.moved = true
      event.currentTarget.setPointerCapture?.(event.pointerId)
      setDragging(true)
    }
    if (state.moved) event.currentTarget.scrollLeft = state.left - dx
  }
  const endDrag = () => {
    const state = drag.current
    drag.current = null
    if (!state?.moved) return
    // A drag ends on a click; it must not open a link under the pointer.
    suppressClick.current = true
    setDragging(false)
    scrollToColumn(nearest())
  }

  const byQuarter = new Map(quarters.map((q) => [q, [] as RoadmapMilestone[]]))
  for (const m of milestones) byQuarter.get(m.quarter)?.push(m)

  return (
    <section
      data-slot="block-roadmap-02"
      aria-labelledby={headingId}
      className={cn('@container w-full', className)}
      {...props}
    >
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
          <div className="flex shrink-0 gap-2">
            <Button
              variant="outline"
              size="icon"
              aria-label={labels.previous}
              disabled={edges.start}
              onClick={() => scrollToColumn(Math.max(0, nearest() - 1))}
            >
              <ChevronLeftIcon aria-hidden />
            </Button>
            <Button
              variant="outline"
              size="icon"
              aria-label={labels.next}
              disabled={edges.end}
              onClick={() => scrollToColumn(Math.min(quarters.length - 1, nearest() + 1))}
            >
              <ChevronRightIcon aria-hidden />
            </Button>
          </div>
        </div>

        <section
          ref={scrollerRef}
          aria-label={labels.region}
          // biome-ignore lint/a11y/noNoninteractiveTabindex: a scroller must take focus so the arrow keys move it
          tabIndex={0}
          data-dragging={dragging || undefined}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onClickCapture={(event) => {
            if (!suppressClick.current) return
            suppressClick.current = false
            event.preventDefault()
            event.stopPropagation()
          }}
          className="relative -mx-6 mt-10 snap-x [mask-image:linear-gradient(to_right,transparent,black_1.5rem,black_calc(100%-1.5rem),transparent)] snap-mandatory scroll-px-6 overflow-x-auto rounded-xl pb-4 outline-none [scrollbar-width:thin] focus-visible:ring-[3px] focus-visible:ring-ring/50 cursor-grab data-dragging:cursor-grabbing data-dragging:snap-none data-dragging:select-none"
        >
          <ol className="flex w-max gap-4 px-6">
            {quarters.map((quarter) => {
              const items = byQuarter.get(quarter) ?? []
              const done = items.filter((m) => m.progress >= 100).length
              const overall = items.length
                ? items.reduce((sum, m) => sum + m.progress, 0) / items.length
                : 0
              const isCurrent = quarter === current
              return (
                <li
                  key={quarter}
                  data-quarter
                  data-current={isCurrent || undefined}
                  aria-current={isCurrent ? 'date' : undefined}
                  className="flex w-[min(19rem,calc(100cqw-4.5rem))] shrink-0 snap-start flex-col gap-4"
                >
                  {/* The rail: one segment per quarter, so they join into a line across the row. */}
                  <div aria-hidden className="relative flex h-3 items-center">
                    <span className="absolute inset-x-0 h-px bg-border" />
                    <span
                      className={cn(
                        'relative size-3 rounded-full border-2 bg-background',
                        isCurrent ? 'border-primary' : 'border-border',
                      )}
                    >
                      {isCurrent && (
                        <span className="absolute -inset-1 animate-ping rounded-full bg-primary/40 motion-reduce:hidden" />
                      )}
                    </span>
                  </div>
                  <div
                    className={cn(
                      'rounded-2xl border p-4',
                      isCurrent ? 'border-primary/40 bg-primary/5' : 'bg-muted/40',
                    )}
                  >
                    <h3 className="flex items-center justify-between gap-2 font-semibold">
                      {quarter}
                      {isCurrent && (
                        <span className="rounded-full bg-primary px-2 py-0.5 font-medium text-primary-foreground text-xs">
                          {labels.now}
                        </span>
                      )}
                    </h3>
                    <Progress
                      aria-label={quarter}
                      value={inView || reduced ? overall : 0}
                      className="mt-3 h-1.5 [&>[data-slot=progress-indicator]]:duration-700 [&>[data-slot=progress-indicator]]:ease-out motion-reduce:[&>[data-slot=progress-indicator]]:transition-none"
                    />
                    <p className="mt-2 text-caption text-muted-foreground tabular-nums">
                      {fill(labels.summary, { done, total: items.length })}
                    </p>
                  </div>
                  <ul className="flex flex-col gap-3">
                    {items.map((m) => {
                      const status = statusOf(m.progress)
                      return (
                        <li
                          key={m.id}
                          data-slot="roadmap-milestone"
                          className="rounded-2xl border bg-card p-4 text-card-foreground shadow-xs"
                        >
                          <div className="flex items-center justify-between gap-2 text-caption">
                            <span className="text-muted-foreground">{m.tag}</span>
                            <span
                              className={cn(
                                'inline-flex items-center gap-1 font-medium',
                                status === 'done' && 'text-primary',
                              )}
                            >
                              {status === 'done' ? (
                                <CheckIcon aria-hidden className="size-3.5" />
                              ) : (
                                <span
                                  aria-hidden
                                  className={cn(
                                    'size-1.5 rounded-full',
                                    status === 'progress' ? 'bg-chart-1' : 'bg-chart-3',
                                  )}
                                />
                              )}
                              {labels[status]}
                            </span>
                          </div>
                          <h4 className="mt-2 font-medium">{m.title}</h4>
                          {m.description != null && (
                            <p className="mt-1 text-pretty text-muted-foreground text-sm">
                              {m.description}
                            </p>
                          )}
                          <div className="mt-3 flex items-center gap-3">
                            <Progress
                              aria-label={m.title}
                              value={inView || reduced ? m.progress : 0}
                              className="h-1 [&>[data-slot=progress-indicator]]:duration-700 [&>[data-slot=progress-indicator]]:ease-out motion-reduce:[&>[data-slot=progress-indicator]]:transition-none"
                            />
                            <span
                              aria-hidden
                              className="w-9 shrink-0 text-right text-caption tabular-nums"
                            >
                              {m.progress}%
                            </span>
                          </div>
                        </li>
                      )
                    })}
                  </ul>
                </li>
              )
            })}
          </ol>
        </section>
      </div>
    </section>
  )
}

export { Roadmap02 }
