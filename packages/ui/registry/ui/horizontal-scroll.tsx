'use client'

import * as React from 'react'
import { useMotionReady } from '@/hooks/use-motion-ready'
import { observeScrollProgress, scrollParent } from '@/hooks/use-scroll-driver'
import { useLabels } from '@/lib/labels'
import { cn } from '@/lib/utils'

export interface HorizontalScrollLabels {
  /** Accessible name of the scrollable region that holds the panels. */
  region: string
}

export const defaultHorizontalScrollLabels: HorizontalScrollLabels = {
  region: 'Panels',
}

export interface HorizontalScrollProps extends React.ComponentProps<'div'> {
  /** Classes for the row of panels, for its gap and padding. */
  trackClassName?: string
  /** Words to use instead of the English ones. A `LabelsProvider` sets them for the whole app. */
  labels?: Partial<HorizontalScrollLabels>
}

/**
 * A row of panels that moves sideways as the page scrolls down. The row sticks to the top of the
 * viewport, and the section is made just tall enough that scrolling its height carries the row
 * from its first panel to its last. Wrap each panel in `HorizontalScrollPanel`.
 *
 * The row is a real horizontal scroller the page scroll moves, so it stays a focusable, named
 * region: the arrow keys, a trackpad swipe or moving focus to a link in a panel scroll it, and the
 * page follows along. Before JavaScript runs, and with reduced motion, it is a plain row that
 * scrolls sideways and snaps to each panel.
 */
function HorizontalScroll({
  trackClassName,
  labels: labelsProp,
  className,
  children,
  ...props
}: HorizontalScrollProps) {
  const labels = useLabels('horizontal-scroll', defaultHorizontalScrollLabels, labelsProp)
  const ref = React.useRef<HTMLDivElement>(null)
  const trackRef = React.useRef<HTMLElement>(null)
  const driven = useMotionReady(ref) !== 'idle'

  // The bar follows the row however it got scrolled.
  React.useEffect(() => {
    const root = ref.current
    const track = trackRef.current
    if (!root || !track) return
    const update = () => {
      const max = track.scrollWidth - track.clientWidth
      root.style.setProperty(
        '--horizontal-scroll-progress',
        String(max > 0 ? track.scrollLeft / max : 0),
      )
    }
    update()
    track.addEventListener('scroll', update, { passive: true })
    return () => track.removeEventListener('scroll', update)
  }, [])

  React.useEffect(() => {
    const root = ref.current
    const track = trackRef.current
    const view = track?.parentElement
    if (!root || !track || !view || !driven) return
    const max = () => track.scrollWidth - track.clientWidth
    // Every sideways pixel costs one pixel of page scroll, on top of the view itself.
    const size = () => {
      root.style.height = `${view.clientHeight + max()}px`
    }
    size()
    const ro = new ResizeObserver(size)
    ro.observe(track)
    for (const panel of track.children) ro.observe(panel)

    let expected = 0
    const stop = observeScrollProgress(root, { offset: ['start start', 'end end'] }, (progress) => {
      const left = progress * max()
      // Leaves a smooth keyboard scroll alone when the page is only catching up with it.
      if (Math.abs(left - track.scrollLeft) <= 1) return
      expected = left
      track.scrollLeft = left
    })
    // Scrolled some other way (keys, a swipe, focus): move the page to the matching spot.
    const follow = () => {
      if (Math.abs(track.scrollLeft - expected) <= 1) return
      expected = track.scrollLeft
      const travel = root.offsetHeight - view.clientHeight
      const progress = max() > 0 ? track.scrollLeft / max() : 0
      const scroller = scrollParent(root)
      const top =
        root.getBoundingClientRect().top -
        (scroller ? scroller.getBoundingClientRect().top : 0) +
        progress * travel
      ;(scroller ?? window).scrollBy({ top, behavior: 'instant' })
    }
    track.addEventListener('scroll', follow, { passive: true })
    return () => {
      stop()
      ro.disconnect()
      track.removeEventListener('scroll', follow)
      root.style.height = ''
    }
  }, [driven])

  return (
    <div
      ref={ref}
      data-slot="horizontal-scroll"
      data-driven={driven || undefined}
      className={cn('relative', className)}
      {...props}
    >
      <div
        data-slot="horizontal-scroll-view"
        className={cn('flex flex-col', driven && 'sticky top-0 h-svh justify-center')}
      >
        <section
          ref={trackRef}
          aria-label={labels.region}
          // biome-ignore lint/a11y/noNoninteractiveTabindex: a scrolling region has to take focus to scroll by keyboard
          tabIndex={0}
          data-slot="horizontal-scroll-track"
          className={cn(
            'flex gap-4 overflow-x-auto rounded-xl py-4 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50',
            // Snapping would fight the page scroll setting the position pixel by pixel, and the
            // page's own scrollbar already moves the row.
            driven
              ? 'flex-1 items-center [scrollbar-width:none] [&::-webkit-scrollbar]:hidden'
              : 'snap-x snap-mandatory',
            trackClassName,
          )}
        >
          {children}
        </section>
        <div
          aria-hidden
          data-slot="horizontal-scroll-progress"
          className="mx-auto mt-2 h-1 w-full max-w-xs overflow-hidden rounded-full bg-muted"
        >
          <div className="h-full origin-left rounded-full [scale:var(--horizontal-scroll-progress,0)_1] bg-primary" />
        </div>
      </div>
    </div>
  )
}

/** One panel of a `HorizontalScroll`. Size it with `className`; it never shrinks and snaps to its start. */
function HorizontalScrollPanel({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="horizontal-scroll-panel"
      className={cn('shrink-0 snap-start', className)}
      {...props}
    />
  )
}

export { HorizontalScroll, HorizontalScrollPanel }
