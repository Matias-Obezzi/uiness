'use client'

import { AppleIcon, CheckIcon, type LucideIcon, PlayIcon, StarIcon } from 'lucide-react'
import * as React from 'react'
import { IPhone } from '@/components/ui/iphone'
import { QRCode } from '@/components/ui/qr-code'
import { cn } from '@/lib/utils'

export interface CtaStore {
  icon?: LucideIcon
  /** The small line above the store name, like "Download on the". */
  caption: string
  name: string
  href: string
}

export interface Cta03Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  /** The small line above the headline. `null` hides it. */
  eyebrow?: React.ReactNode | null
  title?: React.ReactNode
  /** The line under the headline. `null` hides it. */
  description?: React.ReactNode | null
  /** The store buttons. An empty list hides them. */
  stores?: CtaStore[]
  /** What the code opens, usually a link that sends each phone to its store. `null` hides it. */
  qrValue?: string | null
  /** The words beside the code, also what screen readers say for it. */
  qrLabel?: string
  /** The rating line under the buttons. `null` hides it. */
  rating?: React.ReactNode | null
  /** What shows on the phone. Defaults to a small sample home screen. */
  screen?: React.ReactNode
  /** What screen readers say for the phone. */
  screenAlt?: string
}

const defaultStores: CtaStore[] = [
  { icon: AppleIcon, caption: 'Download on the', name: 'App Store', href: '#' },
  { icon: PlayIcon, caption: 'Get it on', name: 'Google Play', href: '#' },
]

/** A sample home screen: a weekly goal ring and today's list. Shapes and numbers only, no words to translate. */
function SampleScreen() {
  const done = 0.72
  return (
    <div className="flex h-full flex-col gap-4 bg-gradient-to-b from-primary/15 via-background to-background px-4 pt-12 pb-6">
      <div className="flex items-center justify-between">
        <span className="h-2.5 w-20 rounded-full bg-foreground/80" />
        <span className="size-7 rounded-full bg-primary/30 ring-2 ring-background" />
      </div>
      <div className="relative mx-auto my-2 size-32">
        <svg aria-hidden viewBox="0 0 36 36" className="-rotate-90 size-full">
          <circle cx="18" cy="18" r="15.5" fill="none" strokeWidth="3.5" className="stroke-muted" />
          <circle
            cx="18"
            cy="18"
            r="15.5"
            fill="none"
            strokeWidth="3.5"
            strokeLinecap="round"
            pathLength={1}
            strokeDasharray={`${done} 1`}
            className="stroke-primary"
          />
        </svg>
        <span className="absolute inset-0 flex items-center justify-center font-semibold text-2xl tabular-nums">
          {Math.round(done * 100)}%
        </span>
      </div>
      {[0.9, 0.7, 0.8, 0.55].map((width, i) => (
        <div
          key={width}
          className="flex items-center gap-3 rounded-xl border bg-card/80 p-2.5 shadow-xs"
        >
          <span
            className={cn(
              'flex size-5 shrink-0 items-center justify-center rounded-full border',
              i < 2 && 'border-primary bg-primary text-primary-foreground',
            )}
          >
            {i < 2 && <CheckIcon className="size-3" strokeWidth={3} />}
          </span>
          <span
            className="h-2 rounded-full bg-foreground/25"
            style={{ width: `${width * 100}%` }}
          />
        </div>
      ))}
    </div>
  )
}

/**
 * A call to get the app: the pitch and the store buttons on one side, a phone on the other that
 * straightens up when the pointer comes over the section, and a code to scan when the page is
 * read on a computer. On a narrow screen, where the reader already holds the phone, the code
 * steps aside and the buttons do the work.
 */
function Cta03({
  eyebrow = 'Now on iPhone and Android',
  title = 'Take your week with you',
  description = 'Check off tasks on the train, catch up on the couch, and pick up where you left off on any device.',
  stores = defaultStores,
  qrValue = 'https://example.com/app',
  qrLabel = 'Scan with your phone camera to get the app',
  rating = '4.9 from 12,000+ reviews',
  screen,
  screenAlt = 'The app home screen with the weekly goal and today’s list',
  className,
  ...props
}: Cta03Props) {
  const headingId = React.useId()
  return (
    <section
      data-slot="block-cta-03"
      aria-labelledby={headingId}
      className={cn('@container group/cta-03 w-full', className)}
      {...props}
    >
      <div className="mx-auto max-w-6xl px-6 py-16 @3xl:py-24">
        <div className="relative isolate grid items-center gap-12 overflow-hidden rounded-3xl border bg-card px-6 pt-14 shadow-sm @3xl:grid-cols-[1.1fr_1fr] @3xl:px-14 @3xl:pt-0">
          <div
            aria-hidden
            className="-z-10 pointer-events-none absolute inset-0 bg-[radial-gradient(50%_60%_at_80%_70%,color-mix(in_oklch,var(--primary)_18%,transparent),transparent)]"
          />
          <div className="flex flex-col items-start @3xl:py-20">
            {eyebrow != null && (
              <p className="mb-4 text-eyebrow text-muted-foreground uppercase">{eyebrow}</p>
            )}
            <h2 id={headingId} className="text-balance text-title @3xl:text-display">
              {title}
            </h2>
            {description != null && (
              <p className="mt-5 max-w-md text-pretty text-lead text-muted-foreground">
                {description}
              </p>
            )}
            {stores.length > 0 && (
              <ul className="mt-8 flex flex-wrap gap-3">
                {stores.map(({ icon: Icon, caption, name, href }) => (
                  <li key={name}>
                    <a
                      href={href}
                      className="flex min-h-12 items-center gap-2.5 rounded-xl bg-foreground px-4 py-2 text-background shadow-sm outline-none transition-transform duration-(--duration-fast,150ms) hover:-translate-y-0.5 focus-visible:ring-[3px] focus-visible:ring-ring/50 motion-reduce:transition-none"
                    >
                      {Icon && <Icon aria-hidden className="size-6 shrink-0" />}
                      <span className="flex flex-col text-left leading-tight">
                        <span className="text-[10px] opacity-80">{caption}</span>
                        <span className="font-semibold text-base">{name}</span>
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            )}
            {rating != null && (
              <p className="mt-5 flex items-center gap-2 text-muted-foreground text-sm">
                <span aria-hidden className="flex text-amber-500">
                  {[0, 1, 2, 3, 4].map((i) => (
                    <StarIcon key={i} className="size-4 fill-current" />
                  ))}
                </span>
                {rating}
              </p>
            )}
            {qrValue != null && (
              <div className="mt-10 hidden items-center gap-4 rounded-2xl border bg-background/70 p-3 pr-5 backdrop-blur @3xl:flex">
                <QRCode
                  value={qrValue}
                  label={qrLabel}
                  size={96}
                  rounded
                  // Dark on white with a quiet zone, which every scanner reads, in either theme.
                  className="box-content rounded-lg bg-white p-3 text-black"
                />
                {/* The code already says these words to screen readers. */}
                <p aria-hidden className="max-w-40 text-muted-foreground text-sm">
                  {qrLabel}
                </p>
              </div>
            )}
          </div>
          <div className="relative mx-auto w-full max-w-[17rem] self-end">
            <IPhone
              role="img"
              aria-label={screenAlt}
              className="translate-y-10 rotate-6 transition-transform duration-(--duration-slow,300ms) ease-(--easing-emphasized,ease-out) group-hover/cta-03:translate-y-6 group-hover/cta-03:rotate-0 motion-reduce:transition-none"
            >
              {screen ?? <SampleScreen />}
            </IPhone>
          </div>
        </div>
      </div>
    </section>
  )
}

export { Cta03 }
