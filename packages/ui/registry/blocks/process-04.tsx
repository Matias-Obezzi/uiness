'use client'

import { CheckIcon, HeartIcon, UserIcon } from 'lucide-react'
import * as React from 'react'
import { AnimatedBeam } from '@/components/ui/animated-beam'
import { IPhone } from '@/components/ui/iphone'
import { cn } from '@/lib/utils'

export interface ProcessPhoneStep {
  title: string
  description?: React.ReactNode
  /** What the phone shows. Sized in `em`, it scales with the phone. */
  screen: React.ReactNode
  /** Says what the screen shows, for readers who cannot see it. */
  screenLabel: string
}

export interface Process04Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  /** The small line above the heading. `null` hides it. */
  eyebrow?: React.ReactNode
  title?: React.ReactNode
  description?: React.ReactNode
  /** Three steps fit best; two or four work too. */
  steps?: ProcessPhoneStep[]
}

const bar = 'h-[0.7em] rounded-full bg-muted'

const defaultSteps: ProcessPhoneStep[] = [
  {
    title: 'Create your profile',
    description: 'Your name, a photo and the city you live in. Under a minute.',
    screenLabel: 'A sign-up form with a photo, two fields and a Continue button',
    screen: (
      <div className="flex h-full flex-col items-center gap-[0.8em] px-[1.2em] pt-[4em]">
        <span className="flex size-[4em] items-center justify-center rounded-full bg-primary/15 text-primary">
          <UserIcon className="size-[2em]" />
        </span>
        <span className={cn(bar, 'mt-[0.6em] w-3/4')} />
        <span className="mt-[0.8em] h-[2.4em] w-full rounded-[0.6em] border" />
        <span className="h-[2.4em] w-full rounded-[0.6em] border" />
        <span className="mt-auto mb-[2.5em] flex h-[2.6em] w-full items-center justify-center rounded-full bg-primary font-medium text-primary-foreground">
          Continue
        </span>
      </div>
    ),
  },
  {
    title: 'Tell us what you like',
    description: 'Pick a few interests. The more you pick, the better your matches.',
    screenLabel: 'A grid of interests with three of them picked',
    screen: (
      <div className="flex h-full flex-col gap-[0.8em] px-[1.2em] pt-[4em]">
        <span className="font-semibold text-[1.3em]">Interests</span>
        <div className="grid grid-cols-2 gap-[0.6em]">
          {['Hiking', 'Jazz', 'Board games', 'Cooking', 'Film', 'Running'].map((name, i) => (
            <span
              key={name}
              className={cn(
                'flex h-[3.2em] items-center justify-center gap-[0.3em] rounded-[0.7em] border text-center',
                i % 3 === 0 && 'border-primary bg-primary/10 font-medium text-primary',
              )}
            >
              {i % 3 === 0 && <CheckIcon className="size-[1em]" />}
              {name}
            </span>
          ))}
        </div>
      </div>
    ),
  },
  {
    title: 'Meet people nearby',
    description: 'Every Friday you get three people who like what you like. Say hi.',
    screenLabel: 'A match card for Ana, 2 km away, with a heart button',
    screen: (
      <div className="flex h-full flex-col gap-[0.8em] px-[1.2em] pt-[4em]">
        <div className="flex aspect-[4/5] flex-col justify-end rounded-[1em] bg-gradient-to-br from-primary/30 to-primary/5 p-[1em]">
          <span className="font-semibold text-[1.4em]">Ana</span>
          <span className="text-muted-foreground">2 km away · Hiking, Jazz</span>
        </div>
        <span className="mx-auto flex size-[3.4em] items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg">
          <HeartIcon className="size-[1.6em] fill-current" />
        </span>
      </div>
    ),
  },
]

/**
 * A "how it works" for an app: each step is a phone showing that screen, joined to the next by
 * a beam of light. Wide, the phones stand in a row with the words under them; narrow, they line
 * up down the left with the words beside them, and the beams follow. With reduced motion the
 * beams are still lines.
 */
function Process04({
  eyebrow = 'How it works',
  title = 'Three taps to your first plan',
  description = 'No questionnaires and no swiping for hours. Set it up once and let the weekend come to you.',
  steps = defaultSteps,
  className,
  ...props
}: Process04Props) {
  const headingId = React.useId()
  const stage = React.useRef<HTMLDivElement>(null)
  const phones = React.useMemo(
    () => Array.from({ length: steps.length }, () => React.createRef<HTMLDivElement>()),
    [steps.length],
  )

  return (
    <section
      data-slot="block-process-04"
      aria-labelledby={headingId}
      className={cn('@container relative w-full', className)}
      {...props}
    >
      <div className="mx-auto max-w-6xl px-6 py-16 @3xl:py-24">
        <div className="mx-auto max-w-2xl @3xl:text-center">
          {eyebrow && <p className="mb-3 text-eyebrow text-primary uppercase">{eyebrow}</p>}
          <h2 id={headingId} className="text-balance text-title">
            {title}
          </h2>
          {description && (
            <p className="mt-4 text-pretty text-lead text-muted-foreground">{description}</p>
          )}
        </div>

        <div ref={stage} className="relative mt-14 @3xl:mt-20">
          {phones.slice(1).map((to, i) => (
            <AnimatedBeam
              key={steps[i + 1]?.title}
              containerRef={stage}
              fromRef={phones[i] ?? to}
              toRef={to}
              duration={2.5}
              delay={i * 1.25}
            />
          ))}
          <ol
            data-slot="process-04-steps"
            className="grid gap-10 @3xl:auto-cols-fr @3xl:grid-flow-col @3xl:gap-8"
          >
            {steps.map((step, i) => (
              <li
                key={step.title}
                data-slot="process-04-step"
                className="group/step grid grid-cols-[7.25rem_1fr] items-center gap-6 @3xl:grid-cols-1 @3xl:content-start @3xl:justify-items-center @3xl:text-center"
              >
                <div
                  ref={phones[i]}
                  className="relative w-fit transition-transform duration-300 group-hover/step:-translate-y-1 motion-reduce:transition-none"
                >
                  <span
                    aria-hidden
                    className="absolute -top-3 -left-3 z-40 flex size-9 items-center justify-center rounded-full bg-primary font-semibold text-primary-foreground text-sm shadow-lg ring-4 ring-background"
                  >
                    {i + 1}
                  </span>
                  {/* Zoomed rather than narrowed, so the frame, the island and the screen keep their proportions. */}
                  <IPhone className="w-52 max-w-none @max-3xl:[zoom:0.55]">
                    <div role="img" aria-label={step.screenLabel} className="@container size-full">
                      <div className="h-full text-[6.5cqw]">{step.screen}</div>
                    </div>
                  </IPhone>
                </div>
                <div className="min-w-0">
                  <h3 className="font-semibold text-xl tracking-tight">
                    <span className="sr-only">{i + 1}. </span>
                    {step.title}
                  </h3>
                  {step.description && (
                    <div className="mt-2 max-w-xs text-pretty text-muted-foreground">
                      {step.description}
                    </div>
                  )}
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  )
}

export { Process04 }
