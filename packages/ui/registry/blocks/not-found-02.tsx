'use client'

import { ArrowLeftIcon, HouseIcon, SearchIcon } from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { GlitchText } from '@/components/ui/glitch-text'
import { RetroGrid } from '@/components/ui/retro-grid'
import { ScrambleText } from '@/components/ui/scramble-text'
import { cn } from '@/lib/utils'

export interface NotFound02Labels {
  search: string
  searchPlaceholder: string
  submit: string
  back: string
}

export interface NotFound02Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  /** The giant figure. Default `404`. */
  code?: string
  /** The mono line that scrambles in under the figure. */
  status?: string
  title?: React.ReactNode
  description?: React.ReactNode
  /** Where search goes: the query is sent as `q`. `null` hides the search. */
  searchAction?: string | null
  /** Called with the query instead of navigating, for a search in the page. */
  onSearch?: (query: string) => void
  home?: { label: string; href: string } | null
  labels?: Partial<NotFound02Labels>
}

const defaultLabels: NotFound02Labels = {
  search: 'Search the site',
  searchPlaceholder: 'Search the site',
  submit: 'Search',
  back: 'Go back',
}

/**
 * A 404 from an arcade cabinet: a giant figure that glitches every few seconds, a striped
 * sunset and a floor grid rolling towards you, with a search bar and the ways back. The
 * glitch, the scramble and the grid all hold still with reduced motion.
 */
function NotFound02({
  code = '404',
  status = 'ERR_PAGE_NOT_FOUND',
  title = 'You drove off the map',
  description = 'This road does not go anywhere. Search for what you wanted, or turn around.',
  searchAction = '/search',
  onSearch,
  home = { label: 'Home', href: '/' },
  labels: labelsProp,
  className,
  ...props
}: NotFound02Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const id = React.useId()

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    if (!onSearch) return
    e.preventDefault()
    const query = new FormData(e.currentTarget).get('q')
    onSearch(typeof query === 'string' ? query.trim() : '')
  }

  return (
    <section
      data-slot="block-not-found-02"
      aria-labelledby={`${id}-title`}
      className={cn('@container relative isolate w-full overflow-hidden bg-background', className)}
      {...props}
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_70%_55%_at_50%_60%,color-mix(in_oklab,var(--primary)_20%,transparent),transparent)]"
      />
      {/* The sun behind the figure: a gradient disc cut into bands, gone before the text. */}
      <div
        aria-hidden="true"
        className="absolute top-10 left-1/2 -z-10 aspect-square w-[min(70cqi,28rem)] -translate-x-1/2 rounded-full bg-[linear-gradient(to_bottom,color-mix(in_oklab,var(--primary)_55%,transparent),transparent_65%)] [mask-image:repeating-linear-gradient(to_bottom,#000_0_14px,transparent_14px_18px)] opacity-60"
      />
      <RetroGrid
        className="inset-x-0 top-auto bottom-0 -z-10 h-[45%]"
        lineColor="color-mix(in oklab, var(--primary) 50%, transparent)"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 [background:repeating-linear-gradient(to_bottom,color-mix(in_oklab,var(--foreground)_5%,transparent)_0_1px,transparent_1px_4px)]"
      />

      <div className="relative mx-auto flex max-w-3xl flex-col items-center px-6 pt-16 pb-28 text-center @3xl:pt-24 @3xl:pb-40">
        <p
          aria-hidden="true"
          className="font-black font-mono text-[clamp(6rem,34cqi,15rem)] text-foreground leading-[0.85] tracking-tighter [text-shadow:0_0_40px_color-mix(in_oklab,var(--primary)_60%,transparent)]"
        >
          <GlitchText text={code} trigger="idle" />
        </p>
        <p
          aria-hidden="true"
          className="mt-4 font-mono text-primary text-xs uppercase tracking-[0.3em] @md:text-sm"
        >
          <ScrambleText text={status} trigger="mount" delay={300} />
        </p>
        <h1 id={`${id}-title`} className="mt-8 text-balance text-title">
          <span className="sr-only">{code}. </span>
          {title}
        </h1>
        {description && (
          <p className="mt-4 max-w-xl text-pretty text-lead text-muted-foreground">{description}</p>
        )}

        {searchAction !== null && (
          <search className="mt-8 w-full max-w-md">
            <form
              action={searchAction}
              method="get"
              onSubmit={submit}
              className="flex items-center gap-1 rounded-full border bg-background/80 p-1 pl-4 shadow-lg backdrop-blur focus-within:ring-[3px] focus-within:ring-ring/50"
            >
              <SearchIcon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
              <label htmlFor={`${id}-q`} className="sr-only">
                {labels.search}
              </label>
              <input
                id={`${id}-q`}
                name="q"
                type="search"
                placeholder={labels.searchPlaceholder}
                className="h-9 min-w-0 flex-1 bg-transparent px-2 text-sm outline-none placeholder:text-muted-foreground pointer-coarse:h-11"
              />
              <Button type="submit" className="rounded-full">
                {labels.submit}
              </Button>
            </form>
          </search>
        )}

        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Button
            variant="outline"
            className="bg-background/80"
            onClick={() => window.history.back()}
          >
            <ArrowLeftIcon />
            {labels.back}
          </Button>
          {home && (
            <Button asChild variant="ghost">
              <a href={home.href}>
                <HouseIcon />
                {home.label}
              </a>
            </Button>
          )}
        </div>
      </div>
    </section>
  )
}

export { NotFound02 }
