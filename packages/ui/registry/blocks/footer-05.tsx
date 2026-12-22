'use client'

import { ArrowRightIcon, HeartIcon, RocketIcon, SparklesIcon, StarIcon } from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { Draggable } from '@/components/ui/draggable'
import { cn } from '@/lib/utils'

export interface Footer05Link {
  label: string
  href: string
}

export interface Footer05Column {
  title: string
  links: Footer05Link[]
}

export interface Footer05Sticker {
  /** The words on it. Also its name for screen readers and in the drag announcements. */
  label: string
  /** A small icon before the words, like `<HeartIcon />`. */
  icon?: React.ReactNode
  /** Where it starts, as CSS lengths from the top left of the footer, like `4%` or `1rem`. */
  top: string
  left: string
  /** Tilt in degrees. */
  rotate?: number
  /** Colors, like `bg-amber-300 text-amber-950`. */
  className?: string
}

export interface Footer05Props extends React.ComponentProps<'footer'> {
  brand?: { name: string; href?: string; legalName?: string }
  /** The big line on the card. */
  heading?: React.ReactNode
  description?: React.ReactNode
  /** The main button on the card. `null` hides it. */
  primaryAction?: Footer05Link | null
  /** The quiet button beside it. `null` hides it. */
  secondaryAction?: Footer05Link | null
  /** Stuck around the card. Drag them anywhere in the footer. */
  stickers?: Footer05Sticker[]
  /** A small line telling people the stickers move. `null` hides it. */
  hint?: React.ReactNode
  /** Titled lists of links under the card. */
  columns?: Footer05Column[]
  /** The line in the bottom bar. Default `© <year> <brand.legalName>`. */
  copyright?: React.ReactNode
  /** Links in the bottom bar. */
  legal?: Footer05Link[]
}

const links = (...labels: string[]) => labels.map((label) => ({ label, href: '#' }))

const defaultColumns: Footer05Column[] = [
  { title: 'Product', links: links('Features', 'Pricing', 'Changelog') },
  { title: 'Company', links: links('About', 'Careers', 'Press kit') },
  { title: 'Say hi', links: links('Contact', 'Community', 'Newsletter') },
]

const defaultStickers: Footer05Sticker[] = [
  {
    label: 'Made with love',
    icon: <HeartIcon />,
    top: '0.25rem',
    left: '4%',
    rotate: -8,
    className: 'bg-amber-300 text-amber-950',
  },
  {
    label: 'v2 is out',
    icon: <RocketIcon />,
    top: '0',
    left: 'min(72%, calc(100% - 8rem))',
    rotate: 7,
    className: 'bg-pink-400 text-pink-950',
  },
  {
    label: 'Ship it',
    icon: <StarIcon />,
    top: 'min(42%, 21rem)',
    left: 'min(86%, calc(100% - 7rem))',
    rotate: -12,
    className: 'bg-emerald-300 text-emerald-950',
  },
  {
    label: 'Zero bugs*',
    icon: <SparklesIcon />,
    top: 'min(50%, 22rem)',
    left: '2%',
    rotate: 10,
    className: 'bg-sky-300 text-sky-950',
  },
]

const touch =
  'relative pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))]'
const quiet = `${touch} rounded-sm text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50`

/**
 * A playful footer: a big call to action on a card that overlaps the top edge of the footer,
 * with stickers slapped around it that people can drag anywhere in the footer, by pointer or
 * from the keyboard (focus one, space to pick it up, arrows to move, space to drop, escape to
 * put it back). Under the card sit the wordmark, columns of links and the small print.
 *
 * The overlap stays inside the footer: the colored band starts halfway down the card, so it
 * needs no negative margins against whatever comes before it.
 */
function Footer05({
  brand = { name: 'Pebble', href: '#', legalName: 'Pebble Studio, Inc.' },
  heading = 'Ready when you are.',
  description = 'Start free, invite the team, and ship something people smile at by Friday.',
  primaryAction = { label: 'Start free', href: '#' },
  secondaryAction = { label: 'Talk to us', href: '#' },
  stickers = defaultStickers,
  hint = 'Psst: the stickers move. Drag them, or focus one and press space.',
  columns = defaultColumns,
  copyright = `© ${new Date().getFullYear()} ${brand.legalName ?? brand.name}`,
  legal = links('Privacy', 'Terms'),
  className,
  ...props
}: Footer05Props) {
  const titleId = React.useId()

  return (
    <footer
      data-slot="block-footer-05"
      className={cn('@container relative isolate w-full pt-6', className)}
      {...props}
    >
      <div className="relative z-10 mx-auto max-w-5xl px-6">
        <section
          aria-labelledby={titleId}
          className="relative overflow-hidden rounded-3xl bg-primary px-6 py-12 text-center text-primary-foreground shadow-xl @3xl:px-14 @3xl:py-16"
        >
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_0%,color-mix(in_oklab,var(--primary-foreground)_18%,transparent),transparent_55%),radial-gradient(circle_at_90%_100%,color-mix(in_oklab,var(--primary-foreground)_12%,transparent),transparent_50%)]"
          />
          <h2
            id={titleId}
            className="relative mx-auto max-w-2xl text-balance font-semibold text-[clamp(2rem,7cqw,3.75rem)] leading-[1.05] tracking-tight"
          >
            {heading}
          </h2>
          {description && (
            <p className="relative mx-auto mt-4 max-w-lg text-pretty text-primary-foreground/80">
              {description}
            </p>
          )}
          {(primaryAction || secondaryAction) && (
            <div className="relative mt-8 flex flex-col justify-center gap-3 @md:flex-row">
              {primaryAction && (
                <Button asChild size="lg" variant="secondary" className="group">
                  <a href={primaryAction.href}>
                    {primaryAction.label}
                    <ArrowRightIcon
                      aria-hidden
                      className="transition-transform duration-(--duration-fast,150ms) group-hover:translate-x-0.5 motion-reduce:transition-none"
                    />
                  </a>
                </Button>
              )}
              {secondaryAction && (
                <Button
                  asChild
                  size="lg"
                  variant="ghost"
                  className="text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground"
                >
                  <a href={secondaryAction.href}>{secondaryAction.label}</a>
                </Button>
              )}
            </div>
          )}
        </section>
      </div>

      <div className="-mt-28 border-t bg-muted/50 pt-40">
        <div className="mx-auto max-w-5xl px-6">
          <div className="grid gap-10 @3xl:grid-cols-[1fr_2fr]">
            <div className="flex flex-col items-start gap-3">
              <a
                href={brand.href ?? '/'}
                className={cn(
                  touch,
                  'rounded-md font-semibold text-subheading outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50',
                )}
              >
                {brand.name}
              </a>
              {hint && stickers.length > 0 && (
                <p className="max-w-xs text-muted-foreground text-sm">{hint}</p>
              )}
            </div>
            {columns.length > 0 && (
              <nav aria-label="Footer" className="grid grid-cols-2 gap-x-6 gap-y-8 @xl:grid-cols-3">
                {columns.map((column) => (
                  <div key={column.title}>
                    <h2 className="font-medium text-sm">{column.title}</h2>
                    <ul className="mt-4 flex flex-col gap-3">
                      {column.links.map((item) => (
                        <li key={item.label}>
                          <a href={item.href} className={`${quiet} text-sm`}>
                            {item.label}
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </nav>
            )}
          </div>
          <div className="mt-12 flex flex-col gap-3 border-t py-6 @2xl:flex-row @2xl:items-center @2xl:justify-between">
            {copyright && <p className="text-caption text-muted-foreground">{copyright}</p>}
            {legal.length > 0 && (
              <nav aria-label="Legal">
                <ul className="flex flex-wrap gap-x-6 gap-y-2">
                  {legal.map((item) => (
                    <li key={item.label}>
                      <a href={item.href} className={`${quiet} text-caption`}>
                        {item.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
            )}
          </div>
        </div>
      </div>

      {stickers.length > 0 && (
        // The layer spans the footer so the stickers can go anywhere in it, and lets clicks
        // through to the links everywhere a sticker is not.
        <div
          data-slot="footer-05-stickers"
          className="pointer-events-none absolute inset-0 z-20 overflow-hidden"
        >
          {stickers.map((sticker) => (
            <Draggable
              key={sticker.label}
              id={sticker.label}
              bounds="parent"
              className={cn(
                'pointer-events-auto absolute inline-flex min-h-11 select-none items-center gap-1.5 whitespace-nowrap rounded-full border-[3px] border-white px-4 py-2 font-semibold text-sm shadow-lg transition-[scale,box-shadow] duration-(--duration-fast,150ms) hover:scale-105 data-[dragging]:scale-110 data-[dragging]:border-white data-[dragging]:shadow-2xl motion-reduce:transition-none @max-md:px-3 @max-md:text-xs [&_svg]:size-4 [&_svg]:shrink-0',
                sticker.className,
              )}
              style={{ top: sticker.top, left: sticker.left, rotate: `${sticker.rotate ?? 0}deg` }}
            >
              {sticker.icon && <span aria-hidden>{sticker.icon}</span>}
              {sticker.label}
            </Draggable>
          ))}
        </div>
      )}
    </footer>
  )
}

export { Footer05 }
