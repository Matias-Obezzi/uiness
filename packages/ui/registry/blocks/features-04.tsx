'use client'

import * as React from 'react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useInView } from '@/hooks/use-in-view'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { cn } from '@/lib/utils'

export interface TourFeature {
  title: string
  description: React.ReactNode
  /** The product shot that fills the large frame while this feature is picked. */
  image: { src: string; alt: string }
}

export interface Features04Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  /** The small line above the heading. `null` hides it. */
  eyebrow?: React.ReactNode
  title?: React.ReactNode
  description?: React.ReactNode
  features?: TourFeature[]
  /** Milliseconds each feature stays before the tour moves on. `0` turns the tour off. Default 6000. */
  interval?: number
}

const defaultFeatures: TourFeature[] = [
  {
    title: 'Plan the week in one view',
    description:
      'Tasks, meetings and focus time on one board, so the week reads at a glance instead of across four tabs.',
    image: { src: '/img/gallery-1.png', alt: 'The weekly board with tasks and meetings' },
  },
  {
    title: 'Hand work off without a meeting',
    description:
      'Assign, add context and set a date in one move. The other person gets everything they need, nothing more.',
    image: { src: '/img/gallery-2.png', alt: 'A task being assigned with notes attached' },
  },
  {
    title: 'See what slipped, and why',
    description:
      'A short review every Friday shows what moved, what stuck and where the time actually went.',
    image: { src: '/img/gallery-3.png', alt: 'The Friday review with a chart of the week' },
  },
  {
    title: 'Keep clients in the loop',
    description:
      'Share a read-only view of the plan. It updates itself, so the status email can retire.',
    image: { src: '/img/gallery-4.png', alt: 'A shared client view of the project plan' },
  },
]

/**
 * A product tour: a list of features beside one large frame. Picking a feature swaps the shot
 * in the frame. On its own the tour moves through them, a bar under the current one filling as
 * it goes; it pauses under the pointer or keyboard focus, waits while off screen, and stops for
 * good once someone picks a feature. With reduced motion it never moves on its own.
 */
function Features04({
  eyebrow = 'How it works',
  title = 'One tool for the whole week',
  description = 'Four things teams do every week, each a click instead of a meeting.',
  features = defaultFeatures,
  interval = 6000,
  className,
  ...props
}: Features04Props) {
  const headingId = React.useId()
  const root = React.useRef<HTMLElement>(null)
  const bar = React.useRef<HTMLSpanElement>(null)
  const run = React.useRef<Animation | null>(null)
  const [active, setActive] = React.useState(0)
  const [stopped, setStopped] = React.useState(false)
  const [held, setHeld] = React.useState({ pointer: false, focus: false })
  const reduced = useReducedMotion()
  const inView = useInView(root, { once: false, amount: 0.3 })
  const touring = interval > 0 && !stopped && !reduced && features.length > 1

  // The bar's own animation is the clock: when it finishes the tour moves on, and pausing it
  // pauses the tour, remaining time and all.
  // biome-ignore lint/correctness/useExhaustiveDependencies: each feature gets a fresh run
  React.useEffect(() => {
    if (!touring) return
    const animation = bar.current?.animate?.([{ scale: '0 1' }, { scale: '1 1' }], {
      duration: interval,
      fill: 'forwards',
    })
    if (!animation) return
    run.current = animation
    animation.onfinish = () => setActive((i) => (i + 1) % features.length)
    return () => {
      animation.cancel()
      run.current = null
    }
  }, [active, touring, interval, features.length])

  const paused = held.pointer || held.focus || !inView
  // biome-ignore lint/correctness/useExhaustiveDependencies: a new run starts playing, so check it again
  React.useEffect(() => {
    if (paused) run.current?.pause()
    else run.current?.play()
  }, [paused, active, touring])

  return (
    <section
      ref={root}
      data-slot="block-features-04"
      aria-labelledby={headingId}
      className={cn('@container relative w-full', className)}
      onPointerEnter={() => setHeld((h) => ({ ...h, pointer: true }))}
      onPointerLeave={() => setHeld((h) => ({ ...h, pointer: false }))}
      onFocus={() => setHeld((h) => ({ ...h, focus: true }))}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setHeld((h) => ({ ...h, focus: false }))
      }}
      {...props}
    >
      <div className="mx-auto max-w-6xl px-6 py-16 @3xl:py-24">
        <Tabs
          orientation="vertical"
          value={String(active)}
          onValueChange={(value) => {
            setActive(Number(value))
            setStopped(true)
          }}
          className="grid gap-10 @3xl:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] @3xl:gap-14"
        >
          <div className="flex flex-col">
            {eyebrow && <p className="mb-3 text-eyebrow text-primary uppercase">{eyebrow}</p>}
            <h2 id={headingId} className="text-balance text-title">
              {title}
            </h2>
            {description && (
              <p className="mt-4 text-pretty text-lead text-muted-foreground">{description}</p>
            )}
            <TabsList className="mt-10 h-auto w-full flex-col items-stretch rounded-none bg-transparent p-0">
              {features.map((feature, i) => {
                const current = i === active
                return (
                  <TabsTrigger
                    key={feature.title}
                    value={String(i)}
                    className="group/tour relative h-auto items-baseline justify-start gap-4 whitespace-normal rounded-none border-0 px-0 py-4 text-left text-base text-muted-foreground transition-colors hover:text-foreground data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none dark:data-[state=active]:border-transparent dark:data-[state=active]:bg-transparent"
                  >
                    <span className="font-mono text-caption tabular-nums">
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <span className="font-semibold text-subheading">{feature.title}</span>
                    {/* The track under every feature; the current one fills while the tour runs. */}
                    <span aria-hidden className="absolute inset-x-0 bottom-0 h-px bg-border">
                      <span
                        ref={current ? bar : undefined}
                        className={cn(
                          'absolute inset-0 origin-left bg-foreground',
                          current && !touring ? 'scale-x-100' : 'scale-x-0',
                        )}
                      />
                    </span>
                  </TabsTrigger>
                )
              })}
            </TabsList>
          </div>

          {/* Every panel stays mounted and stacked, so the shots cross-fade instead of popping. */}
          <div className="grid @3xl:pt-2 [&>*]:col-start-1 [&>*]:row-start-1">
            {features.map((feature, i) => (
              <TabsContent
                key={feature.title}
                value={String(i)}
                forceMount
                className="flex flex-col gap-5 transition-[opacity,scale,visibility] duration-(--duration-slower,500ms) ease-emphasized data-[state=inactive]:invisible data-[state=inactive]:scale-[0.98] data-[state=inactive]:opacity-0 motion-reduce:transition-none"
              >
                <div className="relative">
                  <div
                    aria-hidden
                    className="-inset-6 absolute rounded-[2rem] bg-[radial-gradient(60%_60%_at_50%_40%,color-mix(in_oklab,var(--primary)_22%,transparent),transparent)] blur-2xl"
                  />
                  <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border bg-muted p-1.5 shadow-xl ring-1 ring-foreground/5">
                    <img
                      src={feature.image.src}
                      alt={feature.image.alt}
                      className="size-full rounded-xl object-cover"
                    />
                  </div>
                </div>
                <p className="max-w-xl text-pretty text-muted-foreground">{feature.description}</p>
              </TabsContent>
            ))}
          </div>
        </Tabs>
      </div>
    </section>
  )
}

export { Features04 }
