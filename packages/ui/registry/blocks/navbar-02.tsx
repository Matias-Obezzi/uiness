'use client'

import { MenuIcon, XIcon } from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { GlassCard } from '@/components/ui/glass-card'
import { Popover, PopoverAnchor, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { cn } from '@/lib/utils'

/** Whose site this is. The same shape as the `brand` of the other blocks. */
export interface NavbarBrand {
  name: string
  /** Where the wordmark goes. Default `/`. */
  href?: string
  /** The mark before the name. Without one it shows the first letter. */
  logo?: React.ReactNode
}

export interface NavbarLink {
  label: string
  href: string
  /** Marks the link as the page you are on. */
  current?: boolean
}

export interface NavbarAction {
  label: string
  href: string
}

export interface Navbar02Props extends React.ComponentProps<'header'> {
  brand?: NavbarBrand
  links?: NavbarLink[]
  /** The button at the end. `null` hides it. */
  primaryAction?: NavbarAction | null
  /** Slide away while the page scrolls down and come back on the way up. Default true. */
  hideOnScroll?: boolean
  /** Accessible name of the menu button on narrow widths. */
  menuLabel?: string
}

const defaultLinks: NavbarLink[] = [
  { label: 'Product', href: '#', current: true },
  { label: 'Stories', href: '#' },
  { label: 'Pricing', href: '#' },
  { label: 'Docs', href: '#' },
]

/** Pixels the bar must come loose from the top before it shrinks. */
const LOOSE = 24
/** Smaller scroll steps than this keep the bar where it is, so a trackpad's jitter does not flicker it. */
const STEP = 4

/**
 * How far the sticky header has come loose from the top of its parent, and which way the page
 * last scrolled. Scroll events are heard on the way down to whatever scrolled, so it works for
 * the page and for any scrolling box that holds the header.
 */
function useScrollState(header: React.RefObject<HTMLElement | null>, hideOnScroll: boolean) {
  const [state, setState] = React.useState({ shrunk: false, hidden: false })
  React.useEffect(() => {
    const positions = new WeakMap<Element, number>()
    // Where every box that could scroll the header starts, so the first scroll has a direction.
    for (let box = header.current?.parentElement; box; box = box.parentElement) {
      positions.set(box, box.scrollTop)
    }
    const onScroll = (event: Event) => {
      const el = header.current
      const parent = el?.parentElement
      const target =
        event.target === document
          ? (document.scrollingElement ?? document.documentElement)
          : event.target
      if (!el || !parent || !(target instanceof Element) || !target.contains(el)) return
      const y = target.scrollTop
      const previous = positions.get(target) ?? y
      positions.set(target, y)
      const loose =
        el.getBoundingClientRect().top - parent.getBoundingClientRect().top + parent.scrollTop
      const shrunk = loose > LOOSE
      setState((s) => {
        const hidden =
          hideOnScroll && shrunk && (Math.abs(y - previous) < STEP ? s.hidden : y > previous)
        return s.shrunk === shrunk && s.hidden === hidden ? s : { shrunk, hidden }
      })
    }
    window.addEventListener('scroll', onScroll, { capture: true, passive: true })
    return () => window.removeEventListener('scroll', onScroll, { capture: true })
  }, [header, hideOnScroll])
  return state
}

/**
 * A floating pill of frosted glass that sits just under the top of the page. Once the page
 * scrolls it narrows and lifts with a deeper shadow; scrolling down slides it out of the way
 * and scrolling up brings it back, as does tabbing into it. Narrow containers fold the links
 * into a glass panel that drops from the pill. The glass turns solid for reduced transparency.
 */
function Navbar02({
  brand = { name: 'Lumen', href: '#' },
  links = defaultLinks,
  primaryAction = { label: 'Get the app', href: '#' },
  hideOnScroll = true,
  menuLabel = 'Menu',
  className,
  ...props
}: Navbar02Props) {
  const header = React.useRef<HTMLElement>(null)
  const [open, setOpen] = React.useState(false)
  const { shrunk, hidden: scrolledAway } = useScrollState(header, hideOnScroll)
  const hidden = scrolledAway && !open

  return (
    <header
      ref={header}
      data-slot="block-navbar-02"
      data-shrunk={shrunk ? '' : undefined}
      data-hidden={hidden ? '' : undefined}
      className={cn(
        '@container sticky top-0 z-(--z-sticky,40) w-full px-3 pt-3 transition-transform duration-(--duration-slow,300ms) ease-(--easing-emphasized,cubic-bezier(0.16,1,0.3,1)) focus-within:translate-y-0 motion-reduce:transition-none',
        hidden && '-translate-y-[calc(100%+1rem)]',
        className,
      )}
      {...props}
    >
      <Popover open={open} onOpenChange={setOpen}>
        <GlassCard
          depth={shrunk ? 2 : 1}
          className={cn(
            'mx-auto flex h-14 max-w-5xl items-center gap-2 rounded-full pr-2 pl-3 transition-[max-width,translate,box-shadow] duration-(--duration-slow,300ms) ease-(--easing-emphasized,cubic-bezier(0.16,1,0.3,1)) motion-reduce:transition-none',
            shrunk && 'max-w-2xl translate-y-1',
          )}
        >
          <a
            href={brand.href ?? '/'}
            className="relative pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))] flex shrink-0 items-center gap-2 rounded-full pr-2 font-semibold outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            <span
              aria-hidden
              className="flex size-8 items-center justify-center rounded-full bg-foreground text-background text-sm [&_svg]:size-4"
            >
              {brand.logo ?? brand.name.charAt(0)}
            </span>
            {brand.name}
          </a>

          {links.length > 0 && (
            <nav aria-label="Main" className="mx-auto hidden @2xl:block">
              <ul className="flex items-center gap-0.5">
                {links.map((link) => (
                  <li key={link.label}>
                    <a
                      href={link.href}
                      aria-current={link.current ? 'page' : undefined}
                      className="block rounded-full px-3.5 py-1.5 text-foreground/75 text-sm outline-none transition-colors hover:bg-foreground/5 hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-[current=page]:bg-foreground/10 aria-[current=page]:font-medium aria-[current=page]:text-foreground"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          )}

          <div className="ml-auto flex items-center gap-1 @2xl:ml-0">
            {primaryAction && (
              <Button asChild size="sm" className="hidden rounded-full @md:inline-flex">
                <a href={primaryAction.href}>{primaryAction.label}</a>
              </Button>
            )}
            {links.length > 0 && (
              <PopoverTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={menuLabel}
                  className="relative rounded-full @2xl:hidden"
                >
                  <MenuIcon
                    className={cn(
                      'absolute transition-[transform,opacity] duration-(--duration-normal,200ms) motion-reduce:transition-none',
                      open && 'rotate-90 opacity-0',
                    )}
                  />
                  <XIcon
                    className={cn(
                      'absolute transition-[transform,opacity] duration-(--duration-normal,200ms) motion-reduce:transition-none',
                      !open && '-rotate-90 opacity-0',
                    )}
                  />
                </Button>
              </PopoverTrigger>
            )}
          </div>
          {/* The menu panel lines up with the whole pill. After the trigger, so Radix takes it as the anchor. */}
          <PopoverAnchor className="pointer-events-none absolute inset-0" />
        </GlassCard>

        <PopoverContent
          align="center"
          sideOffset={8}
          aria-label={menuLabel}
          className="w-(--radix-popover-trigger-width) border-0 bg-transparent p-0 shadow-none"
        >
          <GlassCard depth={2} className="rounded-3xl p-2">
            <nav aria-label="Main">
              <ul className="flex flex-col">
                {links.map((link) => (
                  <li key={link.label}>
                    <a
                      href={link.href}
                      aria-current={link.current ? 'page' : undefined}
                      onClick={() => setOpen(false)}
                      className="flex rounded-2xl px-4 py-3 font-medium text-body outline-none transition-colors hover:bg-foreground/5 focus-visible:bg-foreground/10 aria-[current=page]:bg-foreground/10"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
            {primaryAction && (
              <Button asChild className="mt-2 w-full rounded-full">
                <a href={primaryAction.href} onClick={() => setOpen(false)}>
                  {primaryAction.label}
                </a>
              </Button>
            )}
          </GlassCard>
        </PopoverContent>
      </Popover>
    </header>
  )
}

export { Navbar02 }
