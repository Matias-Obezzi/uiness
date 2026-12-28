'use client'

import type * as React from 'react'
import { GradientSurface } from '@/components/ui/gradient-surface'
import { cn } from '@/lib/utils'

export interface Footer06Link {
  label: string
  href: string
}

export interface Footer06Column {
  title: string
  links: Footer06Link[]
}

export interface Footer06Props extends React.ComponentProps<'footer'> {
  /** `{ name, href?, logo?, legalName? }` for the wordmark and the copyright. Without a logo the mark shows the first letter. */
  brand?: { name: string; href?: string; logo?: React.ReactNode; legalName?: string }
  /** A line or two under the wordmark. */
  description?: React.ReactNode
  /** Titled lists of links. Three or four read best. */
  columns?: Footer06Column[]
  /** The line in the bottom bar. Default `© <year> <brand.legalName>`. */
  copyright?: React.ReactNode
  /** Links in the bottom bar. */
  legal?: Footer06Link[]
  /** Two to five CSS colors for the band along the top, from left to right. Default the page background into theme chart colors. */
  colors?: string[]
}

const links = (...labels: string[]) => labels.map((label) => ({ label, href: '#' }))

const defaultColumns: Footer06Column[] = [
  { title: 'Product', links: links('Invoices', 'Expenses', 'Payroll', 'Pricing') },
  { title: 'Help', links: links('Guides', 'Tax calendar', 'Status', 'Contact') },
  { title: 'Company', links: links('About', 'Journal', 'Careers', 'Press') },
]

const touch =
  'relative pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))]'
const quiet = `${touch} rounded-sm text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50`

/**
 * A plain footer with one strong edge: a thin band along its top, dithered from the page
 * background into the theme colors in hard steps like an old palette screen. Under it sit the
 * wordmark, plain columns of links and the small print. Nothing moves, and no text sits on the
 * band.
 */
function Footer06({
  brand = { name: 'Tally', href: '#', legalName: 'Tally Books, Lda.' },
  description = 'Bookkeeping for studios of two to twenty. Made in Porto.',
  columns = defaultColumns,
  copyright = `© ${new Date().getFullYear()} ${brand.legalName ?? brand.name}`,
  legal = links('Privacy', 'Terms', 'Imprint'),
  colors = ['var(--background)', 'var(--chart-2)', 'var(--chart-3)'],
  className,
  ...props
}: Footer06Props) {
  return (
    <footer data-slot="block-footer-06" className={cn('@container w-full', className)} {...props}>
      <GradientSurface
        data-slot="footer-06-band"
        shape="linear"
        angle={90}
        surface="dither"
        texture={1}
        scale={2}
        speed={0}
        colors={colors}
        className="h-4 w-full @3xl:h-6"
      />
      <div className="mx-auto max-w-6xl px-6 pt-12 @3xl:pt-16">
        <div className="grid gap-10 @3xl:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] @3xl:gap-16">
          <div className="flex flex-col items-start gap-3">
            <a
              href={brand.href ?? '/'}
              className={cn(
                touch,
                'flex items-center gap-2 rounded-md font-semibold text-subheading outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50',
              )}
            >
              <span
                aria-hidden
                className="flex size-7 items-center justify-center overflow-hidden rounded-md bg-foreground text-background text-sm [&_svg]:size-4"
              >
                {brand.logo ?? brand.name.charAt(0)}
              </span>
              {brand.name}
            </a>
            {description && (
              <p className="max-w-xs text-pretty text-muted-foreground text-sm">{description}</p>
            )}
          </div>

          {columns.length > 0 && (
            <nav
              aria-label="Footer"
              className="grid grid-cols-2 gap-x-6 gap-y-10 @2xl:grid-cols-(--footer-cols)"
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
                    {column.links.map((link) => (
                      <li key={link.label}>
                        <a href={link.href} className={`${quiet} text-sm`}>
                          {link.label}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </nav>
          )}
        </div>

        <div className="mt-12 flex flex-col gap-4 border-t py-6 @2xl:flex-row @2xl:items-center @2xl:justify-between">
          {copyright && <p className="text-caption text-muted-foreground">{copyright}</p>}
          {legal.length > 0 && (
            <nav aria-label="Legal">
              <ul className="flex flex-wrap gap-x-6 gap-y-2">
                {legal.map((link) => (
                  <li key={link.label}>
                    <a href={link.href} className={`${quiet} text-caption`}>
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          )}
        </div>
      </div>
    </footer>
  )
}

export { Footer06 }
