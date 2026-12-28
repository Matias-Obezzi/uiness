'use client'

import { ArrowRightIcon } from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { GradientSurface } from '@/components/ui/gradient-surface'
import { cn } from '@/lib/utils'

export interface Cta06Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  title?: React.ReactNode
  description?: React.ReactNode
  /** `null` hides a button. */
  primaryAction?: { label: string; href: string } | null
  secondaryAction?: { label: string; href: string } | null
  /** A short line under the buttons. `null` hides it. */
  note?: React.ReactNode | null
  /** Two to five CSS colors for the halftone, from the small dots to the big ones. Default theme chart colors. */
  colors?: string[]
}

/**
 * A closing call to action printed in halftone: a band of dots that swell from left to right
 * on a dark ground, and the words on a plain card laid over its quiet end (under a strip of
 * dots, on a narrow container). The card is solid, so the text has the same contrast wherever
 * the dots fall. Nothing moves.
 */
function Cta06({
  title = 'Proofs on your desk by Thursday',
  description = 'Upload a PDF before noon and we print 25 proof copies on recycled stock and ship them the same day. From $48.',
  primaryAction = { label: 'Upload a PDF', href: '#' },
  secondaryAction = { label: 'Order paper samples', href: '#' },
  note = 'A page comes out wrong? We reprint it free.',
  colors = ['var(--chart-1)', 'var(--chart-2)'],
  className,
  ...props
}: Cta06Props) {
  const headingId = React.useId()
  return (
    <section
      data-slot="block-cta-06"
      aria-labelledby={headingId}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto max-w-6xl px-6 py-16 @3xl:py-24">
        <GradientSurface
          data-slot="cta-06-band"
          shape="linear"
          angle={270}
          surface="halftone"
          texture={0.9}
          scale={1.6}
          speed={0}
          colors={colors}
          className="rounded-3xl p-3 pt-32 @md:p-4 @md:pt-40 @3xl:py-16 @3xl:pr-[40%] @3xl:pl-12"
        >
          <div className="rounded-2xl bg-background p-6 shadow-lg @md:p-8 @3xl:p-10">
            <h2 id={headingId} className="text-balance text-title">
              {title}
            </h2>
            {description && (
              <p className="mt-4 max-w-lg text-pretty text-lead text-muted-foreground">
                {description}
              </p>
            )}
            {(primaryAction || secondaryAction) && (
              <div className="mt-8 flex flex-col items-stretch gap-3 @md:flex-row @md:items-center">
                {primaryAction && (
                  <Button asChild size="lg">
                    <a href={primaryAction.href}>
                      {primaryAction.label}
                      <ArrowRightIcon aria-hidden />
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
            {note && <p className="mt-4 text-caption text-muted-foreground">{note}</p>}
          </div>
        </GradientSurface>
      </div>
    </section>
  )
}

export { Cta06 }
