'use client'

import { ArrowRightIcon } from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { GradientSurface } from '@/components/ui/gradient-surface'
import { cn } from '@/lib/utils'

export interface Hero07Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  title?: React.ReactNode
  description?: React.ReactNode
  /** `null` hides a button. */
  primaryAction?: { label: string; href: string } | null
  secondaryAction?: { label: string; href: string } | null
  /** A short line under the buttons. `null` hides it. */
  note?: React.ReactNode | null
  /** A small label on the band, on a solid chip. `null` hides it. */
  caption?: React.ReactNode | null
  /** Two to five CSS colors for the band, from its top edge to its bottom edge. The first also tints the dark field around it. Default theme chart colors. */
  colors?: string[]
}

/**
 * A hero where the gradient is the picture: the words sit on the page, and under them a
 * full-bleed band of color winds across a dark field like a waveform, woven from fine threads
 * that follow its curves. The text never sits on the color, so it keeps full contrast; the
 * caption on the band has a solid chip of its own. The band drifts very slowly, and holds
 * still with reduced motion.
 */
function Hero07({
  title = 'Transcripts that never leave your laptop',
  description = 'Murmur records interviews and turns them into searchable text with every speaker named, right on your machine. No uploads, no minutes to buy.',
  primaryAction = { label: 'Download for Mac', href: '#' },
  secondaryAction = { label: 'How it stays local', href: '#' },
  note = 'Free for recordings under 30 minutes. Apple silicon and Intel.',
  caption = 'Interview with Dr. Okafor · 41:07',
  colors = ['var(--chart-2)', 'var(--chart-1)'],
  className,
  ...props
}: Hero07Props) {
  const headingId = React.useId()
  return (
    <section
      data-slot="block-hero-07"
      aria-labelledby={headingId}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto grid max-w-6xl gap-6 px-6 pt-16 pb-12 @3xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] @3xl:items-end @3xl:gap-12 @3xl:pt-24 @3xl:pb-16">
        <h1 id={headingId} className="text-balance text-title @2xl:text-display">
          {title}
        </h1>
        <div>
          {description && (
            <p className="text-pretty text-lead text-muted-foreground">{description}</p>
          )}
          {(primaryAction || secondaryAction) && (
            <div className="mt-6 flex flex-col items-stretch gap-3 @md:flex-row @md:items-center">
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
      </div>
      <GradientSurface
        data-slot="hero-07-band"
        shape="ribbon"
        surface="thread"
        texture={0.8}
        speed={0.15}
        seed={2}
        colors={colors}
        className="h-64 w-full @2xl:h-80 @5xl:h-[26rem]"
      >
        {caption && (
          <div className="mx-auto flex h-full max-w-6xl items-end px-6 pb-5">
            <p className="rounded-md bg-background px-2.5 py-1 font-mono text-caption text-foreground shadow-sm">
              {caption}
            </p>
          </div>
        )}
      </GradientSurface>
    </section>
  )
}

export { Hero07 }
