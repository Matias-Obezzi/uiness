'use client'

import {
  ArrowRightIcon,
  ArrowUpIcon,
  GitBranchIcon,
  LoaderCircleIcon,
  type LucideIcon,
  MailCheckIcon,
  MessagesSquareIcon,
  RssIcon,
} from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useInView } from '@/hooks/use-in-view'
import { useMotionReady } from '@/hooks/use-motion-ready'
import { cn } from '@/lib/utils'

export interface Footer02Link {
  label: string
  href: string
}

export interface Footer02Social {
  /** Accessible name of the icon link, like `GitHub`. */
  label: string
  href: string
  icon: LucideIcon
}

export interface Footer02Column {
  title: string
  links: Footer02Link[]
}

export interface Footer02Newsletter {
  title: React.ReactNode
  /** Label of the email field. */
  label?: string
  placeholder?: string
  /** Text of the submit button. */
  button?: string
  /** What shows in place of the form once subscribed. */
  success?: React.ReactNode
  /** What shows when `onSubscribe` throws. */
  error?: React.ReactNode
}

export interface Footer02Props extends React.ComponentProps<'footer'> {
  /** The giant wordmark across the bottom, and the copyright. */
  brand?: { name: string; legalName?: string }
  /** Titled lists of links, two to four read best. */
  columns?: Footer02Column[]
  /** The signup beside the links. `null` hides it. */
  newsletter?: Footer02Newsletter | null
  /** Called with the email when the signup is sent. Return a promise to show a pending state. */
  onSubscribe?: (email: string) => void | Promise<void>
  socials?: Footer02Social[]
  /** The line in the bottom bar. Default `© <year> <brand.legalName>`. */
  copyright?: React.ReactNode
  /** Text of the button that scrolls back up. `null` hides it. */
  backToTop?: string | null
}

const defaultSocials: Footer02Social[] = [
  { label: 'GitHub', href: '#', icon: GitBranchIcon },
  { label: 'Community', href: '#', icon: MessagesSquareIcon },
  { label: 'RSS feed', href: '#', icon: RssIcon },
]

const defaultColumns: Footer02Column[] = [
  {
    title: 'Product',
    links: [
      { label: 'Features', href: '#' },
      { label: 'Pricing', href: '#' },
      { label: 'Changelog', href: '#' },
    ],
  },
  {
    title: 'Resources',
    links: [
      { label: 'Documentation', href: '#' },
      { label: 'Guides', href: '#' },
      { label: 'Status', href: '#' },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'About', href: '#' },
      { label: 'Careers', href: '#' },
      { label: 'Contact', href: '#' },
    ],
  },
]

const defaultNewsletter: Footer02Newsletter = {
  title: 'One short email a month. What shipped, nothing else.',
  label: 'Email address',
  placeholder: 'you@company.com',
  button: 'Subscribe',
  success: 'You are on the list. Check your inbox to confirm.',
  error: 'That did not go through. Try again in a moment.',
}

const noise = `url("data:image/svg+xml,${encodeURIComponent(
  "<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='3' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 .5 0 0 0 0 .5 0 0 0 0 .5 0 0 0 .6 0'/></filter><rect width='100%' height='100%' filter='url(#n)'/></svg>",
)}")`

const link =
  'relative pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))] rounded-sm text-muted-foreground text-sm outline-none transition-colors hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50'

type Status = 'idle' | 'pending' | 'done' | 'error'

/**
 * A reveal footer: it sits still underneath the page, and the content scrolls up off it like a
 * curtain, uncovering a wordmark that fills the width, with links, a signup, social icons and a
 * button back to the top. The wordmark's letters rise in as it is uncovered.
 *
 * The reveal is plain CSS: the footer is `sticky` to the bottom and sits under what comes
 * before it. Make it the last child of the element that holds the page, and give the content
 * before it `relative z-10` and a background so it covers the footer until it scrolls past.
 * Anywhere else it is an ordinary footer.
 */
function Footer02({
  brand = { name: 'Harbor', legalName: 'Harbor Labs, Inc.' },
  columns = defaultColumns,
  newsletter = defaultNewsletter,
  onSubscribe,
  socials = defaultSocials,
  copyright = `© ${new Date().getFullYear()} ${brand.legalName ?? brand.name}`,
  backToTop = 'Back to top',
  className,
  ...props
}: Footer02Props) {
  const emailId = React.useId()
  const [status, setStatus] = React.useState<Status>('idle')
  const edge = React.useRef<HTMLDivElement>(null)
  const word = React.useRef<HTMLSpanElement>(null)
  // The sticky footer is on screen from the start, just covered, so watching it would fire
  // at once. The edge marks where the content ends: once it is up the screen, it is revealed.
  const revealed = useInView(edge, { amount: 0, margin: '0px 0px -12% 0px' })
  const ready = useMotionReady(word)
  const risen = ready !== 'armed' || revealed
  // Width of the word per pixel of font size, so `100cqw / fit` fills the line. Until it is
  // measured, a guess from the letter count.
  const [fit, setFit] = React.useState(brand.name.length * 0.62)

  // biome-ignore lint/correctness/useExhaustiveDependencies: a new word needs measuring again
  React.useEffect(() => {
    const el = word.current
    if (!el) return
    let live = true
    const measure = () => {
      const size = Number.parseFloat(getComputedStyle(el).fontSize)
      if (live && size > 0 && el.offsetWidth > 0) setFit(el.offsetWidth / size)
    }
    // Measure again once the web font has replaced the fallback, which is wider or narrower.
    const frame = requestAnimationFrame(measure)
    document.fonts?.ready.then(measure)
    return () => {
      live = false
      cancelAnimationFrame(frame)
    }
  }, [brand.name])

  const subscribe = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (status === 'pending') return
    const email = String(new FormData(event.currentTarget).get('email') ?? '').trim()
    setStatus('pending')
    try {
      await onSubscribe?.(email)
      setStatus('done')
    } catch {
      setStatus('error')
    }
  }

  const toTop = () => {
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' })
    // Send keyboard focus up too, so the next Tab starts at the top of the page.
    const body = document.body
    body.setAttribute('tabindex', '-1')
    body.focus({ preventScroll: true })
    body.addEventListener('blur', () => body.removeAttribute('tabindex'), { once: true })
  }

  return (
    <>
      <div ref={edge} aria-hidden className="h-px -mb-px" />
      <footer
        data-slot="block-footer-02"
        className={cn(
          '@container sticky bottom-0 z-0 w-full overflow-hidden border-t bg-muted',
          className,
        )}
        {...props}
      >
        <div className="mx-auto max-w-6xl px-6 pt-14 @3xl:pt-16">
          <div className="grid gap-10 @3xl:grid-cols-12">
            {newsletter && (
              <div aria-live="polite" className="@3xl:col-span-5">
                <h2 className="max-w-sm text-balance text-subheading">{newsletter.title}</h2>
                {status === 'done' ? (
                  <p className="mt-5 flex items-center gap-3 text-sm">
                    <MailCheckIcon aria-hidden className="size-5 shrink-0 text-primary" />
                    {newsletter.success}
                  </p>
                ) : (
                  <form onSubmit={subscribe} className="mt-5 flex max-w-sm flex-col gap-2">
                    <Label htmlFor={emailId} className="sr-only">
                      {newsletter.label ?? 'Email address'}
                    </Label>
                    <div className="flex gap-2">
                      <Input
                        id={emailId}
                        name="email"
                        type="email"
                        required
                        autoComplete="email"
                        placeholder={newsletter.placeholder}
                        aria-invalid={status === 'error' || undefined}
                        className="h-10 bg-background"
                      />
                      <Button type="submit" size="lg" disabled={status === 'pending'}>
                        {newsletter.button ?? 'Subscribe'}
                        {status === 'pending' ? (
                          <LoaderCircleIcon
                            aria-hidden
                            className="animate-spin motion-reduce:animate-none"
                          />
                        ) : (
                          <ArrowRightIcon aria-hidden />
                        )}
                      </Button>
                    </div>
                    {status === 'error' && newsletter.error && (
                      <p role="alert" className="text-destructive text-sm">
                        {newsletter.error}
                      </p>
                    )}
                  </form>
                )}
              </div>
            )}
            {columns.length > 0 && (
              <nav
                aria-label="Footer"
                className="grid grid-cols-2 gap-x-6 gap-y-8 @xl:grid-cols-(--footer-cols) @3xl:col-span-6 @3xl:col-start-7"
                style={
                  {
                    '--footer-cols': `repeat(${columns.length}, minmax(0, 1fr))`,
                  } as React.CSSProperties
                }
              >
                {columns.map((column) => (
                  <div key={column.title}>
                    <h2 className="font-medium text-sm">{column.title}</h2>
                    <ul className="mt-4 flex flex-col gap-3">
                      {column.links.map((item) => (
                        <li key={item.label}>
                          <a href={item.href} className={link}>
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

          <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t pt-6">
            {copyright && <p className="text-caption text-muted-foreground">{copyright}</p>}
            <div className="flex items-center gap-1">
              {socials.length > 0 && (
                <ul className="flex gap-1">
                  {socials.map(({ label, href, icon: Icon }) => (
                    <li key={label}>
                      <Button
                        asChild
                        variant="ghost"
                        size="icon"
                        className="text-muted-foreground hover:text-foreground"
                      >
                        <a href={href} aria-label={label} title={label}>
                          <Icon />
                        </a>
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
              {backToTop && (
                <Button variant="outline" size="sm" onClick={toTop} className="group ml-2">
                  {backToTop}
                  <ArrowUpIcon
                    aria-hidden
                    className="transition-transform duration-(--duration-fast,150ms) group-hover:-translate-y-0.5"
                  />
                </Button>
              )}
            </div>
          </div>
        </div>

        <div aria-hidden className="@container overflow-hidden px-4 pt-6">
          <span
            ref={word}
            data-slot="footer-02-wordmark"
            className="mx-auto block w-fit select-none whitespace-nowrap font-bold leading-none"
            // Capped by the screen height: the footer has to fit on screen for the reveal to work.
            style={{ fontSize: `min(calc(99cqw / ${fit}), 40svh)` }}
          >
            {/* Padding widens each letter's box past the glyph so the clipped gradient covers it;
                the larger negative margin tightens the tracking instead of letter-spacing. */}
            {Array.from(brand.name).map((letter, i) => (
              <span
                // biome-ignore lint/suspicious/noArrayIndexKey: letters are positions in the word
                key={i}
                className="-mx-[0.06em] inline-block bg-clip-text px-[0.04em] pb-[0.1em] text-transparent transition-[translate,opacity] duration-[calc(var(--duration-slower,500ms)*1.6)] ease-(--easing-emphasized,cubic-bezier(0.16,1,0.3,1)) motion-reduce:transition-none"
                style={{
                  backgroundImage: `${noise}, linear-gradient(to bottom, var(--foreground), color-mix(in oklab, var(--primary) 55%, transparent))`,
                  ...(risen
                    ? { transitionDelay: `${i * 60}ms` }
                    : { translate: '0 100%', opacity: 0 }),
                }}
              >
                {letter === ' ' ? '\u00a0' : letter}
              </span>
            ))}
          </span>
        </div>
      </footer>
    </>
  )
}

export { Footer02 }
