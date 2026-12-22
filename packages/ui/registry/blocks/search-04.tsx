'use client'

import { SearchIcon, StarIcon } from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import {
  type LngLat,
  MapMarker,
  MapPopup,
  Map as MapRoot,
  MapZoomControl,
  useMap,
} from '@/components/ui/map'
import { cn } from '@/lib/utils'

export interface Stay {
  id: string
  name: string
  /** The neighborhood, shown above the name. */
  area: string
  /** Per night. */
  price: number
  /** Out of 5. */
  rating: number
  image?: string
  href?: string
  lngLat: LngLat
}

/** The edges of the area in view, in degrees. */
export type StayBounds = { west: number; east: number; south: number; north: number }

export interface Search04Labels {
  title: string
  count: (count: number) => string
  searchArea: string
  inArea: string
  showAll: string
  perNight: string
  rating: string
  empty: string
}

export interface Search04Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  stays?: Stay[]
  defaultCenter?: LngLat
  defaultZoom?: number
  /** The ISO code prices are in. Default USD. */
  currency?: string
  /** Called with the area the visitor searched, to fetch the stays in it. */
  onAreaSearch?: (bounds: StayBounds) => void
  labels?: Partial<Search04Labels>
}

const defaultLabels: Search04Labels = {
  title: 'Stays in Lisbon',
  count: (count) => `${count} ${count === 1 ? 'stay' : 'stays'}`,
  searchArea: 'Search this area',
  inArea: 'In the area you picked',
  showAll: 'Show all',
  perNight: 'night',
  rating: 'Rating',
  empty: 'No stays in this area. Zoom out or move the map.',
}

const defaultStays: Stay[] = [
  ['Tiled loft by the river', 'Alfama', 142, 4.9, [-9.1302, 38.7114]],
  ['Rooftop studio', 'Bairro Alto', 98, 4.7, [-9.1455, 38.7125]],
  ['Garden flat with a lemon tree', 'Príncipe Real', 165, 4.8, [-9.1495, 38.7172]],
  ['Bright room near the tram', 'Graça', 64, 4.5, [-9.1306, 38.7176]],
  ['Riverside apartment', 'Cais do Sodré', 120, 4.6, [-9.1443, 38.7066]],
  ['Old town duplex', 'Baixa', 189, 4.9, [-9.1381, 38.7112]],
  ['Quiet room with a balcony', 'Estrela', 72, 4.4, [-9.1602, 38.7135]],
  ['Designer flat by the park', 'Avenidas Novas', 110, 4.3, [-9.1475, 38.7349]],
].map(([name, area, price, rating, lngLat], i) => ({
  id: String(i),
  name: name as string,
  area: area as string,
  price: price as number,
  rating: rating as number,
  lngLat: lngLat as LngLat,
  image: `/img/gallery-${(i % 5) + 1}.png`,
}))

/** The button that searches the area in view. It lives in the map to read its projection. */
function AreaButton({
  label,
  onSearch,
}: {
  label: string
  onSearch: (bounds: StayBounds) => void
}) {
  const map = useMap()
  return (
    <div
      data-map-overlay=""
      className="pointer-events-auto absolute top-3 left-1/2 -translate-x-1/2"
    >
      <Button
        size="sm"
        className="rounded-full shadow-md motion-safe:fade-in-0 motion-safe:zoom-in-95 motion-safe:animate-in"
        onClick={() => {
          const [west, north] = map.unproject([0, 0])
          const [east, south] = map.unproject(map.size)
          onSearch({ west, east, south, north })
        }}
      >
        <SearchIcon />
        {label}
      </Button>
    </div>
  )
}

/**
 * A map and list search for places to stay: the list and the price pins stay in sync, hovering
 * a stay lifts its pin, clicking a pin opens it and finds its card, and once the map moves a
 * "Search this area" button narrows the list to what is in view.
 */
function Search04({
  stays = defaultStays,
  defaultCenter = [-9.1425, 38.7165],
  defaultZoom = 13.5,
  currency = 'USD',
  onAreaSearch,
  labels: labelsProp,
  className,
  ...props
}: Search04Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const id = React.useId()
  const [hovered, setHovered] = React.useState<string | null>(null)
  const [selected, setSelected] = React.useState<string | null>(null)
  const [bounds, setBounds] = React.useState<StayBounds | null>(null)
  const [moved, setMoved] = React.useState(false)
  const format = new Intl.NumberFormat(undefined, {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format

  const shown = bounds
    ? stays.filter(
        ({ lngLat: [lng, lat] }) =>
          lng >= bounds.west && lng <= bounds.east && lat >= bounds.south && lat <= bounds.north,
      )
    : stays
  const open = shown.find((s) => s.id === selected)
  const cardId = (stay: Stay) => `${id}-${stay.id}`

  const pick = (stay: Stay) => {
    setSelected(stay.id)
    document
      .getElementById(cardId(stay))
      ?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' })
  }

  return (
    <section
      data-slot="block-search-04"
      aria-labelledby={`${id}-title`}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="grid @3xl:h-[40rem] @3xl:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <div className="order-2 flex min-h-0 flex-col @3xl:order-1">
          <div className="flex flex-wrap items-baseline justify-between gap-2 px-6 pt-6 pb-3">
            <h2 id={`${id}-title`} className="font-semibold text-2xl tracking-tight">
              {labels.title}
            </h2>
            <p className="text-muted-foreground text-sm" aria-live="polite">
              {labels.count(shown.length)}
              {bounds && (
                <>
                  {' · '}
                  {labels.inArea}{' '}
                  <button
                    type="button"
                    onClick={() => setBounds(null)}
                    className="rounded-sm font-medium text-foreground underline underline-offset-2 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
                  >
                    {labels.showAll}
                  </button>
                </>
              )}
            </p>
          </div>
          {shown.length === 0 ? (
            <p className="px-6 py-12 text-center text-muted-foreground text-sm">{labels.empty}</p>
          ) : (
            <ul className="grid min-h-0 flex-1 grid-cols-1 gap-4 overflow-y-auto px-6 pb-6 @md:grid-cols-2 @3xl:grid-cols-1 @5xl:grid-cols-2">
              {shown.map((stay) => {
                const lit = stay.id === hovered || stay.id === selected
                return (
                  <li
                    key={stay.id}
                    id={cardId(stay)}
                    onMouseEnter={() => setHovered(stay.id)}
                    onMouseLeave={() => setHovered(null)}
                    onFocus={() => setHovered(stay.id)}
                    onBlur={() => setHovered(null)}
                    data-active={lit || undefined}
                    className="rounded-xl transition-shadow data-active:ring-2 data-active:ring-primary data-active:ring-offset-2 data-active:ring-offset-background"
                  >
                    <a
                      href={stay.href ?? '#'}
                      className="group block rounded-xl outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
                    >
                      <span className="block aspect-[3/2] overflow-hidden rounded-xl bg-muted">
                        {stay.image && (
                          <img
                            src={stay.image}
                            alt=""
                            className="size-full object-cover transition-transform duration-(--duration-slow,300ms) group-hover:scale-105 motion-reduce:transition-none"
                          />
                        )}
                      </span>
                      <span className="mt-2 flex items-center justify-between gap-2 px-1 text-muted-foreground text-xs">
                        {stay.area}
                        <span className="inline-flex items-center gap-1 text-foreground">
                          <StarIcon aria-hidden className="size-3 fill-current" />
                          <span className="sr-only">{labels.rating}</span>
                          {stay.rating.toFixed(1)}
                        </span>
                      </span>
                      <span className="block truncate px-1 font-medium">{stay.name}</span>
                      <span className="block px-1 pb-1 text-sm">
                        <b className="font-semibold">{format(stay.price)}</b>{' '}
                        <span className="text-muted-foreground">/ {labels.perNight}</span>
                      </span>
                    </a>
                  </li>
                )
              })}
            </ul>
          )}
        </div>

        <MapRoot
          defaultCenter={defaultCenter}
          defaultZoom={defaultZoom}
          onViewChange={() => setMoved(true)}
          className="order-1 h-72 rounded-none border-0 border-b @3xl:order-2 @3xl:h-full @3xl:border-b-0 @3xl:border-l"
        >
          <MapZoomControl />
          {moved && (
            <AreaButton
              label={labels.searchArea}
              onSearch={(next) => {
                setBounds(next)
                setMoved(false)
                onAreaSearch?.(next)
              }}
            />
          )}
          {shown.map((stay) => {
            const lit = stay.id === hovered || stay.id === selected
            return (
              <MapMarker
                key={stay.id}
                lngLat={stay.lngLat}
                label={`${stay.name}, ${format(stay.price)}`}
                onClick={() => pick(stay)}
                style={{ zIndex: lit ? 2 : 1 }}
              >
                <span
                  data-active={lit || undefined}
                  className="block rounded-full border bg-background px-2.5 py-1 font-semibold text-xs tabular-nums shadow-md transition-[scale,background-color,color] duration-(--duration-fast,150ms) data-active:scale-110 data-active:border-foreground data-active:bg-foreground data-active:text-background motion-reduce:transition-none"
                >
                  {format(stay.price)}
                </span>
              </MapMarker>
            )
          })}
          {open && (
            <MapPopup lngLat={open.lngLat} offset={36} onClose={() => setSelected(null)}>
              <p className="font-medium">{open.name}</p>
              <p className="text-muted-foreground text-xs">
                {open.area} · {format(open.price)} / {labels.perNight}
              </p>
            </MapPopup>
          )}
        </MapRoot>
      </div>
    </section>
  )
}

export { Search04 }
