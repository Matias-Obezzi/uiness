'use client'

import { ArrowRightIcon } from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { Safari } from '@/components/ui/safari'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { observeScrollProgress, useScrollDriver } from '@/hooks/use-scroll-driver'
import { cn } from '@/lib/utils'

export interface Hero06Feature {
  title: string
  description?: string
}

export interface Hero06Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  /** The small line above the headline. `null` hides it. */
  eyebrow?: React.ReactNode
  title?: React.ReactNode
  description?: React.ReactNode
  /** `null` hides a button. */
  primaryAction?: { label: string; href: string } | null
  secondaryAction?: { label: string; href: string } | null
  /** The product in the browser window: its address and a screenshot. */
  screenshot?: { url: string; src: string; alt: string }
  /** Captions that appear beside the screenshot one after another. Up to four fit around it. */
  features?: Hero06Feature[]
}

const defaultFeatures: Hero06Feature[] = [
  { title: 'Live in one click', description: 'Every push gets its own preview link.' },
  { title: 'Edits in place', description: 'Change copy right on the page.' },
  { title: 'Rolls back safely', description: 'Any version is one step away.' },
]

// Beside the screenshot on wide containers, alternating sides.
// shortcut: four spots, a fifth caption lands on the first; add spots if blocks need more.
const spots = [
  '@4xl:-left-12 @4xl:top-[10%]',
  '@4xl:-right-12 @4xl:top-[36%]',
  '@4xl:-left-8 @4xl:bottom-[14%]',
  '@4xl:-right-8 @4xl:bottom-[4%]',
]

const useIsoLayoutEffect = typeof window === 'undefined' ? React.useEffect : React.useLayoutEffect

// Where the page is animated: the tall section, the sticky stage the size of the viewport, the
// headline stacked over the screenshot, and the animation names. Without it the same markup is a
// plain, flat layout. The CSS driver also needs the browser to have scroll timelines, so the
// markup rendered before JavaScript stays flat in browsers without them.
const animated = {
  css: {
    section: 'motion-safe:supports-[animation-timeline:view()]:h-[300svh]',
    stage: 'motion-safe:supports-[animation-timeline:view()]:h-svh',
    stack: 'motion-safe:supports-[animation-timeline:view()]:[grid-area:1/1]',
    run: 'motion-safe:supports-[animation-timeline:view()]:[animation-name:var(--hero-06-name)]',
  },
  js: {
    section: 'motion-safe:h-[300svh]',
    stage: 'motion-safe:h-svh',
    stack: 'motion-safe:[grid-area:1/1]',
    run: 'motion-safe:[animation-name:var(--hero-06-name)]',
  },
}

/**
 * A scroll-driven product reveal. The section is three screens tall and its stage sticks to
 * the viewport while you scroll through it: the screenshot rises from a steep tilt to flat and
 * grows, the headline lifts and fades, then the feature captions appear beside it one by one.
 *
 * Each piece runs a CSS animation over its own slice of the scroll. Where the browser has scroll
 * timelines they play on a view timeline of the section, without JavaScript; elsewhere the scroll
 * progress goes into one CSS variable and a negative delay scrubs the same paused animations, so
 * nothing re-renders while scrolling. With reduced motion it is a flat, one-screen layout.
 */
function Hero06({
  eyebrow = 'Introducing Canvas',
  title = 'Build the page while you see it',
  description = 'Design, write and ship from one window. Scroll to take a look inside.',
  primaryAction = { label: 'Start building', href: '#' },
  secondaryAction = { label: 'See pricing', href: '#' },
  screenshot = { url: 'canvas.example.com', src: '/img/gallery-2.png', alt: 'The editor' },
  features = defaultFeatures,
  className,
  style,
  ...props
}: Hero06Props) {
  const headingId = React.useId()
  const ref = React.useRef<HTMLElement>(null)
  const reduced = useReducedMotion()
  const mode = useScrollDriver(ref)
  const gate = animated[mode]

  useIsoLayoutEffect(() => {
    const el = ref.current
    if (!el || mode !== 'js' || reduced) return
    // From the section's top at the viewport's top to its bottom at the bottom: the sticky stretch.
    const stop = observeScrollProgress(el, { offset: ['start start', 'end end'] }, (p) =>
      el.style.setProperty('--hero-06-progress', p.toFixed(4)),
    )
    return () => {
      stop()
      el.style.removeProperty('--hero-06-progress')
    }
  }, [mode, reduced])

  /** Runs `name` over the part of the scroll from `start` to `start + span`, both 0 to 1. */
  const slice = (name: string, start: number, span: number): React.CSSProperties =>
    ({
      '--hero-06-name': name,
      animationDuration: mode === 'css' ? 'auto' : '1s',
      animationFillMode: 'both',
      animationTimingFunction: 'linear',
      ...(mode === 'css'
        ? {
            animationTimeline: '--hero-06',
            animationRange: `contain ${start * 100}% contain ${(start + span) * 100}%`,
          }
        : {
            animationPlayState: 'paused',
            animationDelay: `calc((var(--hero-06-progress, 0) - ${start}) / ${span} * -1s)`,
          }),
    }) as Record<string, string>

  const step = features.length > 0 ? 0.4 / features.length : 0

  return (
    <section
      ref={ref}
      data-slot="block-hero-06"
      data-driver={mode}
      aria-labelledby={headingId}
      className={cn('@container relative w-full overflow-x-clip', gate.section, className)}
      style={{ ...(mode === 'css' && { viewTimeline: '--hero-06 block' }), ...style }}
      {...props}
    >
      <div
        className={cn(
          'sticky top-0 mx-auto grid max-w-6xl justify-items-center gap-12 px-6 py-16 @3xl:py-20',
          gate.stage,
        )}
      >
        <div
          className={cn(
            'relative z-10 flex flex-col items-center self-start text-center focus-within:pointer-events-auto! focus-within:transform-none! focus-within:opacity-100!',
            gate.stack,
            gate.run,
          )}
          style={slice('hero-06-title', 0, 0.3)}
        >
          {eyebrow && <p className="mb-4 text-eyebrow text-primary uppercase">{eyebrow}</p>}
          <h1 id={headingId} className="max-w-3xl text-balance text-title @2xl:text-display">
            {title}
          </h1>
          {description && (
            <p className="mt-5 max-w-2xl text-pretty text-lead text-muted-foreground">
              {description}
            </p>
          )}
          {(primaryAction || secondaryAction) && (
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              {primaryAction && (
                <Button asChild size="lg">
                  <a href={primaryAction.href}>
                    {primaryAction.label}
                    <ArrowRightIcon />
                  </a>
                </Button>
              )}
              {secondaryAction && (
                <Button asChild size="lg" variant="outline">
                  <a href={secondaryAction.href}>{secondaryAction.label}</a>
                </Button>
              )}
            </div>
          )}
        </div>

        <div
          className={cn(
            'relative w-full max-w-4xl self-center @4xl:max-w-3xl @6xl:max-w-4xl',
            gate.stack,
          )}
        >
          <div
            className={cn('origin-bottom', gate.run)}
            style={slice('hero-06-screenshot', 0, 0.5)}
          >
            <Safari
              url={screenshot.url}
              src={screenshot.src}
              alt={screenshot.alt}
              className="max-w-none shadow-2xl shadow-foreground/10"
            />
          </div>
          {features.length > 0 && (
            <ul className="mt-6 grid gap-3 @2xl:grid-cols-3 @4xl:mt-0 @4xl:block">
              {features.map((feature, i) => (
                <li
                  key={feature.title}
                  className={cn(
                    'rounded-xl border bg-background/85 px-4 py-3 text-left shadow-lg backdrop-blur @4xl:absolute @4xl:w-56',
                    spots[i % spots.length],
                    gate.run,
                  )}
                  style={slice('hero-06-caption', 0.55 + i * step, step * 0.8)}
                >
                  <p className="font-medium text-sm">{feature.title}</p>
                  {feature.description && (
                    <p className="mt-0.5 text-muted-foreground text-sm">{feature.description}</p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  )
}

export { Hero06 }
