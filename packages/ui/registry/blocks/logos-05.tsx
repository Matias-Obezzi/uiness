'use client'

import * as React from 'react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { cn } from '@/lib/utils'

export interface CloudLogo {
  /** The company name, read out and shown as the wordmark. */
  name: string
  /** One or two letters in a badge before the name, for a lettermark logo. */
  mark?: string
  /** Classes for the wordmark, to give each logo its own type: `font-serif italic`, `font-mono`. */
  className?: string
}

export interface LogoCategory {
  /** The tab's words, like `Fintech`. */
  label: string
  /** A line over the logos of this tab. */
  description?: React.ReactNode
  logos: CloudLogo[]
}

export interface Logos05Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  title?: React.ReactNode
  /** One tab each. Their labels must be unique. */
  categories?: LogoCategory[]
}

const defaultCategories: LogoCategory[] = [
  {
    label: 'Fintech',
    description: 'Banks, wallets and payment apps that move money every second.',
    logos: [
      { name: 'Ledgerly', mark: 'L', className: 'font-semibold tracking-tight' },
      { name: 'COINCRAFT', className: 'font-black tracking-[0.15em]' },
      { name: 'paywise', className: 'font-mono font-medium' },
      { name: 'Meridian', mark: 'M', className: 'font-serif' },
      { name: 'Tallyho', className: 'font-bold italic' },
      { name: 'Vaultline', mark: 'V', className: 'font-medium' },
    ],
  },
  {
    label: 'Health',
    description: 'Clinics and care teams that keep patient records in one place.',
    logos: [
      { name: 'Carewell', mark: 'C', className: 'font-semibold' },
      { name: 'pulse', className: 'font-extrabold lowercase tracking-tighter' },
      { name: 'Medora', className: 'font-serif italic' },
      { name: 'VITALIS', mark: 'Vi', className: 'font-bold tracking-wide' },
      { name: 'Kindred', className: 'font-light tracking-tight' },
    ],
  },
  {
    label: 'Retail',
    description: 'Stores and brands that sell online and on the high street.',
    logos: [
      { name: 'Shopfront', mark: 'S', className: 'font-semibold tracking-tight' },
      { name: 'Marigold', className: 'font-serif font-semibold' },
      { name: 'cartel', className: 'font-mono font-bold' },
      { name: 'OUTFITTR', className: 'font-black tracking-[0.2em]' },
      { name: 'Basket&Co', mark: 'B', className: 'font-medium italic' },
      { name: 'Nook', className: 'font-extrabold' },
    ],
  },
]

/**
 * A logo cloud sorted by industry. Tabs switch between fintech, health and retail, or any
 * groups you pass, each with its own line and count, and the new logos rise in one after
 * another. With reduced motion they simply appear.
 */
function Logos05({
  title = 'Trusted in every industry',
  categories = defaultCategories,
  className,
  ...props
}: Logos05Props) {
  const headingId = React.useId()
  return (
    <section
      data-slot="block-logos-05"
      aria-labelledby={headingId}
      className={cn('@container relative w-full', className)}
      {...props}
    >
      <div className="mx-auto flex max-w-5xl flex-col items-center px-6 py-12 @3xl:py-16">
        <h2
          id={headingId}
          className="text-balance text-center font-semibold text-2xl tracking-tight"
        >
          {title}
        </h2>
        <Tabs defaultValue={categories[0]?.label} className="mt-6 w-full items-center gap-6">
          <TabsList className="h-auto max-w-full flex-wrap">
            {categories.map((category) => (
              <TabsTrigger key={category.label} value={category.label} className="h-8 px-3">
                {category.label}{' '}
                <span className="text-muted-foreground text-xs tabular-nums">
                  {category.logos.length}
                </span>
              </TabsTrigger>
            ))}
          </TabsList>
          {categories.map((category) => (
            <TabsContent key={category.label} value={category.label} className="w-full">
              {category.description && (
                <p className="text-pretty text-center text-muted-foreground text-sm">
                  {category.description}
                </p>
              )}
              <ul className="mt-6 grid grid-cols-2 gap-3 @xl:grid-cols-3">
                {category.logos.map((logo, i) => (
                  <li
                    key={logo.name}
                    // Panels mount fresh on every switch, so each logo starts from below once.
                    style={{ transitionDelay: `${i * 50}ms` }}
                    className="flex h-20 items-center justify-center gap-2 whitespace-nowrap rounded-xl border bg-card text-muted-foreground transition-[opacity,translate] duration-500 ease-out hover:text-foreground starting:translate-y-2 starting:opacity-0 motion-reduce:transition-none"
                  >
                    {logo.mark && (
                      <span className="flex size-7 items-center justify-center rounded-md bg-current/10 font-bold text-xs tracking-tight">
                        {logo.mark}
                      </span>
                    )}
                    <span className={cn('text-lg leading-none @xl:text-xl', logo.className)}>
                      {logo.name}
                    </span>
                  </li>
                ))}
              </ul>
            </TabsContent>
          ))}
        </Tabs>
      </div>
    </section>
  )
}

export { Logos05 }
