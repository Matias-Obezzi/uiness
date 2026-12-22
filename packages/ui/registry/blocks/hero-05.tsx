'use client'

import { ArrowRightIcon } from 'lucide-react'
import * as React from 'react'
import { Aurora } from '@/components/ui/aurora'
import { AvatarGroup, type AvatarGroupItem } from '@/components/ui/avatar-group'
import { Button } from '@/components/ui/button'
import { GradientText } from '@/components/ui/gradient-text'
import { LiquidGlass } from '@/components/ui/liquid-glass'
import { Pattern } from '@/components/ui/pattern'
import { cn } from '@/lib/utils'

export interface Hero05Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  /** The headline before the highlighted words. */
  title?: React.ReactNode
  /** The words at the end of the headline, with a gradient sweeping through them. */
  highlight?: React.ReactNode
  description?: React.ReactNode
  /** `null` hides a button. */
  primaryAction?: { label: string; href: string } | null
  secondaryAction?: { label: string; href: string } | null
  /** A few faces and a line about who uses it. `null` hides the row. */
  trustedBy?: { label: React.ReactNode; people: AvatarGroupItem[] } | null
  /** A screenshot for the glass window. Without one, a drawn app made of glass panels fills it. */
  image?: { src: string; alt: string } | null
}

const defaultTrustedBy = {
  label: 'Trusted by 12,000+ teams',
  people: [
    { name: 'Ana Ruiz' },
    { name: 'Ben Okafor' },
    { name: 'Chloé Martin' },
    { name: 'Dev Patel' },
    { name: 'Emi Sato' },
  ],
}

const bars = [42, 58, 50, 72, 64, 86, 78, 94]

/** The stand-in for a screenshot: panels a shade more opaque than the glass, so it shows through. */
function GlassMockup() {
  return (
    <div aria-hidden className="flex gap-3 p-3 @xl:p-4">
      <div className="hidden w-32 shrink-0 flex-col gap-2 rounded-lg bg-background/40 p-3 @xl:flex">
        <span className="mb-2 h-3 w-14 rounded bg-foreground/70" />
        {[72, 56, 80, 48].map((w, i) => (
          <span
            key={w}
            className={cn('h-2.5 rounded', i === 0 ? 'bg-primary/70' : 'bg-foreground/15')}
            style={{ width: `${w}%` }}
          />
        ))}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <div className="grid grid-cols-3 gap-3">
          {['$48.2k', '2,931', '1.2%'].map((value) => (
            <div key={value} className="rounded-lg bg-background/40 p-2.5">
              <span className="block h-2 w-10 rounded bg-foreground/20" />
              <span className="mt-1.5 block font-semibold text-sm tabular-nums">{value}</span>
            </div>
          ))}
        </div>
        <div className="flex h-28 items-end gap-1.5 rounded-lg bg-background/40 p-3 @xl:h-36">
          {bars.map((h) => (
            <span
              key={h}
              className="flex-1 rounded-t-sm bg-linear-to-t from-primary/30 to-primary/80"
              style={{ height: `${h}%` }}
            />
          ))}
        </div>
      </div>
    </div>
  )
}

/**
 * A glass hero: a drifting aurora in the theme colors over a fine grid, and in front a frosted
 * product window. The window frosts the grid behind it, so the blur reads as depth: it floats
 * above the page. It leans back in 3D and settles flat as the pointer comes near, with a
 * highlight on the glass that follows the pointer. Under it, a headline whose last words carry
 * a sweeping gradient, the lead, two actions and a row of faces.
 *
 * The headline sits on the page, not on the glass, so it keeps full contrast. With reduced
 * motion the window stays flat and the gradient holds still; when the user asks for less
 * transparency (or more contrast) the glass turns into a solid card.
 */
function Hero05({
  title = 'Your whole stack,',
  highlight = 'crystal clear',
  description = 'Metrics, logs and deploys in one window. See through the noise to what changed, and why.',
  primaryAction = { label: 'Start free', href: '#' },
  secondaryAction = { label: 'Watch the tour', href: '#' },
  trustedBy = defaultTrustedBy,
  image,
  className,
  onPointerMove,
  onPointerLeave,
  ...props
}: Hero05Props) {
  const headingId = React.useId()
  const windowRef = React.useRef<HTMLDivElement>(null)

  // Written straight to CSS variables, so following the pointer never re-renders.
  const move = (e: React.PointerEvent<HTMLElement>) => {
    onPointerMove?.(e)
    const el = windowRef.current
    if (!el || e.pointerType === 'touch') return
    const r = el.getBoundingClientRect()
    // How far the pointer is from the window's edge: 0 on it, 1 at most a window-width away.
    const dx = Math.max(r.left - e.clientX, 0, e.clientX - r.right)
    const dy = Math.max(r.top - e.clientY, 0, e.clientY - r.bottom)
    const away = Math.min(Math.hypot(dx, dy) / Math.max(r.width * 0.6, 1), 1)
    el.style.setProperty('--hero-05-tilt', away.toFixed(3))
    el.style.setProperty('--hero-05-x', `${(((e.clientX - r.left) / r.width) * 100).toFixed(1)}%`)
    el.style.setProperty('--hero-05-y', `${(((e.clientY - r.top) / r.height) * 100).toFixed(1)}%`)
  }
  const leave = (e: React.PointerEvent<HTMLElement>) => {
    onPointerLeave?.(e)
    const el = windowRef.current
    if (!el) return
    for (const name of ['--hero-05-tilt', '--hero-05-x', '--hero-05-y'])
      el.style.removeProperty(name)
  }

  return (
    <section
      data-slot="block-hero-05"
      aria-labelledby={headingId}
      className={cn('@container relative isolate w-full overflow-hidden', className)}
      onPointerMove={move}
      onPointerLeave={leave}
      {...props}
    >
      <Aurora
        colors={['var(--chart-1)', 'var(--chart-2)', 'var(--primary)']}
        blur={90}
        className="-z-10 -inset-x-1/4 top-1/3 -bottom-1/4"
      />
      <Pattern variant="grid" size={32} fadeAt="50% 70%" className="-z-10 text-foreground/10" />
      <div className="mx-auto flex max-w-6xl flex-col items-center px-6 pt-16 pb-20 text-center @3xl:pt-24 @3xl:pb-28">
        <h1
          id={headingId}
          className="max-w-4xl text-balance text-title @2xl:text-display @4xl:text-[clamp(3rem,6cqi,4.5rem)]"
        >
          {title}{' '}
          {highlight && (
            <GradientText colors={['var(--foreground)', 'var(--primary)']} speed={0.6}>
              {highlight}
            </GradientText>
          )}
        </h1>
        {description && (
          <p className="mt-5 max-w-2xl text-pretty text-lead text-muted-foreground">
            {description}
          </p>
        )}
        {(primaryAction || secondaryAction) && (
          <div className="mt-8 flex w-full flex-col items-stretch gap-3 @md:w-auto @md:flex-row">
            {primaryAction && (
              <Button asChild size="lg">
                <a href={primaryAction.href}>
                  {primaryAction.label}
                  <ArrowRightIcon />
                </a>
              </Button>
            )}
            {secondaryAction && (
              <Button asChild size="lg" variant="outline" className="bg-background/60">
                <a href={secondaryAction.href}>{secondaryAction.label}</a>
              </Button>
            )}
          </div>
        )}
        {trustedBy && trustedBy.people.length > 0 && (
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <AvatarGroup items={trustedBy.people} max={5} />
            <p className="text-muted-foreground text-sm">{trustedBy.label}</p>
          </div>
        )}

        <div className="mt-14 w-full max-w-4xl [perspective:1400px] @3xl:mt-20">
          <LiquidGlass
            ref={windowRef}
            blur={16}
            refraction={0}
            data-slot="hero-05-window"
            className={cn(
              'origin-bottom rounded-2xl text-left will-change-transform',
              // Leans back while the pointer is far, flat once it is on the glass.
              '[transform:rotateX(calc(var(--hero-05-tilt,1)*18deg))_scale(calc(1-var(--hero-05-tilt,1)*0.04))]',
              'transition-transform duration-700 ease-(--easing-emphasized,cubic-bezier(0.2,0,0,1)) motion-reduce:transform-none motion-reduce:transition-none',
            )}
          >
            <div className="flex items-center gap-1.5 border-white/15 border-b px-4 py-3">
              <span className="size-2.5 rounded-full bg-foreground/25" />
              <span className="size-2.5 rounded-full bg-foreground/25" />
              <span className="size-2.5 rounded-full bg-foreground/25" />
              <span className="ml-3 h-5 flex-1 rounded-md bg-background/40 @md:max-w-56" />
            </div>
            {image ? (
              <div className="p-3 @xl:p-4">
                <img src={image.src} alt={image.alt} className="block h-auto w-full rounded-lg" />
              </div>
            ) : (
              <GlassMockup />
            )}
            {/* Light caught on the glass where the pointer is; gone on a solid card. */}
            <span
              aria-hidden
              className="pointer-events-none absolute inset-0 rounded-[inherit] contrast-more:hidden [@media(prefers-reduced-transparency:reduce)]:hidden"
              style={{
                background:
                  'radial-gradient(circle at var(--hero-05-x, 20%) var(--hero-05-y, 0%), rgb(255 255 255 / 0.28), transparent 45%)',
              }}
            />
          </LiquidGlass>
        </div>
      </div>
    </section>
  )
}

export { Hero05 }
