'use client'

import {
  AppleIcon,
  GitBranchIcon,
  type LucideIcon,
  MessagesSquareIcon,
  PlayIcon,
  RssIcon,
} from 'lucide-react'
import type * as React from 'react'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export interface Footer03Link {
  label: string
  href: string
}

export interface Footer03Column {
  title: string
  links: Footer03Link[]
}

export interface Footer03Social {
  /** Accessible name of the icon link, like `GitHub`. */
  label: string
  href: string
  icon: LucideIcon
}

export interface Footer03Status {
  /** What the pill says, like `All systems normal`. */
  label: string
  /** The status page. */
  href: string
  /** Sets the color of the dot. Default `ok`. */
  state?: 'ok' | 'degraded' | 'down'
}

export interface Footer03App {
  /** Which store, for the icon. */
  store: 'apple' | 'google'
  href: string
  /** The small line, like `Download on the`. */
  caption: string
  /** The big line, like `App Store`. */
  name: string
}

export interface Footer03Props extends React.ComponentProps<'footer'> {
  /** The wordmark and the copyright. */
  brand?: { name: string; href?: string; legalName?: string }
  /** A line or two under the wordmark. */
  description?: React.ReactNode
  /** Titled lists of links. Six fit across a wide container; narrow ones fold them into a list that opens one at a time. */
  columns?: Footer03Column[]
  /** The live status pill under the description. `null` hides it. */
  status?: Footer03Status | null
  /** Store badges under the status. */
  apps?: Footer03App[]
  socials?: Footer03Social[]
  /** The line in the bottom bar. Default `© <year> <brand.legalName>`. */
  copyright?: React.ReactNode
  /** Links in the bottom bar: privacy, terms, cookies. */
  legal?: Footer03Link[]
}

const links = (...labels: string[]) => labels.map((label) => ({ label, href: '#' }))

const defaultColumns: Footer03Column[] = [
  { title: 'Product', links: links('Overview', 'Features', 'Pricing', 'Changelog', 'Roadmap') },
  { title: 'Solutions', links: links('Startups', 'Enterprise', 'Agencies', 'Education') },
  { title: 'Developers', links: links('Documentation', 'API reference', 'SDKs', 'Status') },
  { title: 'Resources', links: links('Blog', 'Guides', 'Webinars', 'Templates') },
  { title: 'Company', links: links('About', 'Customers', 'Careers', 'Press') },
  { title: 'Support', links: links('Help center', 'Contact', 'Community', 'Security') },
]

const defaultApps: Footer03App[] = [
  { store: 'apple', href: '#', caption: 'Download on the', name: 'App Store' },
  { store: 'google', href: '#', caption: 'Get it on', name: 'Google Play' },
]

const defaultSocials: Footer03Social[] = [
  { label: 'GitHub', href: '#', icon: GitBranchIcon },
  { label: 'Community', href: '#', icon: MessagesSquareIcon },
  { label: 'RSS feed', href: '#', icon: RssIcon },
]

const defaultLegal: Footer03Link[] = links('Privacy', 'Terms', 'Cookies', 'Accessibility')

const dots = {
  ok: 'bg-emerald-500',
  degraded: 'bg-amber-500',
  down: 'bg-red-500',
}

const touch =
  'relative pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))]'
const quiet = `${touch} rounded-sm text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50`

/**
 * A mega footer for big sites: six columns of links beside the wordmark, a live status pill
 * and app store badges, with socials and the small print in a bottom bar. On a narrow
 * container the columns fold into an accordion, so a phone gets six tappable headings
 * instead of a long wall of links. Both layouts are in the page and CSS shows one, so the
 * switch is free of layout shift and needs no script; the hidden one is out of the
 * accessibility tree with it.
 */
function Footer03({
  brand = { name: 'Acme', href: '#', legalName: 'Acme, Inc.' },
  description = 'Everything your team needs to plan, ship and support, in one place.',
  columns = defaultColumns,
  status = { label: 'All systems normal', href: '#', state: 'ok' },
  apps = defaultApps,
  socials = defaultSocials,
  copyright = `© ${new Date().getFullYear()} ${brand.legalName ?? brand.name}`,
  legal = defaultLegal,
  className,
  ...props
}: Footer03Props) {
  const state = status?.state ?? 'ok'
  const list = (column: Footer03Column) => (
    <ul className="flex flex-col gap-3">
      {column.links.map((item) => (
        <li key={item.label}>
          <a href={item.href} className={`${quiet} text-sm`}>
            {item.label}
          </a>
        </li>
      ))}
    </ul>
  )

  return (
    <footer
      data-slot="block-footer-03"
      className={cn('@container w-full border-t bg-muted/30', className)}
      {...props}
    >
      <div className="mx-auto max-w-7xl px-6 pt-14 @3xl:pt-20">
        <div className="grid gap-10 @5xl:grid-cols-[16rem_1fr] @5xl:gap-16">
          <div className="flex flex-col items-start gap-5">
            <a
              href={brand.href ?? '/'}
              className={cn(
                touch,
                'flex items-center gap-2 rounded-md font-semibold text-subheading outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50',
              )}
            >
              <span
                aria-hidden
                className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground text-sm"
              >
                {brand.name.charAt(0)}
              </span>
              {brand.name}
            </a>
            {description && (
              <p className="max-w-xs text-pretty text-muted-foreground text-sm leading-relaxed">
                {description}
              </p>
            )}
            {status && (
              <a
                href={status.href}
                data-slot="footer-03-status"
                data-state={state}
                className={cn(
                  touch,
                  'inline-flex items-center gap-2 rounded-full border bg-background px-3 py-1.5 font-medium text-xs shadow-xs outline-none transition-colors hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50',
                )}
              >
                <span aria-hidden className="relative flex size-2">
                  {state === 'ok' && (
                    <span
                      className={cn(
                        'absolute inset-0 animate-ping rounded-full opacity-75 motion-reduce:animate-none',
                        dots.ok,
                      )}
                    />
                  )}
                  <span className={cn('relative size-2 rounded-full', dots[state])} />
                </span>
                {status.label}
              </a>
            )}
            {apps.length > 0 && (
              <ul className="flex flex-wrap gap-2">
                {apps.map((app) => {
                  const Icon = app.store === 'apple' ? AppleIcon : PlayIcon
                  return (
                    <li key={app.store + app.name}>
                      <a
                        href={app.href}
                        className="flex h-11 items-center gap-2 rounded-lg bg-foreground px-3 text-background outline-none ring-offset-2 ring-offset-background transition-opacity hover:opacity-85 focus-visible:ring-[3px] focus-visible:ring-ring/50"
                      >
                        <Icon aria-hidden className="size-5 shrink-0" />
                        <span className="flex flex-col text-left leading-tight">
                          <span className="text-[10px] opacity-80">{app.caption}</span>
                          <span className="font-semibold text-sm">{app.name}</span>
                        </span>
                      </a>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>

          {columns.length > 0 && (
            <>
              <nav
                aria-label="Footer"
                data-slot="footer-03-columns"
                className="hidden gap-x-6 gap-y-10 @2xl:grid @2xl:grid-cols-3 @5xl:grid-cols-(--footer-cols)"
                style={
                  {
                    '--footer-cols': `repeat(${columns.length}, minmax(0, 1fr))`,
                  } as React.CSSProperties
                }
              >
                {columns.map((column) => (
                  <div key={column.title}>
                    <h2 className="mb-4 font-medium text-sm">{column.title}</h2>
                    {list(column)}
                  </div>
                ))}
              </nav>
              <nav aria-label="Footer" data-slot="footer-03-accordion" className="@2xl:hidden">
                <Accordion type="single" collapsible className="border-y">
                  {columns.map((column) => (
                    <AccordionItem key={column.title} value={column.title}>
                      <AccordionTrigger className="hover:no-underline">
                        {column.title}
                      </AccordionTrigger>
                      <AccordionContent className="pb-5">{list(column)}</AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              </nav>
            </>
          )}
        </div>

        <div className="mt-14 flex flex-col gap-4 border-t py-6 @3xl:flex-row @3xl:items-center @3xl:justify-between">
          <div className="flex flex-col gap-3 @xl:flex-row @xl:items-center @xl:gap-6">
            {copyright && <p className="text-caption text-muted-foreground">{copyright}</p>}
            {legal.length > 0 && (
              <nav aria-label="Legal">
                <ul className="flex flex-wrap gap-x-5 gap-y-2">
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
          {socials.length > 0 && (
            <ul className="-ml-2 flex gap-1">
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
        </div>
      </div>
    </footer>
  )
}

export { Footer03 }
