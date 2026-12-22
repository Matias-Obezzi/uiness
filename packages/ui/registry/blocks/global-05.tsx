'use client'

import { CheckIcon } from 'lucide-react'
import * as React from 'react'
import { ChipGroup, ChipGroupItem } from '@/components/ui/chip-group'
import { DottedMap } from '@/components/ui/dotted-map'
import { Marquee } from '@/components/ui/marquee'
import { useInView } from '@/hooks/use-in-view'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { cn } from '@/lib/utils'

export interface GlobalLocale {
  /** BCP 47 tag that formats the price and the date, like `es-AR`. */
  code: string
  /** The language's own name, like `Español`. */
  label: string
  /** ISO 4217 code, like `ARS`. */
  currency: string
  /** The plan's price in that currency. */
  price: number
  greeting: string
  /** Shown before the renewal date. */
  renews: string
  cta: string
  dir?: 'ltr' | 'rtl'
  /** Where the language is pinned on the map. */
  lat: number
  lng: number
}

export interface Global05Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  /** The small line above the heading. `null` hides it. */
  eyebrow?: React.ReactNode
  title?: React.ReactNode
  description?: React.ReactNode
  /** What localization covers, as a checklist. */
  points?: string[]
  locales?: GlobalLocale[]
  /** The plan name on the preview card, kept the same in every language. */
  plan?: string
  /** The renewal date the card formats. */
  date?: Date
  /** Accessible name of the language picker. */
  pickerLabel?: string
  /** Milliseconds each language shows during the tour. Default 3200. */
  interval?: number
}

const defaultLocales: GlobalLocale[] = [
  {
    code: 'en-US',
    label: 'English',
    currency: 'USD',
    price: 12,
    greeting: 'Welcome back, Ana',
    renews: 'Renews on',
    cta: 'Upgrade now',
    lat: 40.7,
    lng: -74,
  },
  {
    code: 'es-AR',
    label: 'Español',
    currency: 'ARS',
    price: 11900,
    greeting: 'Hola de nuevo, Ana',
    renews: 'Se renueva el',
    cta: 'Mejorar ahora',
    lat: -34.6,
    lng: -58.4,
  },
  {
    code: 'pt-BR',
    label: 'Português',
    currency: 'BRL',
    price: 59.9,
    greeting: 'Bem-vinda de volta, Ana',
    renews: 'Renova em',
    cta: 'Fazer upgrade',
    lat: -23.5,
    lng: -46.6,
  },
  {
    code: 'de-DE',
    label: 'Deutsch',
    currency: 'EUR',
    price: 11,
    greeting: 'Willkommen zurück, Ana',
    renews: 'Verlängert sich am',
    cta: 'Jetzt upgraden',
    lat: 52.5,
    lng: 13.4,
  },
  {
    code: 'ar-EG',
    label: 'العربية',
    currency: 'EGP',
    price: 590,
    greeting: 'مرحبًا بعودتك يا آنا',
    renews: 'يتجدد في',
    cta: 'رقِّ الآن',
    dir: 'rtl',
    lat: 30,
    lng: 31.2,
  },
  {
    code: 'hi-IN',
    label: 'हिन्दी',
    currency: 'INR',
    price: 999,
    greeting: 'वापसी पर स्वागत है, आना',
    renews: 'नवीनीकरण',
    cta: 'अभी अपग्रेड करें',
    lat: 28.6,
    lng: 77.2,
  },
  {
    code: 'ja-JP',
    label: '日本語',
    currency: 'JPY',
    price: 1800,
    greeting: 'おかえりなさい、アナさん',
    renews: '次回更新日',
    cta: '今すぐアップグレード',
    lat: 35.7,
    lng: 139.7,
  },
]

const defaultPoints = [
  'Prices in the local currency, rounded the way people expect',
  'Dates, numbers and plurals written the local way',
  'Right to left layouts that mirror on their own',
  'Translations reviewed by people who live there',
]

/**
 * A localization showcase: a pricing card that takes a tour through languages, rewriting its
 * greeting, price, date and button line by line, mirroring for right to left scripts and
 * moving a pin on the map behind it. Price and date come from Intl, so they are formatted for
 * real. Picking a language stops the tour; it never starts with reduced motion.
 */
function Global05({
  eyebrow = 'Localization',
  title = 'Feels local in every market',
  description = 'One product, written and priced for the people reading it. Switch the language and watch the whole page follow.',
  points = defaultPoints,
  locales = defaultLocales,
  plan = 'Pro',
  date = new Date(Date.UTC(2027, 2, 14)),
  pickerLabel = 'Preview language',
  interval = 3200,
  className,
  ...props
}: Global05Props) {
  const headingId = React.useId()
  const ref = React.useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { once: false })
  const reduced = useReducedMotion()
  const [index, setIndex] = React.useState(0)
  const [touring, setTouring] = React.useState(true)
  const count = locales.length

  React.useEffect(() => {
    if (!touring || reduced || !inView || count < 2) return
    const id = setInterval(() => setIndex((i) => (i + 1) % count), interval)
    return () => clearInterval(id)
  }, [touring, reduced, inView, count, interval])

  const locale = locales[index % Math.max(count, 1)]
  const price = locale
    ? new Intl.NumberFormat(locale.code, { style: 'currency', currency: locale.currency }).format(
        locale.price,
      )
    : ''
  const renewal = locale
    ? new Intl.DateTimeFormat(locale.code, { dateStyle: 'long', timeZone: 'UTC' }).format(date)
    : ''

  return (
    <section
      data-slot="block-global-05"
      aria-labelledby={headingId}
      className={cn('@container relative w-full overflow-hidden', className)}
      {...props}
    >
      {/* Decoration: every greeting at once, drifting past. */}
      <Marquee aria-hidden duration={60} gap="3rem" className="pt-12 @3xl:pt-16">
        {locales.map((l) => (
          <span
            key={l.code}
            lang={l.code}
            className="whitespace-nowrap font-semibold text-4xl text-muted-foreground/25 tracking-tight @3xl:text-6xl"
          >
            {l.greeting.split(/[,،、]/)[0]}
          </span>
        ))}
      </Marquee>

      <div className="mx-auto grid max-w-6xl items-center gap-12 px-6 pt-8 pb-16 @3xl:grid-cols-2 @3xl:pb-24">
        <div>
          {eyebrow && <p className="mb-3 text-eyebrow text-primary uppercase">{eyebrow}</p>}
          <h2 id={headingId} className="text-balance text-title">
            {title}
          </h2>
          {description && (
            <p className="mt-4 text-pretty text-lead text-muted-foreground">{description}</p>
          )}
          {points.length > 0 && (
            <ul className="mt-6 flex flex-col gap-2">
              {points.map((point) => (
                <li key={point} className="flex gap-2 text-sm">
                  <CheckIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" />
                  {point}
                </li>
              ))}
            </ul>
          )}
          <ChipGroup
            type="single"
            aria-label={pickerLabel}
            value={locale?.code ?? ''}
            onValueChange={(code) => {
              const next = locales.findIndex((l) => l.code === code)
              if (next === -1) return
              setIndex(next)
              setTouring(false)
            }}
            className="mt-8"
          >
            {locales.map((l) => (
              <ChipGroupItem key={l.code} value={l.code} lang={l.code}>
                {l.label}
              </ChipGroupItem>
            ))}
          </ChipGroup>
        </div>

        <div ref={ref} className="relative">
          <div className="relative">
            <DottedMap
              aria-hidden
              markers={
                locale
                  ? [{ lat: locale.lat, lng: locale.lng, color: 'var(--primary)', size: 5 }]
                  : []
              }
              className="text-muted-foreground [mask-image:radial-gradient(ellipse_at_center,black_60%,transparent_95%)]"
            />
            {locale && (
              // Glides from city to city with the language; 84 and 144 match the map's default crop.
              <span
                aria-hidden
                style={{
                  left: `${((locale.lng + 180) / 360) * 100}%`,
                  top: `${((84 - locale.lat) / 144) * 100}%`,
                }}
                className="absolute -translate-x-1/2 -translate-y-[calc(100%+0.75rem)] whitespace-nowrap rounded-full bg-foreground px-2.5 py-1 font-medium text-background text-xs shadow-md transition-[left,top] duration-700 ease-(--easing-emphasized,cubic-bezier(0.16,1,0.3,1)) motion-reduce:transition-none"
              >
                {locale.label} · {locale.currency}
              </span>
            )}
          </div>
          {locale && (
            <div
              lang={locale.code}
              dir={locale.dir ?? 'ltr'}
              className="relative mx-auto -mt-6 w-full max-w-sm rounded-2xl border bg-background/80 p-6 shadow-xl backdrop-blur-md"
            >
              {/* Keyed by language, so each line rises in again. Letter by letter morphs would
                  break Arabic joining and the order of digits, so whole lines it is. */}
              <div
                key={locale.code}
                className="*:animate-in *:fade-in-0 *:slide-in-from-bottom-1 *:fill-mode-both *:duration-500 *:motion-reduce:animate-none"
              >
                <p className="text-muted-foreground text-sm">{locale.greeting}</p>
                <p className="mt-4 font-medium text-sm">{plan}</p>
                <p className="font-semibold text-4xl tabular-nums tracking-tight delay-75">
                  {price}
                </p>
                <p className="mt-2 text-muted-foreground text-sm delay-150">
                  {locale.renews} {renewal}
                </p>
                {/* A picture of the button: the card is a preview, not a control. */}
                <span className="mt-6 flex h-10 w-full items-center justify-center rounded-md bg-primary px-4 font-medium text-primary-foreground text-sm delay-200">
                  {locale.cta}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

export { Global05 }
