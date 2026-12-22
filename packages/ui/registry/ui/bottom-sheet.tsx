'use client'

import { Dialog as DialogPrimitive } from 'radix-ui'
import * as React from 'react'
import { useLabels } from '@/lib/labels'
import { cn } from '@/lib/utils'

export interface BottomSheetLabels {
  /** Name of the handle, a slider that changes how tall the sheet is. */
  handle: string
  /** Read out as the handle's value. */
  height: (percent: number) => string
}

export const defaultBottomSheetLabels: BottomSheetLabels = {
  handle: 'Sheet height',
  height: (percent: number) => `${percent}%`,
}

const DEFAULT_SNAPS = [0.25, 0.5, 0.9]
const DRAG_THRESHOLD = 6
/** Fractions of the height per millisecond: faster than this on release is a flick. */
const FLICK = 0.0005
/** A finger that rests this long before lifting has no speed left. */
const REST_MS = 100
const NO_DRAG =
  '[data-slot=bottom-sheet-body], input, textarea, select, [contenteditable], [data-no-drag]'

const clamp = (n: number, min = 0, max = 1) => Math.min(max, Math.max(min, n))

/**
 * Where a drag released at height `h` (a fraction) with speed `velocity` (fractions per ms,
 * positive upwards) comes to rest: an index into `snaps`, or -1 to close. A flick goes one snap
 * point the way it was thrown; a slow release goes to the nearest one.
 */
export function nextSnap(snaps: number[], h: number, velocity: number, dismissible: boolean) {
  if (velocity > FLICK) {
    const up = snaps.findIndex((s) => s > h + 0.01)
    return up === -1 ? snaps.length - 1 : up
  }
  if (velocity < -FLICK) {
    const down = snaps.filter((s) => s < h - 0.01).length - 1
    return down === -1 ? (dismissible ? -1 : 0) : down
  }
  let best = dismissible ? -1 : 0
  let distance = dismissible ? h : Math.abs((snaps[0] ?? 0) - h)
  snaps.forEach((s, i) => {
    if (Math.abs(s - h) < distance) {
      best = i
      distance = Math.abs(s - h)
    }
  })
  return best
}

/** 0 to 1 as `h` goes from `a` to `b`. */
function ramp(h: number, a: number, b: number) {
  if (b <= a) return h >= b ? 1 : 0
  return clamp((h - a) / (b - a))
}

interface BottomSheetContextValue {
  open: boolean
  setOpen: (open: boolean) => void
  modal: boolean
  dismissible: boolean
  snaps: number[]
  index: number
  setIndex: (index: number) => void
}

const BottomSheetContext = React.createContext<BottomSheetContextValue | null>(null)

function useBottomSheet() {
  const ctx = React.useContext(BottomSheetContext)
  if (!ctx) throw new Error('BottomSheet parts must be rendered inside <BottomSheet>')
  return ctx
}

export interface BottomSheetProps extends React.ComponentProps<typeof DialogPrimitive.Root> {
  /**
   * Heights the sheet rests at, as fractions of the screen (or of `container`), smallest first.
   * Default 25%, 50% and 90%.
   */
  snapPoints?: number[]
  /** Controlled index into `snapPoints`. */
  snap?: number
  /** Index it opens at. Default 0. It goes back to it every time the sheet closes. */
  defaultSnap?: number
  onSnapChange?: (index: number) => void
  /**
   * Let the user close it: dragging below the smallest height, Escape, and in a modal sheet a
   * press on the backdrop. Default true. Turn it off for a sheet that is always there.
   */
  dismissible?: boolean
}

/**
 * A sheet that slides up from the bottom and rests at a few heights. Modal by default, built on
 * the Radix dialog: focus is trapped, the page does not scroll and Escape closes. With
 * `modal={false}` it sits over a page that stays usable, like the sheet over a map.
 */
function BottomSheet({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  modal = true,
  snapPoints = DEFAULT_SNAPS,
  snap: snapProp,
  defaultSnap = 0,
  onSnapChange,
  dismissible = true,
  ...props
}: BottomSheetProps) {
  const [openState, setOpenState] = React.useState(defaultOpen)
  const open = openProp ?? openState
  const setOpen = React.useCallback(
    (next: boolean) => {
      if (openProp === undefined) setOpenState(next)
      onOpenChange?.(next)
    },
    [openProp, onOpenChange],
  )
  const [snapState, setSnapState] = React.useState(defaultSnap)
  const index = clamp(snapProp ?? snapState, 0, snapPoints.length - 1)
  // Open at the default height every time: while closed it goes back, adjusted during render.
  if (!open && snapProp === undefined && snapState !== defaultSnap) setSnapState(defaultSnap)
  const setIndex = React.useCallback(
    (next: number) => {
      if (snapProp === undefined) setSnapState(next)
      onSnapChange?.(next)
    },
    [snapProp, onSnapChange],
  )
  const value = React.useMemo(
    () => ({ open, setOpen, modal, dismissible, snaps: snapPoints, index, setIndex }),
    [open, setOpen, modal, dismissible, snapPoints, index, setIndex],
  )
  return (
    <BottomSheetContext.Provider value={value}>
      <DialogPrimitive.Root
        open={open}
        // Escape and the backdrop land here; a sheet that cannot be dismissed ignores them.
        onOpenChange={(next) => {
          if (next || dismissible) setOpen(next)
        }}
        modal={modal}
        {...props}
      />
    </BottomSheetContext.Provider>
  )
}

function BottomSheetTrigger(props: React.ComponentProps<typeof DialogPrimitive.Trigger>) {
  return <DialogPrimitive.Trigger data-slot="bottom-sheet-trigger" {...props} />
}

function BottomSheetClose(props: React.ComponentProps<typeof DialogPrimitive.Close>) {
  return <DialogPrimitive.Close data-slot="bottom-sheet-close" {...props} />
}

export interface BottomSheetContentProps
  extends React.ComponentProps<typeof DialogPrimitive.Content> {
  /**
   * Render into this element instead of the page body. The sheet and its backdrop then cover
   * it instead of the screen, so give it `position: relative`.
   */
  container?: HTMLElement | null
  /** Words to use instead of the English ones. A `LabelsProvider` sets them for the whole app. */
  labels?: Partial<BottomSheetLabels>
}

/**
 * The sheet. Drag it by the handle or anything outside `BottomSheetBody`; the body scrolls. The
 * backdrop darkens as it grows: a modal sheet dims from its first height, a non-modal one only
 * between its two tallest, so the page under a low sheet stays clear.
 */
function BottomSheetContent({
  container,
  labels: labelsProp,
  className,
  style,
  children,
  onOpenAutoFocus,
  onInteractOutside,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onPointerCancel,
  ...props
}: BottomSheetContentProps) {
  const labels = useLabels('bottom-sheet', defaultBottomSheetLabels, labelsProp)
  const { open, setOpen, modal, dismissible, snaps, index, setIndex } = useBottomSheet()
  const sheet = React.useRef<HTMLDivElement>(null)
  const backdrop = React.useRef<HTMLDivElement>(null)
  const max = snaps[snaps.length - 1] ?? 1
  const first = snaps[0] ?? max

  const dim = (h: number) => {
    if (modal) return ramp(h, 0, first) * (0.4 + 0.6 * ramp(h, first, max))
    return snaps.length > 1 ? ramp(h, snaps[snaps.length - 2] ?? 0, max) : 0
  }
  /** The sheet is as tall as its largest snap point and slides down to show less. */
  const offset = (h: number) => `translate3d(0, ${((max - h) / max) * 100}%, 0)`
  const show = (h: number) => {
    if (sheet.current) sheet.current.style.transform = offset(h)
    if (backdrop.current) backdrop.current.style.opacity = String(dim(h))
  }
  const setDragging = (on: boolean) => {
    for (const el of [sheet.current, backdrop.current]) el?.toggleAttribute('data-dragging', on)
  }

  const drag = React.useRef<{
    id: number
    startY: number
    startH: number
    h: number
    lastY: number
    lastT: number
    velocity: number
    moving: boolean
  } | null>(null)

  const handleDown = (e: React.PointerEvent<HTMLDivElement>) => {
    onPointerDown?.(e)
    if (e.defaultPrevented || e.button !== 0) return
    const target = e.target as HTMLElement
    if (target.closest(NO_DRAG)) return
    // The handle is only ever dragged, so it holds on to the pointer at once: a quick first
    // move would leave the thin handle before the drag starts. Elsewhere a press may be a click.
    if (target.closest('[data-slot=bottom-sheet-handle]')) {
      e.currentTarget.setPointerCapture(e.pointerId)
    }
    const h = snaps[index] ?? max
    drag.current = {
      id: e.pointerId,
      startY: e.clientY,
      startH: h,
      h,
      lastY: e.clientY,
      lastT: e.timeStamp,
      velocity: 0,
      moving: false,
    }
  }

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    onPointerMove?.(e)
    const d = drag.current
    const el = sheet.current
    // Pixels in one whole height of the screen or container.
    const unit = el ? el.offsetHeight / max : 0
    if (!d || !el || !unit || d.id !== e.pointerId) return
    if (!d.moving) {
      if (Math.abs(e.clientY - d.startY) < DRAG_THRESHOLD) return
      d.moving = true
      d.startY = e.clientY
      el.setPointerCapture(e.pointerId)
      setDragging(true)
    }
    d.h = clamp(d.startH - (e.clientY - d.startY) / unit, dismissible ? 0 : first, max)
    show(d.h)
    const dt = e.timeStamp - d.lastT
    if (dt > 0) {
      d.velocity = (d.lastY - e.clientY) / unit / dt
      d.lastY = e.clientY
      d.lastT = e.timeStamp
    }
  }

  const handleUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current
    drag.current = null
    if (!d?.moving) return
    const el = sheet.current
    if (el?.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId)
    setDragging(false)
    const velocity = e.timeStamp - d.lastT > REST_MS ? 0 : d.velocity
    const next = nextSnap(snaps, d.h, velocity, dismissible)
    // Closing slides out from where the finger left it.
    if (next === -1) return setOpen(false)
    show(snaps[next] ?? max)
    if (next !== index) setIndex(next)
  }

  const position = container ? 'absolute' : 'fixed'
  const backdropProps = {
    ref: backdrop,
    'data-slot': 'bottom-sheet-backdrop',
    className: cn(
      position,
      'inset-0 z-(--z-overlay,50) bg-black/50 transition-opacity duration-(--duration-slow,300ms) data-[dragging]:transition-none data-[state=closed]:animate-out data-[state=open]:animate-in data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 motion-reduce:animate-none motion-reduce:transition-none',
      !modal && 'pointer-events-none',
    ),
    style: { opacity: dim(snaps[index] ?? max) },
  }

  return (
    <DialogPrimitive.Portal container={container}>
      {modal ? (
        <DialogPrimitive.Overlay {...backdropProps} />
      ) : (
        <div aria-hidden="true" data-state={open ? 'open' : 'closed'} {...backdropProps} />
      )}
      <DialogPrimitive.Content
        ref={sheet}
        data-slot="bottom-sheet"
        data-modal={modal}
        className={cn(
          position,
          'inset-x-0 bottom-0 z-(--z-overlay,50) flex touch-none flex-col rounded-t-2xl border-t bg-background shadow-lg outline-none transition-transform duration-(--duration-slow,300ms) ease-(--easing-sheet,cubic-bezier(0.32,0.72,0,1)) data-[dragging]:transition-none data-[state=closed]:animate-out data-[state=open]:animate-in data-[state=closed]:slide-out-to-bottom data-[state=open]:slide-in-from-bottom motion-reduce:animate-none motion-reduce:transition-none',
          className,
        )}
        style={{ height: `${max * 100}%`, transform: offset(snaps[index] ?? max), ...style }}
        // A sheet over a map must not take focus from the page it sits on.
        onOpenAutoFocus={(e) => {
          onOpenAutoFocus?.(e)
          if (!modal) e.preventDefault()
        }}
        onInteractOutside={(e) => {
          onInteractOutside?.(e)
          if (!modal) e.preventDefault()
        }}
        onPointerDown={handleDown}
        onPointerMove={handleMove}
        onPointerUp={(e) => {
          onPointerUp?.(e)
          handleUp(e)
        }}
        onPointerCancel={(e) => {
          onPointerCancel?.(e)
          handleUp(e)
        }}
        {...props}
      >
        <div
          role="slider"
          tabIndex={0}
          aria-label={labels.handle}
          aria-orientation="vertical"
          aria-valuemin={Math.round(first * 100)}
          aria-valuemax={Math.round(max * 100)}
          aria-valuenow={Math.round((snaps[index] ?? max) * 100)}
          aria-valuetext={labels.height(Math.round((snaps[index] ?? max) * 100))}
          data-slot="bottom-sheet-handle"
          className="relative mx-auto my-1 flex h-6 w-16 shrink-0 cursor-grab items-center justify-center rounded-full outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 active:cursor-grabbing pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))]"
          onKeyDown={(e) => {
            const last = snaps.length - 1
            const to = {
              ArrowUp: index + 1,
              ArrowRight: index + 1,
              PageUp: index + 1,
              ArrowDown: index - 1,
              ArrowLeft: index - 1,
              PageDown: index - 1,
              Home: 0,
              End: last,
            }[e.key]
            if (to === undefined) return
            e.preventDefault()
            setIndex(clamp(to, 0, last))
          }}
        >
          <span className="h-1.5 w-10 rounded-full bg-muted-foreground/30" />
        </div>
        {children}
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  )
}

function BottomSheetHeader({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="bottom-sheet-header"
      className={cn('flex shrink-0 flex-col gap-1.5 px-6 pb-4', className)}
      {...props}
    />
  )
}

function BottomSheetTitle({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Title>) {
  return (
    <DialogPrimitive.Title
      data-slot="bottom-sheet-title"
      className={cn('font-semibold text-lg leading-none', className)}
      {...props}
    />
  )
}

function BottomSheetDescription({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Description>) {
  return (
    <DialogPrimitive.Description
      data-slot="bottom-sheet-description"
      className={cn('text-muted-foreground text-sm', className)}
      {...props}
    />
  )
}

/** The part that scrolls. A drag that starts here scrolls it instead of moving the sheet. */
function BottomSheetBody({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="bottom-sheet-body"
      className={cn(
        'min-h-0 flex-1 touch-pan-y overflow-y-auto overscroll-contain px-6 pb-[max(1rem,env(safe-area-inset-bottom))]',
        className,
      )}
      {...props}
    />
  )
}

export {
  BottomSheet,
  BottomSheetBody,
  BottomSheetClose,
  BottomSheetContent,
  BottomSheetDescription,
  BottomSheetHeader,
  BottomSheetTitle,
  BottomSheetTrigger,
}
