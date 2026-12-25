'use client'

import {
  BabyIcon,
  CoinsIcon,
  GlobeIcon,
  GraduationCapIcon,
  HeartPulseIcon,
  type LucideIcon,
  PlaneIcon,
  RefreshCwIcon,
  SparklesIcon,
  SunIcon,
} from 'lucide-react'
import * as React from 'react'
import { FlipCard, FlipCardBack, FlipCardFront } from '@/components/ui/flip-card'
import { Reveal } from '@/components/ui/reveal'
import { cn } from '@/lib/utils'

export interface CareersValue {
  title: string
  description: React.ReactNode
}

export interface CareersBenefit {
  icon?: LucideIcon
  title: string
  /** One line on the front of the card. */
  summary: string
  /** Like `Health` or `Money`. The filter offers every category found. */
  category: string
  /** The fine print on the back of the card. */
  details: string[]
}

export interface Careers04Labels {
  values: string
  benefits: string
  /** Accessible name of the row of category chips. */
  category: string
  all: string
  /** `{count}` is replaced. */
  count: string
  /** The hint on the front of each card. */
  flip: string
}

export interface Careers04Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  /** An optional small line above the heading. Off unless you pass one. */
  eyebrow?: React.ReactNode | null
  title?: React.ReactNode
  /** The lead under the heading. `null` hides it. */
  description?: React.ReactNode | null
  /** An empty list hides the values. */
  values?: CareersValue[]
  /** An empty list hides the benefits. */
  benefits?: CareersBenefit[]
  labels?: Partial<Careers04Labels>
}

const defaultValues: CareersValue[] = [
  {
    title: 'Write it down',
    description:
      'Decisions live in documents, not in meetings. Anyone can read why we did anything, from any time zone.',
  },
  {
    title: 'Small team, big trust',
    description:
      'No approvals for what you can undo. You own your work from the first sketch to the support ticket.',
  },
  {
    title: 'Kind and direct',
    description:
      'We say the hard thing early, with care, and we expect the same back. Feedback is a gift, not a verdict.',
  },
  {
    title: 'Rest is part of the work',
    description:
      'Nobody gets a medal for long hours. We plan for holidays, sick days and life, so the work keeps going.',
  },
]

const defaultBenefits: CareersBenefit[] = [
  {
    icon: HeartPulseIcon,
    title: 'Health, fully covered',
    summary: 'For you and the people you live with.',
    category: 'Health',
    details: ['Medical, dental and vision', 'Therapy sessions, 12 a year', 'No waiting period'],
  },
  {
    icon: BabyIcon,
    title: 'Paid parental leave',
    summary: 'Twenty weeks, whoever you are in the family.',
    category: 'Health',
    details: ['20 weeks at full pay', 'A gradual return over a month', 'Applies to adoption too'],
  },
  {
    icon: SunIcon,
    title: '30 days off',
    summary: 'Plus local holidays, and we check you take them.',
    category: 'Time',
    details: [
      '30 days plus public holidays',
      'A week off between Christmas and New Year',
      'A month off after five years',
    ],
  },
  {
    icon: GlobeIcon,
    title: 'Work from anywhere',
    summary: 'Remote first, with hubs if you like a desk.',
    category: 'Time',
    details: [
      '€1,500 to set up your home office',
      'Coworking paid anywhere',
      'Four weeks a year from abroad',
    ],
  },
  {
    icon: CoinsIcon,
    title: 'Equity for everyone',
    summary: 'Every hire owns a piece of what we build.',
    category: 'Money',
    details: ['Stock options for every role', 'Ten years to exercise', 'Refreshed every year'],
  },
  {
    icon: SparklesIcon,
    title: 'Open salaries',
    summary: 'Bands are public inside, and the same everywhere.',
    category: 'Money',
    details: ['One band per level', 'Reviewed twice a year', 'No negotiation games'],
  },
  {
    icon: GraduationCapIcon,
    title: 'Learning budget',
    summary: '€2,000 a year to get better at anything.',
    category: 'Growth',
    details: [
      'Books, courses and conferences',
      'Four learning days a year',
      'Language classes count',
    ],
  },
  {
    icon: PlaneIcon,
    title: 'Offsites, twice a year',
    summary: 'A week together somewhere new.',
    category: 'Growth',
    details: [
      'Travel and stay paid',
      'Partners welcome on the last day',
      'Planned by a different team each time',
    ],
  },
]

const defaultLabels: Careers04Labels = {
  values: 'What we value',
  benefits: 'Benefits',
  category: 'Category',
  all: 'All',
  count: '{count} benefits',
  flip: 'Details',
}

const fill = (template: string, values: Record<string, string | number>) =>
  template.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ''))

const chip =
  'relative pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))] inline-flex h-8 items-center gap-2 rounded-full border px-3 font-medium text-sm outline-none transition-colors duration-(--duration-fast,150ms) focus-visible:ring-[3px] focus-visible:ring-ring/50'

/**
 * Values and benefits: the values as a numbered editorial list that cascades in, then the
 * benefits as cards that turn over to their fine print when pointed at, tapped or pressed
 * with Enter. Chips filter the benefits by category. With reduced motion the cards cross-fade
 * instead of turning, and nothing slides in.
 */
function Careers04({
  eyebrow,
  title = 'How we work, and how we look after you',
  description = 'The few rules we hold each other to, and what we give back for the work.',
  values = defaultValues,
  benefits = defaultBenefits,
  labels: labelsProp,
  className,
  ...props
}: Careers04Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const headingId = React.useId()
  const valuesId = React.useId()
  const benefitsId = React.useId()
  const [category, setCategory] = React.useState<string | null>(null)

  const categories = [...new Set(benefits.map((benefit) => benefit.category))]
  const shown = category ? benefits.filter((benefit) => benefit.category === category) : benefits

  return (
    <section
      data-slot="block-careers-04"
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

        {values.length > 0 && (
          <div className="mt-16 grid gap-8 @4xl:grid-cols-[16rem_minmax(0,1fr)] @4xl:gap-16">
            <h3 id={valuesId} className="text-heading @4xl:sticky @4xl:top-24 @4xl:self-start">
              {labels.values}
            </h3>
            <Reveal stagger={80} aria-labelledby={valuesId} className="border-t">
              {values.map((value, i) => (
                <div
                  key={value.title}
                  className="group grid grid-cols-[3rem_minmax(0,1fr)] gap-4 border-b py-8 @2xl:grid-cols-[5rem_minmax(0,1fr)]"
                >
                  <span
                    aria-hidden
                    className="font-semibold text-3xl text-muted-foreground/40 tabular-nums transition-colors duration-(--duration-normal,200ms) group-hover:text-primary @2xl:text-5xl"
                  >
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <div>
                    <h4 className="text-balance font-semibold text-subheading @2xl:text-2xl">
                      {value.title}
                    </h4>
                    <p className="mt-2 max-w-xl text-pretty text-muted-foreground leading-relaxed">
                      {value.description}
                    </p>
                  </div>
                </div>
              ))}
            </Reveal>
          </div>
        )}

        {benefits.length > 0 && (
          <div className="mt-20 @3xl:mt-24">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 id={benefitsId} className="text-heading">
                {labels.benefits}
              </h3>
              <p aria-live="polite" className="text-muted-foreground text-sm tabular-nums">
                {fill(labels.count, { count: shown.length })}
              </p>
            </div>
            {categories.length > 1 && (
              // biome-ignore lint/a11y/useSemanticElements: a fieldset would bring a border and a legend to undo
              <div role="group" aria-label={labels.category} className="mt-6 flex flex-wrap gap-2">
                {[null, ...categories].map((name) => {
                  const pressed = category === name
                  return (
                    <button
                      key={name ?? '*'}
                      type="button"
                      aria-pressed={pressed}
                      onClick={() => setCategory(name)}
                      className={cn(
                        chip,
                        pressed
                          ? 'border-foreground bg-foreground text-background'
                          : 'bg-background text-muted-foreground hover:bg-accent hover:text-foreground',
                      )}
                    >
                      {name ?? labels.all}
                    </button>
                  )
                })}
              </div>
            )}
            <ul
              aria-labelledby={benefitsId}
              className="mt-6 grid gap-4 @xl:grid-cols-2 @4xl:grid-cols-4"
            >
              {shown.map(({ icon: Icon = SparklesIcon, ...benefit }, i) => (
                <li
                  key={benefit.title}
                  className="fill-mode-backwards duration-(--duration-slow,300ms) animate-in fade-in-0 zoom-in-95 motion-reduce:animate-none"
                  style={{ animationDelay: `${i * 50}ms` }}
                >
                  <FlipCard className="size-full rounded-2xl">
                    <FlipCardFront className="flex min-h-52 flex-col rounded-2xl p-5">
                      <span
                        aria-hidden
                        className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary"
                      >
                        <Icon className="size-5" />
                      </span>
                      <h4 className="mt-5 font-medium">{benefit.title}</h4>
                      <p className="mt-1 text-pretty text-muted-foreground text-sm">
                        {benefit.summary}
                      </p>
                      <span className="mt-auto inline-flex items-center gap-1.5 pt-4 text-caption text-muted-foreground">
                        <RefreshCwIcon aria-hidden className="size-3" />
                        {labels.flip}
                      </span>
                    </FlipCardFront>
                    <FlipCardBack className="flex min-h-52 flex-col rounded-2xl border-primary/30 bg-primary p-5 text-primary-foreground">
                      <p className="font-medium">{benefit.title}</p>
                      <ul className="mt-3 flex flex-col gap-2 text-sm">
                        {benefit.details.map((detail) => (
                          <li key={detail} className="flex gap-2 text-pretty">
                            <span
                              aria-hidden
                              className="mt-2 size-1 shrink-0 rounded-full bg-current"
                            />
                            {detail}
                          </li>
                        ))}
                      </ul>
                    </FlipCardBack>
                  </FlipCard>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  )
}

export { Careers04 }
