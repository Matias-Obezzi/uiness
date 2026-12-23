'use client'

import { BadgeCheckIcon, ThumbsDownIcon, ThumbsUpIcon, XIcon } from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { type GalleryImage, Lightbox } from '@/components/ui/gallery'
import { NativeSelect } from '@/components/ui/native-select'
import { Rating } from '@/components/ui/rating'
import { useLabels, useLocale } from '@/lib/labels'
import { cn } from '@/lib/utils'

/** A bare `YYYY-MM-DD` is a local day (Date would read it as UTC midnight, the day before west of UTC). */
const toDate = (value: Date | string | number) => {
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [y, m, d] = value.split('-').map(Number)
    return new Date(y as number, (m as number) - 1, d)
  }
  return new Date(value)
}
export type ReviewSort = 'newest' | 'helpful' | 'highest' | 'lowest'
export type ReviewVote = 'yes' | 'no'

export interface Review {
  id: string
  author: string
  rating: number
  date: Date | string | number
  title?: string
  body: string
  verified?: boolean
  photos?: GalleryImage[]
  /** How many people found it helpful, and not. */
  helpful?: number
  unhelpful?: number
  /** The merchant's answer. */
  reply?: { author: string; body: string; date?: Date | string | number }
}

export interface ReviewFilters {
  /** Only reviews with this many stars, 1 to 5. */
  stars?: number | null
  photos?: boolean
  verified?: boolean
}

export interface ReviewAspect {
  label: string
  /** Score from 0 to 5. */
  value: number
}

export interface ReviewSummaryLabels {
  heading: string
  reviewCount: (count: number) => string
  stars: (stars: number) => string
  /** A histogram bar, which filters by its star level. */
  starFilter: (stars: number, count: number) => string
  /** An aspect score, "4.2 out of 5". */
  outOf: (value: string) => string
  filters: string
  withPhotos: string
  verified: string
  clearFilters: string
  sortBy: string
  newest: string
  helpful: string
  highest: string
  lowest: string
  showing: (shown: number, total: number) => string
  noResults: string
  readMore: string
  readLess: string
  /** Name of a photo thumbnail. */
  photo: (index: number) => string
  wasHelpful: string
  yes: string
  no: string
  reply: (author: string) => string
  loadMore: string
}

export const defaultReviewSummaryLabels: ReviewSummaryLabels = {
  heading: 'Customer reviews',
  reviewCount: (count) => (count === 1 ? '1 review' : `${count} reviews`),
  stars: (stars) => (stars === 1 ? '1 star' : `${stars} stars`),
  starFilter: (stars, count) =>
    `${stars === 1 ? '1 star' : `${stars} stars`}: ${count === 1 ? '1 review' : `${count} reviews`}`,
  outOf: (value) => `${value} out of 5`,
  filters: 'Filters',
  withPhotos: 'With photos',
  verified: 'Verified purchase',
  clearFilters: 'Clear filters',
  sortBy: 'Sort by',
  newest: 'Newest',
  helpful: 'Most helpful',
  highest: 'Highest rated',
  lowest: 'Lowest rated',
  showing: (shown, total) => `Showing ${shown} of ${total}`,
  noResults: 'No reviews match these filters.',
  readMore: 'Read more',
  readLess: 'Show less',
  photo: (index) => `Open photo ${index}`,
  wasHelpful: 'Helpful?',
  yes: 'Yes',
  no: 'No',
  reply: (author) => `Response from ${author}`,
  loadMore: 'Load more reviews',
}

export interface ReviewSummaryProps extends Omit<React.ComponentProps<'section'>, 'children'> {
  /** The reviews loaded so far. They are filtered and sorted here too, which changes nothing when a server already did it. */
  reviews: Review[]
  /** Default the mean of `reviews`. */
  average?: number
  /** Every review there is. Default `reviews.length`. */
  total?: number
  /** How many reviews gave 5, 4, 3, 2 and 1 stars. Default counted from `reviews`. */
  histogram?: [number, number, number, number, number]
  /** Small score bars, such as quality, value and fit. */
  aspects?: ReviewAspect[]
  filters?: ReviewFilters
  defaultFilters?: ReviewFilters
  onFiltersChange?: (filters: ReviewFilters) => void
  sort?: ReviewSort
  /** Default `newest`. */
  defaultSort?: ReviewSort
  onSortChange?: (sort: ReviewSort) => void
  /** Called with a person's vote, or `null` when they take it back. Counts update right away. */
  onVote?: (id: string, vote: ReviewVote | null) => void
  /** Reviews shown at first and added by "Load more". Default 5. */
  pageSize?: number
  /** Fetch more from a server. With it, "Load more" calls it while `hasMore` is true. */
  onLoadMore?: () => void
  hasMore?: boolean
  /** Locale for dates and numbers. Default the `LabelsProvider`'s, else the browser's. */
  locale?: string
  /** Words to use instead of the English ones. A `LabelsProvider` sets them for the whole app. */
  labels?: Partial<ReviewSummaryLabels>
}

const SORTS: ReviewSort[] = ['newest', 'helpful', 'highest', 'lowest']

const compare: Record<ReviewSort, (a: Review, b: Review) => number> = {
  newest: (a, b) => +toDate(b.date) - +toDate(a.date),
  helpful: (a, b) => (b.helpful ?? 0) - (a.helpful ?? 0),
  highest: (a, b) => b.rating - a.rating,
  lowest: (a, b) => a.rating - b.rating,
}

/** Pills that toggle, with `aria-pressed`. */
const chip =
  'relative inline-flex h-8 items-center gap-1.5 rounded-full border px-3 font-medium text-sm outline-none transition-colors hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-pressed:border-primary aria-pressed:bg-primary/10 pointer-coarse:after:absolute pointer-coarse:after:inset-x-0 pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))] [&_svg]:size-3.5'

/**
 * A product's reviews: the average, a histogram whose bars filter by star level, aspect
 * scores, filters and sort, and the list with photos, helpful votes, merchant replies and
 * "Load more". Filters and sort can be controlled, so a server can drive them; given all the
 * reviews it does everything on its own.
 */
function ReviewSummary({
  reviews,
  average: averageProp,
  total: totalProp,
  histogram: histogramProp,
  aspects,
  filters: filtersProp,
  defaultFilters = {},
  onFiltersChange,
  sort: sortProp,
  defaultSort = 'newest',
  onSortChange,
  onVote,
  pageSize = 5,
  onLoadMore,
  hasMore,
  locale: localeProp,
  labels: labelsProp,
  className,
  ...props
}: ReviewSummaryProps) {
  const labels = useLabels('review-summary', defaultReviewSummaryLabels, labelsProp)
  const locale = useLocale(localeProp)
  const id = React.useId()
  const [filtersState, setFiltersState] = React.useState(defaultFilters)
  const filters = filtersProp ?? filtersState
  const [sortState, setSortState] = React.useState(defaultSort)
  const sort = sortProp ?? sortState
  const [shown, setShown] = React.useState(pageSize)
  const [votes, setVotes] = React.useState<Record<string, ReviewVote>>({})
  const [lightbox, setLightbox] = React.useState<{
    photos: GalleryImage[]
    index: number
    open: boolean
    rect?: DOMRect
  }>({ photos: [], index: 0, open: false })

  const histogram =
    histogramProp ??
    ([5, 4, 3, 2, 1].map((s) => reviews.filter((r) => Math.round(r.rating) === s).length) as [
      number,
      number,
      number,
      number,
      number,
    ])
  const total = totalProp ?? reviews.length
  const average =
    averageProp ?? (reviews.length ? reviews.reduce((a, r) => a + r.rating, 0) / reviews.length : 0)
  const most = Math.max(1, ...histogram)
  const one = new Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 })
  const date = new Intl.DateTimeFormat(locale, { dateStyle: 'medium' })

  const setFilters = (next: ReviewFilters) => {
    if (filtersProp === undefined) setFiltersState(next)
    setShown(pageSize)
    onFiltersChange?.(next)
  }
  const setSort = (next: ReviewSort) => {
    if (sortProp === undefined) setSortState(next)
    onSortChange?.(next)
  }
  const vote = (reviewId: string, value: ReviewVote) => {
    const next = votes[reviewId] === value ? null : value
    setVotes(({ [reviewId]: _, ...rest }) => (next ? { ...rest, [reviewId]: next } : rest))
    onVote?.(reviewId, next)
  }

  const matching = reviews
    .filter(
      (r) =>
        (!filters.stars || Math.round(r.rating) === filters.stars) &&
        (!filters.photos || (r.photos?.length ?? 0) > 0) &&
        (!filters.verified || r.verified),
    )
    .sort(compare[sort])
  const visible = onLoadMore ? matching : matching.slice(0, shown)
  const more = onLoadMore ? hasMore : shown < matching.length
  const filtered = Boolean(filters.stars || filters.photos || filters.verified)

  return (
    <section
      data-slot="review-summary"
      aria-labelledby={`${id}-heading`}
      className={cn('@container flex flex-col gap-8', className)}
      {...props}
    >
      <div className="grid gap-8 @xl:grid-cols-[minmax(0,16rem)_1fr] @xl:gap-12">
        <div className="flex flex-col gap-2">
          <h2 id={`${id}-heading`} className="font-semibold text-lg">
            {labels.heading}
          </h2>
          <p className="font-semibold text-5xl tabular-nums tracking-tight">
            {one.format(average)}
          </p>
          <Rating readOnly value={Math.round(average * 10) / 10} />
          <p className="text-muted-foreground text-sm">{labels.reviewCount(total)}</p>
          {aspects && aspects.length > 0 && (
            <dl data-slot="review-summary-aspects" className="mt-4 flex flex-col gap-2.5">
              {aspects.map((aspect) => (
                <div
                  key={aspect.label}
                  className="grid grid-cols-[5rem_1fr_2rem] items-center gap-3 text-sm"
                >
                  <dt className="truncate">{aspect.label}</dt>
                  <dd className="contents">
                    <span
                      aria-hidden="true"
                      className="h-1.5 overflow-hidden rounded-full bg-muted"
                    >
                      <span
                        className="block h-full rounded-full bg-foreground"
                        style={{ width: `${(aspect.value / 5) * 100}%` }}
                      />
                    </span>
                    <span className="text-right text-muted-foreground tabular-nums">
                      <span aria-hidden="true">{one.format(aspect.value)}</span>
                      <span className="sr-only">{labels.outOf(one.format(aspect.value))}</span>
                    </span>
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </div>

        <ul data-slot="review-summary-histogram" className="flex flex-col justify-center gap-1">
          {histogram.map((count, i) => {
            const stars = 5 - i
            const active = filters.stars === stars
            return (
              <li key={stars}>
                <button
                  type="button"
                  aria-pressed={active}
                  aria-label={labels.starFilter(stars, count)}
                  disabled={count === 0 && !active}
                  onClick={() => setFilters({ ...filters, stars: active ? null : stars })}
                  className="relative grid w-full grid-cols-[4.5rem_1fr_3rem] items-center gap-3 rounded-md px-2 py-1.5 text-left text-sm outline-none transition-colors hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-50 aria-pressed:bg-accent pointer-coarse:after:absolute pointer-coarse:after:inset-x-0 pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))]"
                >
                  <span>{labels.stars(stars)}</span>
                  <span className="h-2 overflow-hidden rounded-full bg-muted">
                    <span
                      className="block h-full origin-left rounded-full bg-amber-400 transition-transform duration-(--duration-slow,300ms) motion-reduce:transition-none"
                      style={{ transform: `scaleX(${count / most})` }}
                    />
                  </span>
                  <span className="text-right text-muted-foreground tabular-nums">
                    {count.toLocaleString(locale)}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-y py-3">
        {/* biome-ignore lint/a11y/useSemanticElements: a fieldset would bring a legend and borders for three buttons */}
        <div role="group" aria-label={labels.filters} className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            aria-pressed={Boolean(filters.photos)}
            onClick={() => setFilters({ ...filters, photos: !filters.photos })}
            className={chip}
          >
            {labels.withPhotos}
          </button>
          <button
            type="button"
            aria-pressed={Boolean(filters.verified)}
            onClick={() => setFilters({ ...filters, verified: !filters.verified })}
            className={chip}
          >
            {labels.verified}
          </button>
          {filters.stars ? (
            <button
              type="button"
              aria-pressed="true"
              onClick={() => setFilters({ ...filters, stars: null })}
              className={chip}
            >
              {labels.stars(filters.stars)}
              <XIcon aria-hidden="true" />
            </button>
          ) : null}
        </div>
        <div className="flex items-center gap-2 text-sm">
          <label htmlFor={`${id}-sort`} className="whitespace-nowrap text-muted-foreground">
            {labels.sortBy}
          </label>
          <NativeSelect
            id={`${id}-sort`}
            size="sm"
            value={sort}
            onChange={(e) => setSort(e.target.value as ReviewSort)}
          >
            {SORTS.map((s) => (
              <option key={s} value={s}>
                {labels[s]}
              </option>
            ))}
          </NativeSelect>
        </div>
      </div>

      <p role="status" className="-mt-5 text-muted-foreground text-sm">
        {matching.length === 0
          ? labels.noResults
          : labels.showing(visible.length, filtered ? matching.length : total)}
        {matching.length === 0 && filtered && (
          <Button variant="link" size="sm" className="h-auto px-1.5" onClick={() => setFilters({})}>
            {labels.clearFilters}
          </Button>
        )}
      </p>

      <ul data-slot="review-summary-list" className="flex flex-col divide-y">
        {visible.map((review) => (
          <ReviewItem
            key={review.id}
            review={review}
            vote={votes[review.id]}
            onVote={(value) => vote(review.id, value)}
            onOpenPhoto={(index, rect) =>
              setLightbox({ photos: review.photos ?? [], index, open: true, rect })
            }
            date={date}
            labels={labels}
          />
        ))}
      </ul>

      {more && (
        <Button
          variant="outline"
          className="self-center"
          onClick={() => (onLoadMore ? onLoadMore() : setShown((n) => n + pageSize))}
        >
          {labels.loadMore}
        </Button>
      )}

      <Lightbox
        images={lightbox.photos}
        index={lightbox.index}
        onIndexChange={(index) => setLightbox((l) => ({ ...l, index }))}
        open={lightbox.open}
        onOpenChange={(open) => setLightbox((l) => ({ ...l, open }))}
        origin={lightbox.rect ? { rect: lightbox.rect } : null}
        thumbnails={lightbox.photos.length > 1}
      />
    </section>
  )
}

function ReviewItem({
  review,
  vote,
  onVote,
  onOpenPhoto,
  date,
  labels,
}: {
  review: Review
  vote?: ReviewVote
  onVote: (vote: ReviewVote) => void
  onOpenPhoto: (index: number, rect: DOMRect) => void
  date: Intl.DateTimeFormat
  labels: ReviewSummaryLabels
}) {
  const [expanded, setExpanded] = React.useState(false)
  const [clamped, setClamped] = React.useState(false)
  const bodyRef = React.useRef<HTMLParagraphElement>(null)
  const bodyId = React.useId()

  // "Read more" only when the four lines actually cut the text, at whatever width it has now.
  React.useEffect(() => {
    const body = bodyRef.current
    if (!body || expanded) return
    const observer = new ResizeObserver(() => setClamped(body.scrollHeight > body.clientHeight + 1))
    observer.observe(body)
    return () => observer.disconnect()
  }, [expanded])
  const helpful = (review.helpful ?? 0) + (vote === 'yes' ? 1 : 0)
  const unhelpful = (review.unhelpful ?? 0) + (vote === 'no' ? 1 : 0)

  return (
    <li data-slot="review" className="flex flex-col gap-3 py-6 first:pt-0">
      <article className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
          <span className="font-medium">{review.author}</span>
          {review.verified && (
            <span className="inline-flex items-center gap-1 text-emerald-700 text-xs dark:text-emerald-400">
              <BadgeCheckIcon aria-hidden="true" className="size-3.5" />
              {labels.verified}
            </span>
          )}
          <time dateTime={toDate(review.date).toISOString()} className="text-muted-foreground">
            {date.format(toDate(review.date))}
          </time>
        </div>
        <Rating readOnly value={review.rating} className="[&_[data-slot=rating-item]_svg]:size-4" />
        {review.title && <h3 className="font-semibold">{review.title}</h3>}
        <p
          ref={bodyRef}
          id={bodyId}
          className={cn(
            'whitespace-pre-line text-muted-foreground text-sm leading-relaxed',
            !expanded && 'line-clamp-4',
          )}
        >
          {review.body}
        </p>
        {(clamped || expanded) && (
          <Button
            variant="link"
            size="sm"
            className="h-auto w-fit px-0"
            aria-expanded={expanded}
            aria-controls={bodyId}
            onClick={() => setExpanded(!expanded)}
          >
            {expanded ? labels.readLess : labels.readMore}
          </Button>
        )}
        {review.photos && review.photos.length > 0 && (
          <ul className="flex flex-wrap gap-2">
            {review.photos.map((photo, i) => (
              <li key={photo.src}>
                <button
                  type="button"
                  aria-label={
                    photo.alt ? `${labels.photo(i + 1)}: ${photo.alt}` : labels.photo(i + 1)
                  }
                  onClick={(e) => onOpenPhoto(i, e.currentTarget.getBoundingClientRect())}
                  className="block size-16 overflow-hidden rounded-md border outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
                >
                  <img
                    src={photo.thumbnail ?? photo.src}
                    alt=""
                    className="size-full object-cover transition-transform hover:scale-105 motion-reduce:transition-none"
                  />
                </button>
              </li>
            ))}
          </ul>
        )}
      </article>
      {review.reply && (
        <div
          data-slot="review-reply"
          className="ms-4 rounded-lg border-primary border-s-2 bg-muted/50 p-3 text-sm"
        >
          <p className="font-medium">{labels.reply(review.reply.author)}</p>
          {review.reply.date !== undefined && (
            <time
              dateTime={toDate(review.reply.date).toISOString()}
              className="text-muted-foreground text-xs"
            >
              {date.format(toDate(review.reply.date))}
            </time>
          )}
          <p className="mt-1 text-muted-foreground">{review.reply.body}</p>
        </div>
      )}
      {/* biome-ignore lint/a11y/useSemanticElements: two buttons do not need a fieldset */}
      <div
        role="group"
        aria-label={labels.wasHelpful}
        className="flex items-center gap-2 text-muted-foreground text-xs"
      >
        <span aria-hidden="true">{labels.wasHelpful}</span>
        <Button
          variant="ghost"
          size="sm"
          aria-pressed={vote === 'yes'}
          onClick={() => onVote('yes')}
          className="h-7 aria-pressed:bg-accent aria-pressed:text-foreground"
        >
          <ThumbsUpIcon aria-hidden="true" />
          {labels.yes}
          <span className="tabular-nums">({helpful})</span>
        </Button>
        <Button
          variant="ghost"
          size="sm"
          aria-pressed={vote === 'no'}
          onClick={() => onVote('no')}
          className="h-7 aria-pressed:bg-accent aria-pressed:text-foreground"
        >
          <ThumbsDownIcon aria-hidden="true" />
          {labels.no}
          <span className="tabular-nums">({unhelpful})</span>
        </Button>
      </div>
    </li>
  )
}

export { ReviewSummary }
