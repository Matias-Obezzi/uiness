'use client'

import {
  ArrowLeftIcon,
  ArrowRightIcon,
  KanbanSquareIcon,
  type LucideIcon,
  RocketIcon,
  SparklesIcon,
  XIcon,
  ZapIcon,
} from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { cn } from '@/lib/utils'

export interface WelcomeSlide {
  title: string
  description: string
  /** The icon at the heart of the drawn illustration. */
  icon: LucideIcon
  /** Any CSS color, for the illustration's glow and tiles. */
  accent?: string
}

export interface Onboarding03Labels {
  /** Names the carousel for screen readers. */
  carousel: string
  back: string
  next: string
  /** The next button on the last slide. */
  getStarted: string
  /** Accessible name of the close button. */
  skip: string
  /** Shown once the welcome is closed, to bring it back. */
  replay: string
  /** Names a slide and its dot. */
  slide: (current: number, total: number) => string
}

export interface Onboarding03Props extends React.ComponentProps<'section'> {
  slides?: WelcomeSlide[]
  /** Called when Get started is pressed on the last slide. */
  onComplete?: () => void
  /** Called when the welcome is closed before the end, with the slide it was on. */
  onSkip?: (index: number) => void
  labels?: Partial<Onboarding03Labels>
}

const defaultSlides: WelcomeSlide[] = [
  {
    title: 'Welcome to Acme',
    description: 'Everything your team plans, writes and ships, in one calm place.',
    icon: SparklesIcon,
    accent: 'oklch(0.62 0.2 290)',
  },
  {
    title: 'Plan together',
    description: 'Boards, docs and timelines that stay in sync while everyone edits.',
    icon: KanbanSquareIcon,
    accent: 'oklch(0.62 0.17 250)',
  },
  {
    title: 'Skip the busywork',
    description: 'Rules move cards, assign reviewers and nudge people so you do not have to.',
    icon: ZapIcon,
    accent: 'oklch(0.75 0.16 70)',
  },
  {
    title: 'Ship with confidence',
    description: 'See what is blocked, what is next and what just went live.',
    icon: RocketIcon,
    accent: 'oklch(0.65 0.16 155)',
  },
]

const defaultLabels: Onboarding03Labels = {
  carousel: 'Welcome',
  back: 'Back',
  next: 'Next',
  getStarted: 'Get started',
  skip: 'Skip welcome',
  replay: 'Show the welcome again',
  slide: (current, total) => `${current} of ${total}`,
}

const DOT = 8
const GAP = 12

/**
 * A welcome carousel over a dimmed app: a drawn illustration per slide whose layers slide in
 * at different depths, and dots joined by an indicator that stretches from one to the next
 * like an inchworm. Arrow keys and swipes move it; closed, it leaves a button to bring it back.
 */
function Onboarding03({
  slides = defaultSlides,
  onComplete,
  onSkip,
  labels: labelsProp,
  className,
  ...props
}: Onboarding03Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const id = React.useId()
  const reduced = useReducedMotion()
  const [index, setIndex] = React.useState(0)
  const [closed, setClosed] = React.useState(false)
  // Which way the last move went, so the indicator's leading edge moves first.
  const [forward, setForward] = React.useState(true)
  const stage = React.useRef<HTMLDivElement>(null)
  const previous = React.useRef(index)
  const swipe = React.useRef<number | null>(null)
  const last = slides.length - 1
  const slide = slides[Math.min(index, last)]

  // Each layer slides in from the side the slide comes from, deeper ones travel further.
  React.useLayoutEffect(() => {
    const from = previous.current
    previous.current = index
    if (from === index || !stage.current) return
    const dir = index > from ? 1 : -1
    for (const el of stage.current.querySelectorAll<HTMLElement>('[data-depth]')) {
      if (typeof el.animate !== 'function') continue
      const depth = Number(el.dataset.depth)
      el.animate(
        reduced
          ? [{ opacity: 0 }, { opacity: 1 }]
          : [
              { opacity: 0, transform: `translateX(${dir * depth * 36}px)` },
              { opacity: 1, transform: 'none' },
            ],
        {
          duration: reduced ? 150 : 420 + depth * 60,
          easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
          fill: 'backwards',
          delay: reduced ? 0 : depth * 25,
        },
      )
    }
  }, [index, reduced])

  const go = (next: number) => {
    const clamped = Math.max(0, Math.min(last, next))
    if (clamped === index) return
    setForward(clamped > index)
    setIndex(clamped)
  }

  const close = (completed: boolean) => {
    setClosed(true)
    if (completed) onComplete?.()
    else onSkip?.(index)
  }

  const reopen = () => {
    previous.current = 0
    setIndex(0)
    setClosed(false)
  }

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'ArrowRight') go(index + 1)
    else if (event.key === 'ArrowLeft') go(index - 1)
    else if (event.key === 'Escape') close(false)
    else return
    event.preventDefault()
  }

  const accent = slide?.accent ?? 'var(--primary)'
  const mix = (amount: number) => `color-mix(in oklch, ${accent} ${amount}%, transparent)`
  const left = index * (DOT + GAP)
  const right = last * (DOT + GAP) - left
  const edge = (leading: boolean) => `${leading ? 0 : 140}ms cubic-bezier(0.65, 0, 0.35, 1)`

  return (
    <section
      data-slot="block-onboarding-03"
      className={cn('@container relative w-full overflow-hidden', className)}
      {...props}
    >
      {/* The app the welcome sits on, drawn in placeholder shapes. */}
      <div aria-hidden className="flex min-h-[38rem] gap-4 bg-muted/40 p-4 @md:p-6">
        <div className="hidden w-48 shrink-0 flex-col gap-3 rounded-2xl border bg-card p-4 @2xl:flex">
          <div className="h-6 w-24 rounded-md bg-muted" />
          {[80, 64, 72, 56, 68].map((w) => (
            <div key={w} className="h-3 rounded bg-muted" style={{ width: `${w}%` }} />
          ))}
        </div>
        <div className="flex flex-1 flex-col gap-4">
          <div className="h-10 rounded-xl border bg-card" />
          <div className="grid flex-1 grid-cols-2 gap-4 @2xl:grid-cols-3">
            {[0, 1, 2, 3, 4, 5].map((n) => (
              <div key={n} className="rounded-2xl border bg-card" />
            ))}
          </div>
        </div>
      </div>

      {closed ? (
        <div className="absolute inset-0 flex items-center justify-center">
          <Button variant="outline" onClick={reopen} className="shadow-sm">
            <SparklesIcon aria-hidden />
            {labels.replay}
          </Button>
        </div>
      ) : (
        <div className="absolute inset-0 flex items-center justify-center bg-background/60 p-4 backdrop-blur-sm">
          <section
            aria-roledescription="carousel"
            aria-label={labels.carousel}
            onKeyDown={onKeyDown}
            className="fade-in-0 zoom-in-95 relative w-full max-w-md animate-in overflow-hidden rounded-3xl border bg-card shadow-2xl duration-(--duration-slow,300ms) motion-reduce:animate-none"
          >
            <Button
              variant="ghost"
              size="icon"
              aria-label={labels.skip}
              onClick={() => close(false)}
              className="absolute end-3 top-3 z-10 rounded-full bg-card/70 backdrop-blur"
            >
              <XIcon />
            </Button>
            {/* biome-ignore lint/a11y/useSemanticElements: a slide is a group, not a form fieldset */}
            <div
              ref={stage}
              role="group"
              aria-roledescription="slide"
              aria-label={labels.slide(index + 1, slides.length)}
              aria-live="polite"
              onPointerDown={(e) => {
                swipe.current = e.clientX
              }}
              onPointerUp={(e) => {
                if (swipe.current === null) return
                const dx = e.clientX - swipe.current
                swipe.current = null
                if (Math.abs(dx) > 40) go(index + (dx < 0 ? 1 : -1))
              }}
              onPointerCancel={() => {
                swipe.current = null
              }}
              className="touch-pan-y select-none"
            >
              <div
                className="relative flex aspect-[16/10] items-center justify-center overflow-hidden transition-[background] duration-500 motion-reduce:transition-none"
                style={{
                  background: `radial-gradient(circle at 50% 60%, ${mix(35)}, ${mix(8)} 55%, transparent 75%)`,
                }}
              >
                <div
                  data-depth="0"
                  className="absolute size-56 rounded-full border border-dashed"
                  style={{ borderColor: mix(40) }}
                />
                <div
                  data-depth="2"
                  className="absolute start-[12%] top-[22%] flex w-28 -rotate-6 flex-col gap-1.5 rounded-xl border bg-card p-2.5 shadow-md"
                >
                  <span className="size-4 rounded-full" style={{ background: mix(70) }} />
                  <span className="h-1.5 w-full rounded bg-muted" />
                  <span className="h-1.5 w-2/3 rounded bg-muted" />
                </div>
                <div
                  data-depth="3"
                  className="absolute end-[12%] bottom-[18%] flex h-14 w-24 rotate-6 items-end gap-1.5 rounded-xl border bg-card p-2.5 shadow-md"
                >
                  {[45, 80, 60, 100].map((h) => (
                    <span
                      key={h}
                      className="flex-1 rounded-sm"
                      style={{ height: `${h}%`, background: mix(h) }}
                    />
                  ))}
                </div>
                {slide && (
                  <div
                    data-depth="1"
                    className="relative flex size-24 items-center justify-center rounded-3xl border bg-card shadow-xl"
                    style={{ color: accent, boxShadow: `0 20px 50px -12px ${mix(60)}` }}
                  >
                    <slide.icon aria-hidden className="size-10" strokeWidth={1.75} />
                  </div>
                )}
              </div>
              <div data-depth="0.5" className="px-6 pt-5 text-center @md:px-8">
                <h2 id={`${id}-title`} className="text-heading">
                  {slide?.title}
                </h2>
                <p className="mt-2 text-muted-foreground">{slide?.description}</p>
              </div>
            </div>
            <div className="flex items-center justify-between gap-3 p-6 @md:px-8">
              <Button
                variant="ghost"
                size="icon"
                aria-label={labels.back}
                onClick={() => go(index - 1)}
                className={cn(index === 0 && 'invisible')}
              >
                <ArrowLeftIcon />
              </Button>
              <div className="relative flex" style={{ gap: GAP }}>
                {slides.map((s, i) => (
                  <button
                    key={s.title}
                    type="button"
                    aria-label={labels.slide(i + 1, slides.length)}
                    aria-current={i === index ? 'step' : undefined}
                    onClick={() => go(i)}
                    className="relative size-2 rounded-full bg-muted-foreground/30 outline-none hover:bg-muted-foreground/60 focus-visible:ring-[3px] focus-visible:ring-ring/50 pointer-coarse:after:absolute pointer-coarse:after:-inset-x-1.5 pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))]"
                  />
                ))}
                <span
                  aria-hidden
                  className="pointer-events-none absolute inset-y-0 rounded-full motion-reduce:transition-none!"
                  style={{
                    insetInlineStart: left,
                    insetInlineEnd: right,
                    background: accent,
                    transition: `inset-inline-start 380ms ${edge(!forward)}, inset-inline-end 380ms ${edge(forward)}, background-color 300ms`,
                  }}
                />
              </div>
              <Button onClick={() => (index === last ? close(true) : go(index + 1))}>
                {index === last ? labels.getStarted : labels.next}
                {index < last && <ArrowRightIcon aria-hidden />}
              </Button>
            </div>
          </section>
        </div>
      )}
    </section>
  )
}

export { Onboarding03 }
