'use client'

import {
  ArrowLeftIcon,
  ArrowRightIcon,
  ArrowUpRightIcon,
  CreditCardIcon,
  GiftIcon,
  GlobeIcon,
  LockIcon,
  PlugIcon,
  UsersIcon,
} from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { ProximityGlow, ProximityGlowItem } from '@/components/ui/proximity-glow'
import { cn } from '@/lib/utils'

export interface FaqCard {
  question: string
  answer: React.ReactNode
  /** The two lines on the card. Default a plain-string answer, cut to fit. */
  teaser?: string
  icon?: React.ReactNode
}

export interface Faq05Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  /** An optional small line above the heading. Off unless you pass one. */
  eyebrow?: React.ReactNode | null
  title?: React.ReactNode
  /** The lead under the heading. `null` hides it. */
  description?: React.ReactNode | null
  items?: FaqCard[]
  previousLabel?: string
  nextLabel?: string
  /** The position shown in the dialog, like "2 of 6". */
  positionLabel?: (index: number, total: number) => string
}

const defaultItems: FaqCard[] = [
  {
    icon: <GiftIcon />,
    question: 'Is there a free plan?',
    answer:
      'Yes. The Starter plan is free forever for up to three projects and two members, with no credit card needed. Upgrade whenever you outgrow it; everything you made comes along.',
  },
  {
    icon: <CreditCardIcon />,
    question: 'How does billing work?',
    answer:
      'Monthly or yearly, by card or invoice. Upgrades apply right away and are prorated to the day; downgrades take effect at the end of the period you paid for.',
  },
  {
    icon: <UsersIcon />,
    question: 'Who counts as a seat?',
    answer:
      'Only people who edit. Viewers, commenters and guests are free, however many you invite, so the whole company can follow along.',
  },
  {
    icon: <LockIcon />,
    question: 'How is my data protected?',
    answer:
      'Encrypted at rest and in transit, backed up hourly, and audited every year for SOC 2 Type II. Single sign-on and audit logs come with Business.',
  },
  {
    icon: <PlugIcon />,
    question: 'What can it connect to?',
    answer:
      'Slack, GitHub, Linear, Figma and Notion out of the box. Everything else through webhooks, Zapier or the REST API, available on every plan.',
  },
  {
    icon: <GlobeIcon />,
    question: 'Can I choose where data lives?',
    answer:
      'Yes, the EU or the US, picked when you create the workspace. Data and backups stay in that region, and you can move later with no downtime.',
  },
]

/**
 * Questions as a grid of cards whose borders glow toward the pointer. A card opens its answer in a
 * dialog with previous and next buttons, and the arrow keys, to read on without closing; on close,
 * focus returns to the card of the question last read.
 */
function Faq05({
  eyebrow,
  title = 'Good questions',
  description = 'The things people ask before they sign up. Open any card for the full answer.',
  items = defaultItems,
  previousLabel = 'Previous question',
  nextLabel = 'Next question',
  positionLabel = (index, total) => `${index + 1} of ${total}`,
  className,
  ...props
}: Faq05Props) {
  const headingId = React.useId()
  const [open, setOpen] = React.useState(false)
  // Kept after closing so the dialog keeps its words through the exit animation.
  const [shown, setShown] = React.useState(0)
  const cards = React.useRef<(HTMLButtonElement | null)[]>([])
  const item = items[shown]

  const show = (i: number) => {
    setShown(i)
    setOpen(true)
  }
  const step = (by: number) => show((shown + by + items.length) % items.length)

  return (
    <section
      data-slot="block-faq-05"
      aria-labelledby={headingId}
      className={cn('@container relative w-full', className)}
      {...props}
    >
      <div className="mx-auto max-w-6xl px-6 py-16 @3xl:py-24">
        <div className="mx-auto max-w-2xl text-center">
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

        <ProximityGlow className="mt-12">
          <ul className="grid gap-4 @xl:grid-cols-2 @4xl:grid-cols-3">
            {items.map((card, i) => (
              <li key={card.question}>
                <ProximityGlowItem className="h-full transition-transform duration-(--duration-normal,200ms) has-[button:hover]:-translate-y-0.5 motion-reduce:transition-none motion-reduce:has-[button:hover]:translate-y-0">
                  <button
                    ref={(el) => {
                      cards.current[i] = el
                    }}
                    type="button"
                    aria-haspopup="dialog"
                    onClick={() => show(i)}
                    className="group/card flex h-full w-full flex-col items-start gap-4 rounded-xl p-5 text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
                  >
                    {card.icon && (
                      <span
                        aria-hidden
                        className="flex size-10 items-center justify-center rounded-lg border bg-muted/60 [&_svg]:size-5"
                      >
                        {card.icon}
                      </span>
                    )}
                    <span className="font-semibold text-base">{card.question}</span>
                    <span className="line-clamp-2 text-muted-foreground text-sm">
                      {card.teaser ?? (typeof card.answer === 'string' ? card.answer : null)}
                    </span>
                    <ArrowUpRightIcon
                      aria-hidden
                      className="mt-auto size-4 text-muted-foreground transition-transform duration-(--duration-normal,200ms) group-hover/card:translate-x-0.5 group-hover/card:-translate-y-0.5 group-hover/card:text-foreground motion-reduce:transition-none"
                    />
                  </button>
                </ProximityGlowItem>
              </li>
            ))}
          </ul>
        </ProximityGlow>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        {item && (
          <DialogContent
            onKeyDown={(e) => {
              if (e.key === 'ArrowRight') step(1)
              else if (e.key === 'ArrowLeft') step(-1)
            }}
            onCloseAutoFocus={(e) => {
              e.preventDefault()
              cards.current[shown]?.focus()
            }}
            className="sm:max-w-xl"
          >
            <DialogHeader className="text-left">
              {item.icon && (
                <span
                  aria-hidden
                  className="mb-2 flex size-10 items-center justify-center rounded-lg border bg-muted/60 [&_svg]:size-5"
                >
                  {item.icon}
                </span>
              )}
              <DialogTitle className="pr-6 text-xl">{item.question}</DialogTitle>
              <DialogDescription asChild>
                <div
                  key={shown}
                  className="text-pretty text-base leading-relaxed motion-safe:animate-in motion-safe:fade-in-0"
                >
                  {item.answer}
                </div>
              </DialogDescription>
            </DialogHeader>
            {items.length > 1 && (
              <DialogFooter className="mt-2 flex-row items-center justify-between sm:justify-between">
                <span className="text-muted-foreground text-sm tabular-nums">
                  {positionLabel(shown, items.length)}
                </span>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="icon"
                    aria-label={previousLabel}
                    aria-keyshortcuts="ArrowLeft"
                    onClick={() => step(-1)}
                  >
                    <ArrowLeftIcon aria-hidden />
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    aria-label={nextLabel}
                    aria-keyshortcuts="ArrowRight"
                    onClick={() => step(1)}
                  >
                    <ArrowRightIcon aria-hidden />
                  </Button>
                </div>
              </DialogFooter>
            )}
          </DialogContent>
        )}
      </Dialog>
    </section>
  )
}

export { Faq05 }
