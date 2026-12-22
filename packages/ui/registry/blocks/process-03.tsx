'use client'

import { CheckIcon, CreditCardIcon, FileTextIcon, PackageCheckIcon, UploadIcon } from 'lucide-react'
import * as React from 'react'
import { StackScroll, StackScrollItem } from '@/components/ui/stack-scroll'
import { cn } from '@/lib/utils'

export interface ProcessCardStep {
  title: string
  description?: React.ReactNode
  /** Short lines with a check before each. */
  points?: string[]
  /** The picture on the card: beside the words when the card is wide, under them when narrow. */
  visual?: React.ReactNode
}

export interface Process03Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  /** The small line above the heading. `null` hides it. */
  eyebrow?: React.ReactNode
  title?: React.ReactNode
  description?: React.ReactNode
  /** Three to five steps read best. */
  steps?: ProcessCardStep[]
  /** Where the first card sticks, in pixels from the top of the scroller. Default 96. */
  top?: number
}

const frame =
  'flex h-full min-h-44 flex-col justify-center gap-2.5 rounded-2xl border bg-muted/40 p-5'

const defaultSteps: ProcessCardStep[] = [
  {
    title: 'Upload your files',
    description: 'Drop in the PDF, the STEP model or a photo of a sketch. We take it from there.',
    points: ['Up to 2 GB per file', 'Encrypted at rest'],
    visual: (
      <div className={cn(frame, 'items-center border-dashed text-center')}>
        <UploadIcon aria-hidden className="size-6 text-primary" />
        <p className="font-medium text-sm">bracket-v3.step</p>
        <div className="h-1.5 w-40 overflow-hidden rounded-full bg-border">
          <div className="h-full w-3/4 rounded-full bg-primary" />
        </div>
      </div>
    ),
  },
  {
    title: 'Get a quote in minutes',
    description: 'Material, finish and lead time priced line by line. No call, no waiting a week.',
    points: ['Twelve materials', 'Price locked for 30 days'],
    visual: (
      <div className={frame}>
        {[
          ['Aluminium 6061', '$184.00'],
          ['Anodized, black', '$22.50'],
          ['Ships in 5 days', 'Free'],
        ].map(([label, price]) => (
          <div
            key={label}
            className="flex items-center justify-between gap-4 rounded-lg border bg-background px-3 py-2 text-sm"
          >
            <span className="flex items-center gap-2">
              <FileTextIcon aria-hidden className="size-4 text-muted-foreground" />
              {label}
            </span>
            <span className="font-medium tabular-nums">{price}</span>
          </div>
        ))}
      </div>
    ),
  },
  {
    title: 'Approve and pay',
    description: 'One click when it looks right. Pay by card or on invoice with 30-day terms.',
    points: ['Net 30 for teams', 'Cancel free before production'],
    visual: (
      <div className={cn(frame, 'items-center text-center')}>
        <CreditCardIcon aria-hidden className="size-6 text-primary" />
        <p className="font-semibold text-2xl tabular-nums">$206.50</p>
        <span className="rounded-full bg-primary px-4 py-1.5 font-medium text-primary-foreground text-sm">
          Approve order
        </span>
      </div>
    ),
  },
  {
    title: 'Parts at your door',
    description: 'Every part is measured before it ships, and the report comes in the box.',
    points: ['Tracked shipping', 'Inspection report included'],
    visual: (
      <div className={cn(frame, 'items-center text-center')}>
        <span className="flex size-12 items-center justify-center rounded-full bg-emerald-500/15">
          <PackageCheckIcon aria-hidden className="size-6 text-emerald-600 dark:text-emerald-400" />
        </span>
        <p className="font-medium">Delivered Thursday</p>
        <p className="text-muted-foreground text-sm">12 parts, all within tolerance</p>
      </div>
    ),
  },
]

/**
 * A "how it works" where each step is a large card that sticks as you scroll and the next one
 * slides up and stacks on top, the ones underneath shrinking back. The heading stays beside the
 * pile when wide and sits above it when narrow. With reduced motion the cards still stack but
 * never shrink.
 */
function Process03({
  eyebrow = 'How it works',
  title = 'Custom parts without the back and forth',
  description = 'From a file on your laptop to machined parts on your desk, in four steps.',
  steps = defaultSteps,
  top = 96,
  className,
  ...props
}: Process03Props) {
  const headingId = React.useId()
  return (
    <section
      data-slot="block-process-03"
      aria-labelledby={headingId}
      className={cn('@container relative w-full', className)}
      {...props}
    >
      <div className="mx-auto grid max-w-6xl gap-12 px-6 py-16 @4xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] @4xl:gap-16 @3xl:py-24">
        <div className="max-w-xl @4xl:sticky @4xl:self-start" style={{ top }}>
          {eyebrow && <p className="mb-3 text-eyebrow text-primary uppercase">{eyebrow}</p>}
          <h2 id={headingId} className="text-balance text-title">
            {title}
          </h2>
          {description && (
            <p className="mt-4 text-pretty text-lead text-muted-foreground">{description}</p>
          )}
        </div>

        <StackScroll role="list" top={top} offset={20} data-slot="process-03-steps">
          {steps.map((step, i) => (
            <StackScrollItem
              key={step.title}
              index={i}
              role="listitem"
              className="@container rounded-3xl border bg-card p-6 text-card-foreground shadow-xl @md:p-8"
            >
              <div className="grid gap-6 @lg:grid-cols-2 @lg:items-center">
                <div>
                  <span
                    aria-hidden
                    className="block font-semibold text-6xl text-primary tabular-nums leading-none tracking-tighter"
                  >
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <h3 className="mt-5 font-semibold text-2xl tracking-tight">
                    <span className="sr-only">{i + 1}. </span>
                    {step.title}
                  </h3>
                  {step.description && (
                    <div className="mt-2 text-pretty text-muted-foreground">{step.description}</div>
                  )}
                  {step.points && step.points.length > 0 && (
                    <ul className="mt-5 grid gap-2 text-sm">
                      {step.points.map((point) => (
                        <li key={point} className="flex items-center gap-2">
                          <CheckIcon aria-hidden className="size-4 shrink-0 text-primary" />
                          {point}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                {step.visual}
              </div>
            </StackScrollItem>
          ))}
        </StackScroll>
      </div>
    </section>
  )
}

export { Process03 }
