'use client'

import {
  CompassIcon,
  GlobeIcon,
  type LucideIcon,
  RocketIcon,
  SparklesIcon,
  UsersIcon,
} from 'lucide-react'
import * as React from 'react'
import { GlowBorder } from '@/components/ui/glow-border'
import { GradientText } from '@/components/ui/gradient-text'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { observeScrollProgress } from '@/hooks/use-scroll-driver'
import { cn } from '@/lib/utils'

export interface RoadmapStage {
  id: string
  /** When, loosely: `2027`, `Next year`, `Someday`. */
  horizon: string
  title: string
  description?: React.ReactNode
  /** Drawn in the node. Default a dot. */
  icon?: LucideIcon
}

export interface Roadmap05Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  /** An optional small line above the heading. Off unless you pass one. */
  eyebrow?: React.ReactNode | null
  title?: React.ReactNode
  /** The lead under the heading. `null` hides it. */
  description?: React.ReactNode | null
  /** In order. The last one is the destination and gets a glowing card. */
  stages?: RoadmapStage[]
}

const defaultStages: RoadmapStage[] = [
  {
    id: 'foundations',
    horizon: '2025',
    title: 'Foundations',
    description: 'A fast, dependable core that teams trust with their daily work.',
    icon: CompassIcon,
  },
  {
    id: 'together',
    horizon: '2026',
    title: 'Work together',
    description: 'Live cursors, comments and shared views, so nobody works alone.',
    icon: UsersIcon,
  },
  {
    id: 'assist',
    horizon: '2027',
    title: 'A helpful assistant',
    description: 'Summaries, drafts and next steps, right where the work happens.',
    icon: SparklesIcon,
  },
  {
    id: 'everywhere',
    horizon: '2028',
    title: 'Everywhere you are',
    description: 'Phone, watch, offline and in every tool you already use.',
    icon: GlobeIcon,
  },
  {
    id: 'north-star',
    horizon: 'North star',
    title: 'Work that runs itself',
    description: 'You decide what matters. Everything else just happens.',
    icon: RocketIcon,
  },
]

/**
 * A vision roadmap as a path down the page. A beam of light runs along it as far as the reader
 * has scrolled, and each stage's node lights up when the beam reaches it, until the destination
 * at the end glows. The path sits at the side on narrow screens and in the middle, with stages
 * on alternating sides, on wide ones. With reduced motion the whole path is lit from the start.
 */
function Roadmap05({
  eyebrow,
  title = 'Where we are headed',
  description = 'Not dates, a direction. Each step makes the next one possible.',
  stages = defaultStages,
  className,
  ...props
}: Roadmap05Props) {
  const headingId = React.useId()
  const reduced = useReducedMotion()
  const pathRef = React.useRef<HTMLDivElement>(null)
  const [progress, setProgress] = React.useState(0)
  const [lit, setLit] = React.useState(0)

  React.useEffect(() => {
    const path = pathRef.current
    if (!path || reduced) return
    // It ends near the bottom of the viewport, so the destination lights even at the page's end.
    return observeScrollProgress(path, { offset: ['start 0.75', 'end 0.95'] }, (p) => {
      setProgress(p)
      const reach = p * path.offsetHeight
      let count = 0
      for (const node of path.querySelectorAll<HTMLElement>('[data-node]')) {
        const li = node.closest('li') as HTMLElement
        if (li.offsetTop + node.offsetTop + node.offsetHeight / 2 <= reach + 1) count++
      }
      setLit(count)
    })
  }, [reduced])

  const shownProgress = reduced ? 1 : progress
  const shownLit = reduced ? stages.length : lit

  return (
    <section
      data-slot="block-roadmap-05"
      aria-labelledby={headingId}
      className={cn('@container relative isolate w-full overflow-hidden', className)}
      {...props}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-2/3 bg-[radial-gradient(ellipse_at_bottom,color-mix(in_oklab,var(--chart-2)_12%,transparent),transparent_70%)]"
      />
      <div className="mx-auto max-w-5xl px-6 py-16 @3xl:py-24">
        <div className="mx-auto max-w-2xl @3xl:text-center">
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

        <div ref={pathRef} className="relative mt-16">
          {/* The path, and the beam that fills it. */}
          <div
            aria-hidden
            className="absolute top-0 bottom-0 left-5 w-0.5 -translate-x-1/2 rounded-full bg-border @3xl:left-1/2"
          >
            <div
              data-slot="roadmap-beam"
              className="absolute inset-x-0 top-0 rounded-full bg-linear-to-b from-primary to-chart-2 shadow-[0_0_14px_var(--primary)] transition-[height] duration-150 ease-out motion-reduce:transition-none"
              style={{ height: `${shownProgress * 100}%` }}
            />
          </div>
          <ol className="flex flex-col gap-12 @3xl:gap-20">
            {stages.map((stage, index) => {
              const on = index < shownLit
              const last = index === stages.length - 1
              const Icon = stage.icon
              const card = (
                <div
                  className={cn(
                    'rounded-2xl border bg-card p-6 text-card-foreground transition-[box-shadow,border-color,translate] duration-500 ease-out motion-reduce:transition-none',
                    on ? 'border-primary/40 shadow-lg' : '@3xl:translate-y-2',
                    last && 'p-8',
                  )}
                >
                  <p
                    className={cn(
                      'font-mono text-xs uppercase tracking-wider transition-colors duration-500',
                      on ? 'text-primary' : 'text-muted-foreground',
                    )}
                  >
                    {stage.horizon}
                  </p>
                  <h3 className={cn('mt-2', last ? 'text-heading' : 'text-subheading')}>
                    {last ? <GradientText animate={on}>{stage.title}</GradientText> : stage.title}
                  </h3>
                  {stage.description != null && (
                    <p className="mt-2 text-pretty text-muted-foreground">{stage.description}</p>
                  )}
                </div>
              )
              return (
                <li
                  key={stage.id}
                  data-state={on ? 'lit' : 'idle'}
                  className="relative grid grid-cols-[2.5rem_minmax(0,1fr)] gap-5 @3xl:grid-cols-[minmax(0,1fr)_3rem_minmax(0,1fr)] @3xl:gap-8"
                >
                  <span
                    data-node
                    aria-hidden
                    className={cn(
                      'relative z-10 flex size-10 items-center justify-center rounded-full border-2 bg-background transition-[background-color,border-color,color,box-shadow] duration-500 motion-reduce:transition-none @3xl:col-start-2 @3xl:size-12 @3xl:justify-self-center',
                      on
                        ? 'border-primary bg-primary text-primary-foreground shadow-[0_0_0_6px_color-mix(in_oklab,var(--primary)_18%,transparent),0_0_28px_var(--primary)]'
                        : 'border-border text-muted-foreground',
                    )}
                  >
                    {Icon ? (
                      <Icon className="size-4 @3xl:size-5" />
                    ) : (
                      <span className="size-2 rounded-full bg-current" />
                    )}
                  </span>
                  <div
                    className={cn(
                      '@3xl:row-start-1',
                      index % 2 === 0 ? '@3xl:col-start-1 @3xl:text-right' : '@3xl:col-start-3',
                    )}
                  >
                    {last ? (
                      <GlowBorder active={on} className="rounded-2xl">
                        {card}
                      </GlowBorder>
                    ) : (
                      card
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

export { Roadmap05 }
