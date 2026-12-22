'use client'

import { ArrowUpRightIcon, CheckIcon, CopyIcon } from 'lucide-react'
import * as React from 'react'
import { DottedMap } from '@/components/ui/dotted-map'
import { copyToClipboard } from '@/hooks/use-copy-to-clipboard'
import { cn } from '@/lib/utils'

export interface ContactPlace {
  city: string
  /** One line, like a street and a postcode. */
  address: string
  lat: number
  lng: number
}

export interface ContactLink {
  label: string
  href: string
}

export interface Contact05Labels {
  /** The hint under the address. */
  copy: string
  /** Takes the place of the address for a moment after a copy. */
  copied: string
  failed: string
  /** The link that opens the mail app instead. */
  compose: string
  places: string
  /** Names the map. */
  map: string
}

export interface Contact05Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  /** The heading, set small above the address. */
  title?: React.ReactNode
  /** The address shown big. A click copies it. */
  email?: string
  /** A sentence under the address. `null` hides it. */
  description?: React.ReactNode | null
  /** Pins on the map and the list beside it. An empty list hides both. */
  places?: ContactPlace[]
  /** Links at the bottom, like social profiles. An empty list hides them. */
  links?: ContactLink[]
  labels?: Partial<Contact05Labels>
}

const defaultPlaces: ContactPlace[] = [
  { city: 'Buenos Aires', address: 'Honduras 5550, C1414', lat: -34.6, lng: -58.4 },
  { city: 'Barcelona', address: 'Carrer de Pujades 77, 08005', lat: 41.4, lng: 2.2 },
  { city: 'Singapore', address: '71 Robinson Rd, 068895', lat: 1.3, lng: 103.8 },
]

const defaultLinks: ContactLink[] = [
  { label: 'LinkedIn', href: '#' },
  { label: 'GitHub', href: '#' },
  { label: 'Dribbble', href: '#' },
  { label: 'Instagram', href: '#' },
]

const defaultLabels: Contact05Labels = {
  copy: 'Click to copy',
  copied: 'Copied to clipboard',
  failed: 'Copy failed. Select it instead.',
  compose: 'Open in your mail app',
  places: 'Studios',
  map: 'Map of our studios',
}

// The map's own default crop, so the pins land where its dots are.
const CROP: [number, number] = [-60, 84]

/**
 * A quiet, editorial contact section: the email address set huge, which copies itself on a
 * click and rolls over to say so, then a dotted world map with a pin per studio that lights
 * up as you point at its city in the list. For portfolios and small studios.
 */
function Contact05({
  title = 'Have a project in mind?',
  email = 'hello@northwind.studio',
  description = 'We take on a few projects each quarter. Tell us what you are making and when you need it.',
  places = defaultPlaces,
  links = defaultLinks,
  labels: labelsProp,
  className,
  ...props
}: Contact05Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const headingId = React.useId()
  const hintId = React.useId()
  const [copy, setCopy] = React.useState<'idle' | 'copied' | 'failed'>('idle')
  const [active, setActive] = React.useState<string | null>(null)
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined)

  React.useEffect(() => () => clearTimeout(timer.current), [])

  const onCopy = async () => {
    try {
      await copyToClipboard(email)
      setCopy('copied')
    } catch {
      setCopy('failed')
    }
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setCopy('idle'), 2200)
  }

  const [user, domain] = email.split('@')

  return (
    <section
      data-slot="block-contact-05"
      aria-labelledby={headingId}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto max-w-6xl px-6 py-16 @3xl:py-28">
        <h2 id={headingId} className="text-balance text-lead text-muted-foreground">
          {title}
        </h2>
        <button
          type="button"
          data-state={copy}
          onClick={onCopy}
          aria-describedby={hintId}
          className="group/email relative mt-4 block max-w-full rounded-lg text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          {/* Two lines in one cell: the address rolls up and the confirmation in from below. */}
          <span className="grid overflow-hidden *:col-start-1 *:row-start-1">
            <span
              className={cn(
                'block break-words pb-[0.08em] font-semibold text-[clamp(2.25rem,7.5cqi,7rem)] leading-[0.95] tracking-tighter transition-[translate,opacity] duration-(--duration-slow,300ms) ease-(--easing-emphasized,ease-out) motion-reduce:transition-none',
                copy !== 'idle' && '-translate-y-full opacity-0',
              )}
            >
              <span className="bg-[linear-gradient(currentColor,currentColor)] bg-[length:0%_0.06em] bg-left-bottom bg-no-repeat transition-[background-size] duration-(--duration-slow,300ms) ease-(--easing-emphasized,ease-out) group-hover/email:bg-[length:100%_0.06em] group-focus-visible/email:bg-[length:100%_0.06em] motion-reduce:transition-none">
                {user}
                <span className="text-muted-foreground">@</span>
                {/* Lets a long address wrap after the @ rather than mid-word. */}
                <wbr />
                {domain}
              </span>
            </span>
            <span
              aria-hidden
              className={cn(
                'flex items-center gap-[0.25em] self-center font-semibold text-[clamp(1.75rem,6cqi,5.5rem)] leading-none tracking-tighter transition-[translate,opacity] duration-(--duration-slow,300ms) ease-(--easing-emphasized,ease-out) motion-reduce:transition-none',
                copy === 'idle' && 'translate-y-full opacity-0',
                copy === 'failed' && 'text-destructive',
              )}
            >
              {copy === 'failed' ? (
                labels.failed
              ) : (
                <>
                  <CheckIcon className="size-[0.8em] shrink-0" />
                  {labels.copied}
                </>
              )}
            </span>
          </span>
        </button>
        <p role="status" className="sr-only">
          {copy === 'copied' ? labels.copied : copy === 'failed' ? labels.failed : ''}
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-muted-foreground text-sm">
          <span id={hintId} className="inline-flex items-center gap-1.5">
            <CopyIcon aria-hidden className="size-3.5" />
            {labels.copy}
          </span>
          <a
            href={`mailto:${email}`}
            className="relative inline-flex items-center gap-1 rounded-sm font-medium text-foreground underline-offset-4 outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50 pointer-coarse:before:absolute pointer-coarse:before:inset-x-0 pointer-coarse:before:inset-y-[min(0px,calc((100%_-_44px)/2))]"
          >
            {labels.compose}
            <ArrowUpRightIcon aria-hidden className="size-3.5" />
          </a>
        </div>
        {description != null && (
          <p className="mt-8 max-w-xl text-pretty text-lead text-muted-foreground">{description}</p>
        )}

        {places.length > 0 && (
          <div className="mt-16 grid gap-10 border-t pt-10 @3xl:mt-24 @3xl:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] @3xl:items-center">
            <div>
              <h3
                id={`${headingId}-places`}
                className="text-eyebrow text-muted-foreground uppercase"
              >
                {labels.places}
              </h3>
              <ul aria-labelledby={`${headingId}-places`} className="mt-4 grid gap-1">
                {places.map((p) => (
                  // The pins only echo this list, so pointing is enough and the list stays plain text.
                  <li
                    key={p.city}
                    data-active={active === p.city || undefined}
                    onPointerEnter={() => setActive(p.city)}
                    onPointerLeave={() => setActive(null)}
                    className="-mx-3 rounded-xl px-3 py-2.5 transition-colors data-active:bg-muted"
                  >
                    <p className="font-medium">{p.city}</p>
                    <p className="text-muted-foreground text-sm">{p.address}</p>
                  </li>
                ))}
              </ul>
            </div>
            <div className="relative text-muted-foreground/50">
              <DottedMap step={2.5} crop={CROP} aria-label={labels.map} />
              {places.map((p) => {
                const on = active === p.city
                return (
                  <span
                    key={p.city}
                    aria-hidden
                    data-active={on || undefined}
                    className="group/pin absolute -translate-x-1/2 -translate-y-1/2"
                    style={{
                      left: `${((p.lng + 180) / 360) * 100}%`,
                      top: `${((CROP[1] - p.lat) / (CROP[1] - CROP[0])) * 100}%`,
                    }}
                  >
                    <span className="absolute inset-0 m-auto size-6 animate-ping rounded-full bg-primary/30 opacity-0 group-data-active/pin:opacity-100 motion-reduce:hidden" />
                    <span className="relative block size-2.5 rounded-full bg-primary ring-4 ring-background transition-transform duration-(--duration-normal,200ms) group-data-active/pin:scale-150 motion-reduce:transition-none" />
                    <span className="absolute bottom-full left-1/2 mb-2 -translate-x-1/2 translate-y-1 whitespace-nowrap rounded-md bg-foreground px-2 py-1 font-medium text-background text-xs opacity-0 shadow-sm transition-[opacity,translate] duration-(--duration-normal,200ms) group-data-active/pin:translate-y-0 group-data-active/pin:opacity-100 motion-reduce:transition-none">
                      {p.city}
                    </span>
                  </span>
                )
              })}
            </div>
          </div>
        )}

        {links.length > 0 && (
          <ul className="mt-16 flex flex-wrap gap-x-8 gap-y-3 border-t pt-8">
            {links.map((l) => (
              <li key={l.label}>
                <a
                  href={l.href}
                  className="group/link relative inline-flex items-center gap-1 rounded-sm font-medium outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 pointer-coarse:before:absolute pointer-coarse:before:inset-x-0 pointer-coarse:before:inset-y-[min(0px,calc((100%_-_44px)/2))]"
                >
                  {l.label}
                  <ArrowUpRightIcon
                    aria-hidden
                    className="size-4 text-muted-foreground transition-transform duration-(--duration-fast,150ms) group-hover/link:-translate-y-0.5 group-hover/link:translate-x-0.5 motion-reduce:transition-none"
                  />
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}

export { Contact05 }
