'use client'

import { ChevronRightIcon, XIcon } from 'lucide-react'
import { ToggleGroup as ToggleGroupPrimitive } from 'radix-ui'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { ChipGroup, ChipGroupItem } from '@/components/ui/chip-group'
import { NativeSelect } from '@/components/ui/native-select'
import { Odometer } from '@/components/ui/odometer'
import { ScrollFade } from '@/components/ui/scroll-fade'
import { cn } from '@/lib/utils'

export interface CategoryHeaderState {
  /** The picked subcategory id, `''` for all of them. */
  category: string
  /** The filter ids that are on. */
  filters: string[]
  sort: string
}

export interface PageHeader05Labels {
  breadcrumb: string
  categories: string
  all: string
  filters: string
  clear: string
  sort: string
  /** `{count}` is replaced. Used when the count is one, by the locale's plural rules. */
  result: string
  /** `{count}` is replaced. */
  results: string
}

export interface PageHeader05Props
  extends Omit<
    React.ComponentProps<'section'>,
    'title' | 'children' | 'onChange' | 'defaultValue'
  > {
  breadcrumbs?: { label: string; href: string }[]
  title?: string
  description?: React.ReactNode | null
  /** The picture behind the title. `null` leaves a plain panel. */
  banner?: { src: string; alt: string } | null
  /** Subcategories as round pictures in a row that scrolls sideways. All comes first. */
  categories?: { id: string; label: string; image?: string }[]
  filters?: { id: string; label: string }[]
  sorts?: { value: string; label: string }[]
  /** How many products match. Rolls when it changes. Default the preview's own count. */
  count?: number
  defaultValue?: Partial<CategoryHeaderState>
  onChange?: (state: CategoryHeaderState) => void
  locale?: string
  labels?: Partial<PageHeader05Labels>
  /** The products. A function gets the picked subcategory, filters and sort. */
  children?: React.ReactNode | ((state: CategoryHeaderState) => React.ReactNode)
}

const defaultLabels: PageHeader05Labels = {
  breadcrumb: 'Breadcrumb',
  categories: 'Subcategories',
  all: 'All',
  filters: 'Filters',
  clear: 'Clear all',
  sort: 'Sort by',
  result: '{count} product',
  results: '{count} products',
}

const defaultCategories = [
  { id: 'packs', label: 'Packs', image: '/img/gallery-2.png' },
  { id: 'tents', label: 'Tents', image: '/img/gallery-3.png' },
  { id: 'footwear', label: 'Footwear', image: '/img/gallery-4.png' },
  { id: 'jackets', label: 'Jackets', image: '/img/gallery-5.png' },
  { id: 'cooking', label: 'Cooking', image: '/img/gallery-6.png' },
  { id: 'lights', label: 'Lights', image: '/img/gallery-1.png' },
]

const defaultFilters = [
  { id: 'stock', label: 'In stock' },
  { id: 'sale', label: 'On sale' },
  { id: 'new', label: 'New' },
  { id: 'light', label: 'Under 1 kg' },
]

const defaultSorts = [
  { value: 'featured', label: 'Featured' },
  { value: 'price-asc', label: 'Price, low to high' },
  { value: 'price-desc', label: 'Price, high to low' },
]

const coarse =
  'pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))]'

/**
 * A shop category header: a banner with the title and a live product count, a row of round
 * subcategory pictures that scrolls sideways with faded edges, filter chips, a Clear all that
 * shows once something is picked, and a sort. Every change re-counts the products, and the
 * number rolls to the new total.
 */
function PageHeader05({
  breadcrumbs = [
    { label: 'Home', href: '#' },
    { label: 'Shop', href: '#' },
  ],
  title = 'Trail and camp',
  description = 'Light gear for long days out. Tested on ridges, rated by the people who carry it.',
  banner = { src: '/img/gallery-1.png', alt: 'Dark hills under an orange evening sky' },
  categories = defaultCategories,
  filters = defaultFilters,
  sorts = defaultSorts,
  count,
  defaultValue,
  onChange,
  locale,
  labels: labelsProp,
  children,
  className,
  ...props
}: PageHeader05Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const headingId = React.useId()
  const sortId = React.useId()
  const [state, setState] = React.useState<CategoryHeaderState>({
    category: '',
    filters: [],
    sort: sorts[0]?.value ?? '',
    ...defaultValue,
  })
  const update = (patch: Partial<CategoryHeaderState>) => {
    const next = { ...state, ...patch }
    setState(next)
    onChange?.(next)
  }
  const demo = children === undefined ? demoResults(state) : null
  const total = count ?? demo?.length
  const picked = state.category !== '' || state.filters.length > 0
  const one = new Intl.PluralRules(locale).select(total ?? 0) === 'one'
  const [before = '', after = ''] = (one ? labels.result : labels.results).split('{count}')

  const body =
    typeof children === 'function' ? (
      children(state)
    ) : demo ? (
      <DemoProducts products={demo} />
    ) : (
      children
    )

  return (
    <section
      data-slot="block-page-header-05"
      aria-labelledby={headingId}
      className={cn('@container w-full', className)}
      {...props}
    >
      <header className="mx-auto max-w-6xl px-4 pt-4 @3xl:px-6 @3xl:pt-6">
        <div className="relative isolate overflow-hidden rounded-2xl bg-muted">
          {banner && (
            <>
              <img
                src={banner.src}
                alt={banner.alt}
                className="absolute inset-0 -z-10 size-full object-cover"
              />
              <div
                aria-hidden
                className="absolute inset-0 -z-10 bg-linear-to-t from-black/80 via-black/50 to-black/10 @3xl:bg-linear-to-r"
              />
            </>
          )}
          <div
            className={cn(
              'flex min-h-56 max-w-xl flex-col justify-end gap-2 p-6 @3xl:min-h-72 @3xl:p-10',
              banner && 'text-white',
            )}
          >
            {breadcrumbs.length > 0 && (
              <nav aria-label={labels.breadcrumb}>
                <ol className="flex flex-wrap items-center gap-1 text-sm opacity-80">
                  {breadcrumbs.map((crumb) => (
                    <li key={crumb.label} className="flex items-center gap-1">
                      <a
                        href={crumb.href}
                        className={cn(
                          'relative rounded-sm underline-offset-4 outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50',
                          coarse,
                        )}
                      >
                        {crumb.label}
                      </a>
                      <ChevronRightIcon aria-hidden className="size-3.5 opacity-70" />
                    </li>
                  ))}
                </ol>
              </nav>
            )}
            <h1 id={headingId} className="text-display">
              {title}
            </h1>
            {description != null && (
              <p className="text-pretty opacity-90 @3xl:text-lg">{description}</p>
            )}
            {total !== undefined && (
              <p className="mt-1 font-medium text-sm tabular-nums" aria-live="polite">
                {before}
                <Odometer value={total} locale={locale} duration={500} />
                {after}
              </p>
            )}
          </div>
        </div>

        {categories.length > 0 && (
          <ScrollFade asChild orientation="horizontal" hideScrollbar size={48}>
            <ToggleGroupPrimitive.Root
              type="single"
              value={state.category || 'all'}
              onValueChange={(next) => update({ category: next === 'all' || !next ? '' : next })}
              aria-label={labels.categories}
              className="mt-4 flex gap-1 py-1"
            >
              {[{ id: 'all', label: labels.all, image: undefined }, ...categories].map((item) => (
                <ToggleGroupPrimitive.Item
                  key={item.id}
                  value={item.id}
                  data-slot="page-header-category"
                  className="group/cat flex w-20 shrink-0 flex-col items-center gap-1.5 rounded-xl p-1.5 text-muted-foreground text-xs outline-none transition-colors hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 data-[state=on]:font-medium data-[state=on]:text-foreground"
                >
                  <span className="relative flex size-14 items-center justify-center overflow-hidden rounded-full bg-muted ring-2 ring-transparent ring-offset-2 ring-offset-background transition-[box-shadow] duration-(--duration-normal,200ms) group-data-[state=on]/cat:ring-primary motion-reduce:transition-none">
                    {item.image ? (
                      <img
                        src={item.image}
                        alt=""
                        className="size-full object-cover transition-transform duration-(--duration-slow,300ms) group-hover/cat:scale-110 motion-reduce:transition-none"
                      />
                    ) : (
                      <span aria-hidden className="grid grid-cols-2 gap-0.5">
                        {Array.from({ length: 4 }, (_, i) => (
                          <span
                            // biome-ignore lint/suspicious/noArrayIndexKey: four identical dots
                            key={i}
                            className="size-2 rounded-xs bg-foreground/60"
                          />
                        ))}
                      </span>
                    )}
                  </span>
                  <span className="max-w-full truncate">{item.label}</span>
                </ToggleGroupPrimitive.Item>
              ))}
            </ToggleGroupPrimitive.Root>
          </ScrollFade>
        )}

        <div className="mt-3 flex flex-col gap-3 border-b pb-4 @2xl:flex-row @2xl:items-center">
          {filters.length > 0 && (
            <ChipGroup
              type="multiple"
              value={state.filters}
              onValueChange={(next) => update({ filters: next })}
              aria-label={labels.filters}
              className="min-w-0"
            >
              {filters.map((filter) => (
                <ChipGroupItem key={filter.id} value={filter.id}>
                  {filter.label}
                </ChipGroupItem>
              ))}
            </ChipGroup>
          )}
          {picked && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => update({ category: '', filters: [] })}
              className="self-start text-muted-foreground @2xl:self-auto"
            >
              <XIcon aria-hidden />
              {labels.clear}
            </Button>
          )}
          {sorts.length > 0 && (
            <div className="flex shrink-0 items-center gap-2 text-muted-foreground text-sm @2xl:ml-auto">
              <label htmlFor={sortId}>{labels.sort}</label>
              <NativeSelect
                id={sortId}
                size="sm"
                value={state.sort}
                onChange={(event) => update({ sort: event.target.value })}
              >
                {sorts.map((sort) => (
                  <option key={sort.value} value={sort.value}>
                    {sort.label}
                  </option>
                ))}
              </NativeSelect>
            </div>
          )}
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-4 py-6 @3xl:px-6">{body}</div>
    </section>
  )
}

interface DemoProduct {
  id: number
  name: string
  category: string
  price: number
  tags: string[]
  image: string
}

const demoProducts: DemoProduct[] = [
  ['Ridge 30 pack', 'packs', 129, ['stock', 'light']],
  ['Summit 45 pack', 'packs', 189, ['stock', 'new']],
  ['Hollow two-person tent', 'tents', 349, ['sale']],
  ['Bivy one-person tent', 'tents', 239, ['stock', 'light', 'new']],
  ['Scree trail runner', 'footwear', 139, ['stock', 'sale']],
  ['Tarn hiking boot', 'footwear', 199, []],
  ['Gale shell jacket', 'jackets', 229, ['stock', 'light']],
  ['Ember down jacket', 'jackets', 279, ['sale', 'light']],
  ['Pocket stove', 'cooking', 59, ['stock', 'light']],
  ['Titanium pot set', 'cooking', 79, ['new', 'light']],
  ['Beam headlamp', 'lights', 45, ['stock', 'sale', 'light']],
  ['Lantern 300', 'lights', 69, ['stock']],
].map(([name, category, price, tags], i) => ({
  id: i,
  name: name as string,
  category: category as string,
  price: price as number,
  tags: tags as string[],
  image: `/img/gallery-${(i % 6) + 1}.png`,
}))

function demoResults({ category, filters, sort }: CategoryHeaderState) {
  const list = demoProducts.filter(
    (p) => (!category || p.category === category) && filters.every((f) => p.tags.includes(f)),
  )
  if (sort === 'price-asc') list.sort((a, b) => a.price - b.price)
  if (sort === 'price-desc') list.sort((a, b) => b.price - a.price)
  return list
}

/** The preview's products, so picking a filter visibly changes the grid and the count. */
function DemoProducts({ products }: { products: DemoProduct[] }) {
  if (products.length === 0) {
    return (
      <p className="py-12 text-center text-muted-foreground text-sm">
        Nothing matches. Try fewer filters.
      </p>
    )
  }
  return (
    <ul className="grid grid-cols-2 gap-4 @2xl:grid-cols-3 @4xl:grid-cols-4">
      {products.map((p) => (
        <li key={p.id} className="flex flex-col gap-2">
          <img
            src={p.image}
            alt=""
            className="aspect-square w-full rounded-xl bg-muted object-cover"
          />
          <span className="font-medium text-sm">{p.name}</span>
          <span className="flex items-center gap-2 text-muted-foreground text-sm">
            ${p.price}
            {p.tags.includes('sale') && (
              <span className="rounded-full bg-destructive/10 px-1.5 py-px font-medium text-destructive text-xs">
                Sale
              </span>
            )}
          </span>
        </li>
      ))}
    </ul>
  )
}

export { PageHeader05 }
