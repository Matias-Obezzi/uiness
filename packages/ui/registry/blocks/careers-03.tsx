'use client'

import {
  ArrowLeftIcon,
  ArrowRightIcon,
  ClockIcon,
  CodeIcon,
  HandshakeIcon,
  LightbulbIcon,
  type LucideIcon,
  MessageCircleIcon,
  SendIcon,
  UsersIcon,
} from 'lucide-react'
import { Tabs as TabsPrimitive } from 'radix-ui'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export interface CareersStage {
  icon?: LucideIcon
  title: string
  /** How long this stage takes for you, like `30 min`. */
  duration: string
  /** When it usually happens, like `Day 3`. */
  when?: string
  description: React.ReactNode
  /** Who you will meet, like `Your future manager`. */
  who?: string
  /** How to do well. */
  tips?: string[]
}

export interface Careers03Labels {
  /** Accessible name of the row of stages. */
  stages: string
  who: string
  tips: string
  previous: string
  next: string
  /** `{index}` and `{count}` are replaced. */
  stageOf: string
}

export interface Careers03Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  /** An optional small line above the heading. Off unless you pass one. */
  eyebrow?: React.ReactNode | null
  title?: React.ReactNode
  /** The lead under the heading. `null` hides it. */
  description?: React.ReactNode | null
  /** Three to six stages read best. */
  stages?: CareersStage[]
  /** Promises shown beside the stages, like how fast you will hear back. An empty list hides them. */
  promises?: string[]
  /** A link under the promises. `null` hides it. */
  cta?: { label: string; href: string } | null
  labels?: Partial<Careers03Labels>
}

const defaultStages: CareersStage[] = [
  {
    icon: SendIcon,
    title: 'Apply',
    duration: '5 min',
    when: 'Day 1',
    description:
      'Send your CV and a few lines about why this role. No cover letter, no account to create.',
    who: 'A recruiter reads every application',
    tips: [
      'Tell us one thing you built that you are proud of.',
      'A link to real work beats a long list of skills.',
    ],
  },
  {
    icon: MessageCircleIcon,
    title: 'Intro chat',
    duration: '30 min',
    when: 'Day 4',
    description:
      'A video call to hear about you, answer your questions and talk about pay early, so nobody wastes time.',
    who: 'Your recruiter',
    tips: [
      'Bring your questions: this is an interview of us too.',
      'Share the salary you have in mind; we share the band.',
    ],
  },
  {
    icon: CodeIcon,
    title: 'Challenge',
    duration: '3 hours, paid',
    when: 'Week 2',
    description:
      'A small, real problem from our work, done at home in your own time. We pay for the hours.',
    who: 'Reviewed by two engineers',
    tips: [
      'Explain your trade-offs in the README.',
      'Unfinished is fine if you say what you would do next.',
    ],
  },
  {
    icon: UsersIcon,
    title: 'Team day',
    duration: 'Half a day',
    when: 'Week 3',
    description:
      'Walk us through your challenge, pair on a change, and meet the people you would work with.',
    who: 'Your future manager and two teammates',
    tips: ['Think out loud; how you get there matters more.', 'Ask what a bad week looks like.'],
  },
  {
    icon: HandshakeIcon,
    title: 'Offer',
    duration: '48 hours',
    when: 'Week 3',
    description:
      'A decision within two days of the team day, with the full offer in writing and time to think.',
    who: 'Your future manager',
    tips: ['Ask to talk to anyone on the team before you sign.'],
  },
]

const defaultPromises = [
  'We reply to every application within five days.',
  'You get feedback after every stage, even a no.',
  'The challenge is paid, and never used in the product.',
  'Interviews fit your calendar, not ours.',
]

const defaultLabels: Careers03Labels = {
  stages: 'Hiring stages',
  who: 'Who you will meet',
  tips: 'Tips',
  previous: 'Previous stage',
  next: 'Next stage',
  stageOf: 'Stage {index} of {count}',
}

const fill = (template: string, values: Record<string, string | number>) =>
  template.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ''))

/**
 * How hiring works, as stages you step through: a track of stages with their durations, a line
 * that fills up to the one you picked, and below it what happens, who you meet and tips to do
 * well. The stages are tabs, so arrow keys move between them. Promises to candidates sit beside.
 */
function Careers03({
  eyebrow,
  title = 'From hello to offer in about three weeks',
  description = 'Five steps, no trick questions, and a person on the other side of every one.',
  stages = defaultStages,
  promises = defaultPromises,
  cta = { label: 'See open roles', href: '#roles' },
  labels: labelsProp,
  className,
  ...props
}: Careers03Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const headingId = React.useId()
  const [active, setActive] = React.useState(0)
  const count = stages.length
  // The line runs between the first and last dots, so it fills by the gaps passed.
  const progress = count > 1 ? active / (count - 1) : 1

  return (
    <section
      data-slot="block-careers-03"
      aria-labelledby={headingId}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto max-w-6xl px-6 py-16 @3xl:py-24">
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

        <TabsPrimitive.Root
          value={String(active)}
          onValueChange={(value) => setActive(Number(value))}
          className="mt-12"
        >
          <div className="relative">
            {/* The track sits behind the dots: across on wide containers, down the side on narrow ones. */}
            <div
              aria-hidden
              className="absolute top-5 bottom-5 left-5 w-0.5 -translate-x-1/2 bg-border @3xl:top-5 @3xl:right-[calc(50%/var(--count))] @3xl:bottom-auto @3xl:left-[calc(50%/var(--count))] @3xl:h-0.5 @3xl:w-auto @3xl:translate-x-0 @3xl:-translate-y-1/2"
              style={{ '--count': count } as React.CSSProperties}
            >
              <div
                data-slot="careers-process-fill"
                className="h-(--fill) w-full origin-top bg-primary transition-[height,width] duration-(--duration-slow,300ms) ease-(--easing-emphasized,ease-out) motion-reduce:transition-none @3xl:h-full @3xl:w-(--fill)"
                style={{ '--fill': `${progress * 100}%` } as React.CSSProperties}
              />
            </div>
            <TabsPrimitive.List
              aria-label={labels.stages}
              className="relative grid gap-4 @3xl:grid-flow-col @3xl:auto-cols-fr @3xl:gap-2"
            >
              {stages.map(({ icon: Icon = ClockIcon, ...item }, i) => {
                const reached = i <= active
                return (
                  <TabsPrimitive.Trigger
                    key={item.title}
                    value={String(i)}
                    className="group/stage flex items-center gap-4 rounded-xl text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 @3xl:flex-col @3xl:gap-3 @3xl:text-center"
                  >
                    <span
                      className={cn(
                        'flex size-10 shrink-0 items-center justify-center rounded-full border-2 transition-[background-color,border-color,color,scale] duration-(--duration-normal,200ms) motion-reduce:transition-none',
                        reached
                          ? 'border-primary bg-primary text-primary-foreground'
                          : 'border-border bg-background text-muted-foreground group-hover/stage:border-foreground/40',
                        i === active && 'scale-110 shadow-lg shadow-primary/20',
                      )}
                    >
                      <Icon aria-hidden className="size-4.5" />
                    </span>
                    <span className="flex min-w-0 flex-col @3xl:items-center">
                      <span
                        className={cn(
                          'font-medium text-sm',
                          i !== active && 'text-muted-foreground group-hover/stage:text-foreground',
                        )}
                      >
                        {item.title}
                      </span>
                      <span className="text-caption text-muted-foreground tabular-nums">
                        {[item.when, item.duration].filter(Boolean).join(' · ')}
                      </span>
                    </span>
                  </TabsPrimitive.Trigger>
                )
              })}
            </TabsPrimitive.List>
          </div>

          <div className="mt-10 grid gap-6 @4xl:grid-cols-[minmax(0,1fr)_20rem]">
            {stages.map((item, i) => (
              <TabsPrimitive.Content
                key={item.title}
                value={String(i)}
                className="rounded-3xl border bg-card p-6 outline-none duration-(--duration-slow,300ms) animate-in fade-in-0 slide-in-from-bottom-2 focus-visible:ring-[3px] focus-visible:ring-ring/50 motion-reduce:animate-none @md:p-8"
              >
                <p className="text-caption text-muted-foreground tabular-nums">
                  {fill(labels.stageOf, { index: i + 1, count })}
                </p>
                <h3 className="mt-2 text-heading">{item.title}</h3>
                <p className="mt-1 inline-flex items-center gap-1.5 text-muted-foreground text-sm">
                  <ClockIcon aria-hidden className="size-3.5" />
                  {item.duration}
                </p>
                <div className="mt-4 max-w-xl text-pretty leading-relaxed">{item.description}</div>
                <div className="mt-6 grid gap-6 @2xl:grid-cols-2">
                  {item.who && (
                    <div>
                      <h4 className="flex items-center gap-2 font-medium text-sm">
                        <UsersIcon aria-hidden className="size-4 text-muted-foreground" />
                        {labels.who}
                      </h4>
                      <p className="mt-2 text-pretty text-muted-foreground text-sm">{item.who}</p>
                    </div>
                  )}
                  {item.tips && item.tips.length > 0 && (
                    <div>
                      <h4 className="flex items-center gap-2 font-medium text-sm">
                        <LightbulbIcon aria-hidden className="size-4 text-muted-foreground" />
                        {labels.tips}
                      </h4>
                      <ul className="mt-2 flex list-disc flex-col gap-1.5 pl-5 text-muted-foreground text-sm marker:text-primary">
                        {item.tips.map((tip) => (
                          <li key={tip} className="text-pretty">
                            {tip}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
                <div className="mt-8 flex gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    aria-label={labels.previous}
                    disabled={i === 0}
                    onClick={() => setActive(i - 1)}
                  >
                    <ArrowLeftIcon aria-hidden />
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    aria-label={labels.next}
                    disabled={i === count - 1}
                    onClick={() => setActive(i + 1)}
                  >
                    <ArrowRightIcon aria-hidden />
                  </Button>
                </div>
              </TabsPrimitive.Content>
            ))}

            {(promises.length > 0 || cta) && (
              <aside className="self-start rounded-3xl bg-muted/50 p-6 @md:p-8">
                {promises.length > 0 && (
                  <ul className="flex flex-col gap-4">
                    {promises.map((promise, i) => (
                      <li key={promise} className="flex gap-3 text-pretty text-sm">
                        <span
                          aria-hidden
                          className="flex size-6 shrink-0 items-center justify-center rounded-full bg-background font-medium text-xs tabular-nums ring-1 ring-border"
                        >
                          {i + 1}
                        </span>
                        <span className="pt-0.5">{promise}</span>
                      </li>
                    ))}
                  </ul>
                )}
                {cta && (
                  <a
                    href={cta.href}
                    className={cn(
                      'relative pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))] inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-5 font-medium text-primary-foreground text-sm outline-none transition-colors hover:bg-primary/90 focus-visible:ring-[3px] focus-visible:ring-ring/50',
                      promises.length > 0 && 'mt-6',
                    )}
                  >
                    {cta.label}
                    <ArrowRightIcon aria-hidden className="size-4" />
                  </a>
                )}
              </aside>
            )}
          </div>
        </TabsPrimitive.Root>
      </div>
    </section>
  )
}

export { Careers03 }
