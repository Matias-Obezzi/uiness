'use client'

import { LayoutGridIcon, ListIcon, SlidersHorizontalIcon, StarIcon, XIcon } from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { ChipGroup, ChipGroupItem } from '@/components/ui/chip-group'
import { EmptyState } from '@/components/ui/empty-state'
import { HistogramSlider } from '@/components/ui/histogram-slider'
import { NativeSelect } from '@/components/ui/native-select'
import { SearchField } from '@/components/ui/search-field'
import { SegmentedControl, SegmentedControlItem } from '@/components/ui/segmented-control'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

export interface SearchProduct {
  id: string
  name: string
  brand: string
  category: string
  price: number
  /** Out of 5. */
  rating: number
  image?: string
  href?: string
}

export type SearchSort = 'relevance' | 'price-asc' | 'price-desc' | 'rating'

export interface Search02Labels {
  placeholder: string
  filters: string
  category: string
  brand: string
  price: string
  rating: string
  /** A rating chip, like "4★ & up". */
  ratingAtLeast: (stars: number) => string
  results: (count: number) => string
  sort: string
  sorts: Record<SearchSort, string>
  view: string
  grid: string
  list: string
  remove: (filter: string) => string
  clearAll: string
  loading: string
  emptyTitle: string
  emptyDescription: string
  /** A way out of no results: drop one filter and see how many come back. */
  relax: (filter: string, count: number) => string
}

export interface Search02Props extends React.ComponentProps<'section'> {
  products?: SearchProduct[]
  defaultQuery?: string
  /** How long the skeletons show after each change, standing in for a fetch. 0 turns them off. */
  delay?: number
  /** The ISO code prices are in. Default USD. */
  currency?: string
  labels?: Partial<Search02Labels>
}

const defaultLabels: Search02Labels = {
  placeholder: 'Search products…',
  filters: 'Filters',
  category: 'Category',
  brand: 'Brand',
  price: 'Price',
  rating: 'Rating',
  ratingAtLeast: (stars) => `${stars}★ & up`,
  results: (count) => `${count} ${count === 1 ? 'result' : 'results'}`,
  sort: 'Sort by',
  sorts: {
    relevance: 'Relevance',
    'price-asc': 'Price: low to high',
    'price-desc': 'Price: high to low',
    rating: 'Top rated',
  },
  view: 'View',
  grid: 'Grid',
  list: 'List',
  remove: (filter) => `Remove ${filter}`,
  clearAll: 'Clear all',
  loading: 'Loading results',
  emptyTitle: 'No products match',
  emptyDescription: 'Loosen a filter to see more.',
  relax: (filter, count) => `Without ${filter} (${count})`,
}

const img = (n: number) => `/img/gallery-${(n % 5) + 1}.png`
const defaultProducts: SearchProduct[] = [
  ['Aero Runner', 'Stride', 'Shoes', 129, 4.6],
  ['Trail Pro GTX', 'Summit', 'Shoes', 179, 4.8],
  ['Daily Trainer', 'Stride', 'Shoes', 99, 4.1],
  ['Court Classic', 'Volt', 'Shoes', 85, 3.9],
  ['Storm Shell', 'Summit', 'Jackets', 249, 4.7],
  ['Light Puffer', 'Northline', 'Jackets', 189, 4.4],
  ['Wind Breaker', 'Volt', 'Jackets', 79, 3.6],
  ['Fleece Half Zip', 'Northline', 'Jackets', 69, 4.2],
  ['Day Pack 20L', 'Summit', 'Bags', 89, 4.5],
  ['Commuter Tote', 'Northline', 'Bags', 59, 4.0],
  ['Hydration Vest', 'Stride', 'Bags', 119, 4.6],
  ['Duffel 40L', 'Volt', 'Bags', 99, 3.8],
  ['Merino Tee', 'Northline', 'Tops', 55, 4.7],
  ['Tech Tank', 'Stride', 'Tops', 35, 4.0],
  ['Long Sleeve Base', 'Summit', 'Tops', 65, 4.3],
  ['Logo Hoodie', 'Volt', 'Tops', 75, 3.5],
].map(([name, brand, category, price, rating], i) => ({
  id: String(i),
  name: name as string,
  brand: brand as string,
  category: category as string,
  price: price as number,
  rating: rating as number,
  image: img(i),
}))

type Facets = {
  query: string
  categories: string[]
  brands: string[]
  price: [number, number]
  rating: string
}
type FacetKey = 'query' | 'categories' | 'brands' | 'price' | 'rating'

/** Whether a product passes every facet but `skip`, so a facet's counts ignore its own picks. */
function passes(p: SearchProduct, f: Facets, skip?: FacetKey) {
  const q = f.query.trim().toLowerCase()
  return (
    (skip === 'query' || !q || `${p.name} ${p.brand} ${p.category}`.toLowerCase().includes(q)) &&
    (skip === 'categories' || f.categories.length === 0 || f.categories.includes(p.category)) &&
    (skip === 'brands' || f.brands.length === 0 || f.brands.includes(p.brand)) &&
    (skip === 'price' || (p.price >= f.price[0] && p.price <= f.price[1])) &&
    (skip === 'rating' || !f.rating || p.rating >= Number(f.rating))
  )
}

const unique = (values: string[]) => [...new Set(values)].sort()

/**
 * A faceted product search: filters with counts that follow the other filters, a price
 * histogram, removable filter chips, sort, a grid or list view, skeletons while results load,
 * and a no-results state that offers the filters worth dropping.
 */
function Search02({
  products = defaultProducts,
  defaultQuery = '',
  delay = 400,
  currency = 'USD',
  labels: labelsProp,
  className,
  ...props
}: Search02Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const id = React.useId()
  const money = React.useMemo(
    () => ({ style: 'currency', currency, maximumFractionDigits: 0 }) as const,
    [currency],
  )
  const formatPrice = new Intl.NumberFormat(undefined, money).format
  const prices = products.map((p) => p.price)
  const lo = Math.floor(Math.min(...prices, 0))
  const hi = Math.ceil(Math.max(...prices, 0))
  const [facets, setFacets] = React.useState<Facets>({
    query: defaultQuery,
    categories: [],
    brands: [],
    price: [lo, hi],
    rating: '',
  })
  const [sort, setSort] = React.useState<SearchSort>('relevance')
  const [view, setView] = React.useState('grid')
  const [showFilters, setShowFilters] = React.useState(false)
  const [loading, setLoading] = React.useState(false)
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined)
  React.useEffect(() => () => clearTimeout(timer.current), [])

  const update = (next: Partial<Facets>) => {
    setFacets((f) => ({ ...f, ...next }))
    if (!delay) return
    setLoading(true)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setLoading(false), delay)
  }

  const results = products
    .filter((p) => passes(p, facets))
    .sort((a, b) =>
      sort === 'price-asc'
        ? a.price - b.price
        : sort === 'price-desc'
          ? b.price - a.price
          : sort === 'rating'
            ? b.rating - a.rating
            : 0,
    )

  const count = (key: 'categories' | 'brands', value: string) =>
    products.filter(
      (p) => passes(p, facets, key) && (key === 'categories' ? p.category : p.brand) === value,
    ).length

  const toggle = (key: 'categories' | 'brands', value: string, on: boolean) =>
    update({ [key]: on ? [...facets[key], value] : facets[key].filter((v) => v !== value) })

  // Every filter in force, with how to undo it and how many products come back without it.
  const active: { key: string; label: string; clear: Partial<Facets>; without: number }[] = [
    ...facets.categories.map((c) => ({
      key: `c-${c}`,
      label: c,
      clear: { categories: facets.categories.filter((v) => v !== c) },
    })),
    ...facets.brands.map((b) => ({
      key: `b-${b}`,
      label: b,
      clear: { brands: facets.brands.filter((v) => v !== b) },
    })),
    ...(facets.price[0] > lo || facets.price[1] < hi
      ? [
          {
            key: 'price',
            label: `${formatPrice(facets.price[0])}–${formatPrice(facets.price[1])}`,
            clear: { price: [lo, hi] as [number, number] },
          },
        ]
      : []),
    ...(facets.rating
      ? [
          {
            key: 'rating',
            label: labels.ratingAtLeast(Number(facets.rating)),
            clear: { rating: '' },
          },
        ]
      : []),
    ...(facets.query.trim()
      ? [{ key: 'query', label: `“${facets.query.trim()}”`, clear: { query: '' } }]
      : []),
  ].map((a) => ({
    ...a,
    without: products.filter((p) => passes(p, { ...facets, ...a.clear })).length,
  }))
  const clearAll = () =>
    update({ query: '', categories: [], brands: [], price: [lo, hi], rating: '' })

  const group = (key: 'categories' | 'brands', title: string, values: string[]) => (
    <fieldset className="border-t pt-4">
      <legend className="float-left mb-2 font-medium text-sm">{title}</legend>
      <ul className="clear-left flex flex-col gap-1">
        {values.map((value, i) => {
          const n = count(key, value)
          const checked = facets[key].includes(value)
          return (
            <li key={value}>
              <label
                htmlFor={`${id}-${key}-${i}`}
                className={cn(
                  'flex cursor-pointer items-center gap-2.5 rounded-md py-1 text-sm',
                  n === 0 && !checked && 'text-muted-foreground',
                )}
              >
                <Checkbox
                  id={`${id}-${key}-${i}`}
                  checked={checked}
                  disabled={n === 0 && !checked}
                  onCheckedChange={(on) => toggle(key, value, on === true)}
                />
                <span className="flex-1">{value}</span>
                <span className="text-muted-foreground text-xs tabular-nums">{n}</span>
              </label>
            </li>
          )
        })}
      </ul>
    </fieldset>
  )

  return (
    <section
      data-slot="block-search-02"
      aria-labelledby={`${id}-count`}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto max-w-6xl px-6 py-10">
        <div className="flex flex-wrap items-center gap-3">
          {/* biome-ignore lint/a11y/useSemanticElements: a search landmark around the field */}
          <div role="search" className="min-w-0 flex-1 basis-64">
            <SearchField
              value={facets.query}
              onValueChange={(query) => update({ query })}
              placeholder={labels.placeholder}
              aria-label={labels.placeholder}
            />
          </div>
          <Button
            variant="outline"
            aria-expanded={showFilters}
            aria-controls={`${id}-filters`}
            onClick={() => setShowFilters((s) => !s)}
            className="@3xl:hidden"
          >
            <SlidersHorizontalIcon />
            {labels.filters}
          </Button>
        </div>

        <div className="mt-6 grid gap-8 @3xl:grid-cols-[15rem_1fr]">
          <aside
            id={`${id}-filters`}
            aria-label={labels.filters}
            className={cn('flex flex-col gap-4', !showFilters && 'hidden @3xl:flex')}
          >
            {group('categories', labels.category, unique(products.map((p) => p.category)))}
            {group('brands', labels.brand, unique(products.map((p) => p.brand)))}
            <div className="border-t pt-4">
              <p className="mb-2 font-medium text-sm" id={`${id}-price`}>
                {labels.price}
              </p>
              <HistogramSlider
                aria-labelledby={`${id}-price`}
                data={products.filter((p) => passes(p, facets, 'price')).map((p) => p.price)}
                min={lo}
                max={hi}
                bins={16}
                value={facets.price}
                onValueChange={(price) => update({ price })}
                formatOptions={money}
              />
            </div>
            <div className="border-t pt-4">
              <p className="mb-2 font-medium text-sm" id={`${id}-rating`}>
                {labels.rating}
              </p>
              <ChipGroup
                type="single"
                size="sm"
                aria-labelledby={`${id}-rating`}
                value={facets.rating}
                onValueChange={(rating) => update({ rating })}
              >
                {[4, 3].map((stars) => (
                  <ChipGroupItem key={stars} value={String(stars)}>
                    {labels.ratingAtLeast(stars)}
                  </ChipGroupItem>
                ))}
              </ChipGroup>
            </div>
          </aside>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 id={`${id}-count`} className="font-semibold" aria-live="polite">
                {labels.results(results.length)}
              </h2>
              <div className="flex items-center gap-2">
                <NativeSelect
                  size="sm"
                  aria-label={labels.sort}
                  value={sort}
                  onChange={(e) => setSort(e.target.value as SearchSort)}
                >
                  {(Object.keys(labels.sorts) as SearchSort[]).map((s) => (
                    <option key={s} value={s}>
                      {labels.sorts[s]}
                    </option>
                  ))}
                </NativeSelect>
                <SegmentedControl
                  size="sm"
                  aria-label={labels.view}
                  value={view}
                  onValueChange={setView}
                >
                  <SegmentedControlItem
                    value="grid"
                    aria-label={labels.grid}
                    title={labels.grid}
                    className="px-2"
                  >
                    <LayoutGridIcon />
                  </SegmentedControlItem>
                  <SegmentedControlItem
                    value="list"
                    aria-label={labels.list}
                    title={labels.list}
                    className="px-2"
                  >
                    <ListIcon />
                  </SegmentedControlItem>
                </SegmentedControl>
              </div>
            </div>

            {active.length > 0 && (
              <ul className="mt-3 flex flex-wrap items-center gap-2">
                {active.map((a) => (
                  <li key={a.key}>
                    <button
                      type="button"
                      aria-label={labels.remove(a.label)}
                      onClick={() => update(a.clear)}
                      className="relative pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))] inline-flex h-7 items-center gap-1 rounded-full bg-secondary pr-2 pl-3 text-secondary-foreground text-xs outline-none transition-colors hover:bg-secondary/80 focus-visible:ring-[3px] focus-visible:ring-ring/50"
                    >
                      {a.label}
                      <XIcon aria-hidden className="size-3.5" />
                    </button>
                  </li>
                ))}
                <li>
                  <Button variant="link" size="sm" className="h-7 px-1" onClick={clearAll}>
                    {labels.clearAll}
                  </Button>
                </li>
              </ul>
            )}

            <div aria-busy={loading} className="mt-5">
              {loading ? (
                <ul
                  aria-label={labels.loading}
                  className={cn('grid gap-4', view === 'grid' && 'grid-cols-2 @xl:grid-cols-3')}
                >
                  {Array.from({ length: 6 }, (_, i) => (
                    // biome-ignore lint/suspicious/noArrayIndexKey: placeholders
                    <li key={i} className={cn('flex gap-3', view === 'grid' && 'flex-col')}>
                      <Skeleton className={view === 'grid' ? 'aspect-square w-full' : 'size-20'} />
                      <div className="flex flex-1 flex-col gap-2">
                        <Skeleton className="h-4 w-3/4" />
                        <Skeleton className="h-4 w-1/3" />
                      </div>
                    </li>
                  ))}
                </ul>
              ) : results.length === 0 ? (
                <EmptyState
                  illustration="no-results"
                  title={labels.emptyTitle}
                  description={labels.emptyDescription}
                  actions={
                    <>
                      {active
                        .filter((a) => a.without > 0)
                        .sort((a, b) => b.without - a.without)
                        .slice(0, 3)
                        .map((a) => (
                          <Button
                            key={a.key}
                            variant="outline"
                            size="sm"
                            onClick={() => update(a.clear)}
                          >
                            {labels.relax(a.label, a.without)}
                          </Button>
                        ))}
                      <Button size="sm" onClick={clearAll}>
                        {labels.clearAll}
                      </Button>
                    </>
                  }
                />
              ) : (
                <ul
                  className={cn(
                    'grid gap-4',
                    view === 'grid' ? 'grid-cols-2 @xl:grid-cols-3' : 'gap-3',
                  )}
                >
                  {results.map((p) => (
                    <li key={p.id}>
                      <a
                        href={p.href ?? '#'}
                        className={cn(
                          'group flex gap-3 rounded-lg outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50',
                          view === 'grid' ? 'flex-col' : 'items-center border p-2',
                        )}
                      >
                        <span
                          className={cn(
                            'shrink-0 overflow-hidden rounded-md bg-muted',
                            view === 'grid' ? 'aspect-square w-full' : 'size-20',
                          )}
                        >
                          {p.image && (
                            <img
                              src={p.image}
                              alt=""
                              className="size-full object-cover transition-transform duration-(--duration-slow,300ms) group-hover:scale-105 motion-reduce:transition-none"
                            />
                          )}
                        </span>
                        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                          <span className="text-muted-foreground text-xs">{p.brand}</span>
                          <span className="truncate font-medium text-sm group-hover:underline">
                            {p.name}
                          </span>
                          <span className="flex items-center gap-2 text-sm">
                            <span className="font-semibold tabular-nums">
                              {formatPrice(p.price)}
                            </span>
                            <span className="inline-flex items-center gap-0.5 text-muted-foreground text-xs">
                              <StarIcon aria-hidden className="size-3 fill-current text-chart-3" />
                              <span className="sr-only">{labels.rating}</span>
                              {p.rating.toFixed(1)}
                            </span>
                          </span>
                        </span>
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

export { Search02 }
