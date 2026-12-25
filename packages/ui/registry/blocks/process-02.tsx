'use client'

import { useScrollEffect } from '@uiness/scroll'
import { CalendarCheckIcon, FileSearchIcon, MessagesSquareIcon, PenToolIcon } from 'lucide-react'
import * as React from 'react'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { cn } from '@/lib/utils'

export interface ProcessPathStep {
  title: string
  description?: React.ReactNode
  icon?: React.ReactNode
  /** A short tag above the title, like how long the step takes. */
  meta?: React.ReactNode
}

export interface Process02Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  /** An optional small line above the heading. Off unless you pass one. */
  eyebrow?: React.ReactNode
  title?: React.ReactNode
  description?: React.ReactNode
  /** Three to six steps read best. */
  steps?: ProcessPathStep[]
  /** Line across the viewport the path draws down to, 0 top to 1 bottom. Default 0.6. */
  anchor?: number
}

const defaultSteps: ProcessPathStep[] = [
  {
    title: 'Discovery call',
    meta: 'Day 1',
    description: 'Thirty minutes on what you sell, who buys it and what is in the way.',
    icon: <MessagesSquareIcon />,
  },
  {
    title: 'Audit',
    meta: 'Week 1',
    description: 'We read your analytics, record real sessions and list what costs you sales.',
    icon: <FileSearchIcon />,
  },
  {
    title: 'Design sprint',
    meta: 'Weeks 2 to 3',
    description: 'Prototypes you can click, tested with five of your customers each week.',
    icon: <PenToolIcon />,
  },
  {
    title: 'Launch and measure',
    meta: 'Week 4',
    description: 'We ship behind a flag, watch the numbers and hand over everything we made.',
    icon: <CalendarCheckIcon />,
  },
]

/**
 * Draw the path between the step numbers down to `line` (pixels from the top of `wrap`) and
 * mark the numbers it has reached. Writes to the DOM only, so scrolling never re-renders.
 */
function drawPath(wrap: HTMLElement, line: number) {
  const box = wrap.getBoundingClientRect()
  const nodes = [...wrap.querySelectorAll<HTMLElement>('[data-slot=process-02-node]')]
  const points = nodes.map((node) => {
    const r = node.getBoundingClientRect()
    return [r.left - box.left + r.width / 2, r.top - box.top + r.height / 2] as const
  })
  const tracks = wrap.querySelectorAll<SVGPathElement>('[data-slot=process-02-track]')
  const fills = wrap.querySelectorAll<SVGPathElement>('[data-slot=process-02-fill]')
  const tip = wrap.querySelector<SVGCircleElement>('[data-slot=process-02-tip]')
  let tipAt: DOMPoint | null = null
  for (const [i, node] of nodes.entries())
    node.toggleAttribute('data-reached', line >= (points[i]?.[1] ?? Infinity))
  for (const [i, fill] of fills.entries()) {
    const a = points[i]
    const b = points[i + 1]
    if (!a || !b) continue
    // Leaves and arrives upright, so it weaves when the numbers alternate sides and runs
    // straight when they line up.
    const mid = (a[1] + b[1]) / 2
    const d = `M ${a[0]} ${a[1]} C ${a[0]} ${mid} ${b[0]} ${mid} ${b[0]} ${b[1]}`
    if (fill.getAttribute('d') !== d) {
      fill.setAttribute('d', d)
      tracks[i]?.setAttribute('d', d)
    }
    const share = Math.min(1, Math.max(0, (line - a[1]) / (b[1] - a[1] || 1)))
    fill.style.strokeDashoffset = String(1 - share)
    if (share > 0 && share < 1 && typeof fill.getPointAtLength === 'function') {
      tipAt = fill.getPointAtLength(share * fill.getTotalLength())
    }
  }
  if (tip) {
    tip.style.opacity = tipAt ? '1' : '0'
    if (tipAt) tip.setAttribute('transform', `translate(${tipAt.x} ${tipAt.y})`)
  }
}

/**
 * A "how it works" timeline whose numbers weave down the middle, joined by one line that
 * draws itself as you scroll, a glowing tip leading the way. Each number fills as the line
 * reaches it. Steps alternate sides when wide and line up on the left when narrow. With reduced
 * motion the line is drawn in full and every number is filled.
 */
function Process02({
  eyebrow,
  title = 'Four weeks from first call to launch',
  description = 'A fixed process with a fixed price. You always know what happens next.',
  steps = defaultSteps,
  anchor = 0.6,
  className,
  ...props
}: Process02Props) {
  const headingId = React.useId()
  const wrapRef = React.useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()

  useScrollEffect(wrapRef, ({ viewport }) => {
    if (!wrapRef.current) return
    drawPath(
      wrapRef.current,
      reduced ? Infinity : anchor * viewport - wrapRef.current.getBoundingClientRect().top,
    )
  })

  // Scroll progress does not move when only the layout does, so redraw on resize as well.
  React.useEffect(() => {
    const wrap = wrapRef.current
    if (!wrap) return
    const redraw = () =>
      drawPath(
        wrap,
        reduced ? Infinity : anchor * window.innerHeight - wrap.getBoundingClientRect().top,
      )
    redraw()
    const observer = new ResizeObserver(redraw)
    observer.observe(wrap)
    return () => observer.disconnect()
  }, [anchor, reduced])

  return (
    <section
      data-slot="block-process-02"
      aria-labelledby={headingId}
      className={cn('@container relative w-full', className)}
      {...props}
    >
      <div className="mx-auto max-w-5xl px-6 py-16 @3xl:py-24">
        <div className="mx-auto max-w-2xl @3xl:text-center">
          {eyebrow && <p className="mb-3 text-eyebrow text-primary uppercase">{eyebrow}</p>}
          <h2 id={headingId} className="text-balance text-title">
            {title}
          </h2>
          {description && (
            <p className="mt-4 text-pretty text-lead text-muted-foreground">{description}</p>
          )}
        </div>

        <div ref={wrapRef} data-slot="process-02-path" className="relative mt-14 @3xl:mt-20">
          <svg
            aria-hidden
            fill="none"
            className="pointer-events-none absolute inset-0 size-full overflow-visible"
          >
            {steps.slice(1).map((step) => (
              <React.Fragment key={step.title}>
                <path
                  data-slot="process-02-track"
                  pathLength={1}
                  className="stroke-border"
                  strokeWidth={2}
                  strokeDasharray="0.01 0.015"
                />
                <path
                  data-slot="process-02-fill"
                  pathLength={1}
                  className="stroke-primary"
                  strokeWidth={3}
                  strokeLinecap="round"
                  strokeDasharray="1 1"
                  strokeDashoffset={1}
                />
              </React.Fragment>
            ))}
            {!reduced && (
              <circle
                data-slot="process-02-tip"
                r={6}
                opacity={0}
                className="fill-primary drop-shadow-[0_0_8px_var(--primary)]"
              />
            )}
          </svg>

          <ol className="relative">
            {steps.map((step, i) => {
              const left = i % 2 === 0
              return (
                <li
                  key={step.title}
                  data-slot="process-02-step"
                  className="group/step flex gap-5 pb-12 last:pb-0 @3xl:grid @3xl:grid-cols-[1fr_auto_1fr] @3xl:items-center @3xl:gap-x-24 @3xl:pb-24"
                >
                  <span
                    data-slot="process-02-node"
                    className={cn(
                      'relative flex size-12 shrink-0 items-center justify-center rounded-full border-2 bg-background font-semibold text-muted-foreground tabular-nums transition-[color,background-color,border-color,box-shadow] duration-300 motion-reduce:transition-none data-reached:border-primary data-reached:bg-primary data-reached:text-primary-foreground data-reached:shadow-[0_0_0_6px_color-mix(in_oklab,var(--primary)_18%,transparent)] @3xl:col-start-2 @3xl:row-start-1',
                      left ? '@3xl:-translate-x-12' : '@3xl:translate-x-12',
                    )}
                  >
                    {i + 1}
                  </span>
                  <div
                    className={cn(
                      'min-w-0 flex-1 pt-1 @3xl:row-start-1 @3xl:pt-0',
                      left ? '@3xl:col-start-1 @3xl:text-right' : '@3xl:col-start-3',
                    )}
                  >
                    <div
                      className={cn(
                        'flex items-center gap-2 text-muted-foreground text-sm',
                        left && '@3xl:flex-row-reverse',
                      )}
                    >
                      {step.icon && (
                        <span className="text-primary [&_svg]:size-4" aria-hidden>
                          {step.icon}
                        </span>
                      )}
                      {step.meta}
                    </div>
                    <h3 className="mt-1.5 font-semibold text-xl tracking-tight">{step.title}</h3>
                    {step.description && (
                      <div
                        className={cn(
                          'mt-2 text-pretty text-muted-foreground @3xl:max-w-sm',
                          left && '@3xl:ml-auto',
                        )}
                      >
                        {step.description}
                      </div>
                    )}
                  </div>
                </li>
              )
            })}
          </ol>
        </div>
      </div>
    </section>
  )
}

export { Process02 }
