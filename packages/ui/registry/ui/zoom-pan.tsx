'use client'

import { MaximizeIcon, ZoomInIcon, ZoomOutIcon } from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { useLabels } from '@/lib/labels'
import { cn } from '@/lib/utils'

export interface ZoomPanLabels {
  /** The name of the canvas for screen readers. */
  canvas: string
  /** The name of the group of zoom buttons. */
  controls: string
  zoomIn: string
  zoomOut: string
  /** The button that zooms until all the content fits. */
  fit: string
  /** The button that goes back to 100%. Its visible text is the current zoom. */
  reset: string
}

export const defaultZoomPanLabels: ZoomPanLabels = {
  canvas: 'Canvas',
  controls: 'Zoom controls',
  zoomIn: 'Zoom in',
  zoomOut: 'Zoom out',
  fit: 'Fit to view',
  reset: 'Reset zoom',
}

/** Where the canvas is: the content's offset in pixels, and its scale. */
export interface Viewport {
  x: number
  y: number
  zoom: number
}

export interface Point {
  x: number
  y: number
}

export interface Rect {
  x: number
  y: number
  width: number
  height: number
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

/**
 * The viewport after zooming to `zoom` around `point`, a spot in the container's pixels. The
 * canvas spot under `point` stays under it, which is what makes zooming feel like it goes toward
 * the pointer.
 */
function zoomAt(view: Viewport, zoom: number, point: Point, min: number, max: number): Viewport {
  const next = clamp(zoom, min, max)
  const worldX = (point.x - view.x) / view.zoom
  const worldY = (point.y - view.y) / view.zoom
  return { x: point.x - worldX * next, y: point.y - worldY * next, zoom: next }
}

/** The viewport that shows all of `bounds`, centered, inside a container of `size`. */
function fitView(
  bounds: Rect,
  size: { width: number; height: number },
  padding: number,
  min: number,
  max: number,
): Viewport {
  const zoom = clamp(
    Math.min(
      (size.width - padding * 2) / (bounds.width || 1),
      (size.height - padding * 2) / (bounds.height || 1),
    ),
    min,
    max,
  )
  return {
    x: size.width / 2 - (bounds.x + bounds.width / 2) * zoom,
    y: size.height / 2 - (bounds.y + bounds.height / 2) * zoom,
    zoom,
  }
}

/** The box around the content's direct children, in canvas pixels, and each child's own box. */
function measureContent(layer: HTMLElement | null): { bounds: Rect | null; items: Rect[] } {
  const items: Rect[] = []
  for (const child of Array.from(layer?.children ?? [])) {
    // shortcut: reads left/top layout offsets, so a child moved with its own transform is measured where it sat; read transforms too if that matters
    if (!(child instanceof HTMLElement) || !child.offsetWidth) continue
    items.push({
      x: child.offsetLeft,
      y: child.offsetTop,
      width: child.offsetWidth,
      height: child.offsetHeight,
    })
  }
  if (!items.length) return { bounds: null, items }
  const x = Math.min(...items.map((r) => r.x))
  const y = Math.min(...items.map((r) => r.y))
  const right = Math.max(...items.map((r) => r.x + r.width))
  const bottom = Math.max(...items.map((r) => r.y + r.height))
  return { bounds: { x, y, width: right - x, height: bottom - y }, items }
}

export interface ZoomPanApi {
  viewport: Viewport
  /** Zoom to a scale around a spot in the container's pixels. Default its center. */
  zoomTo: (zoom: number, point?: Point) => void
  /** Move the content by pixels on screen. */
  panBy: (dx: number, dy: number) => void
  /** Show a box of canvas pixels, centered, with `padding` screen pixels around it. Default 32. */
  fitBounds: (bounds: Rect, padding?: number) => void
  /** Show all the content. Back to 100% at the origin when there is none. */
  fit: () => void
  /** Turn a pointer position on the page into canvas pixels. */
  toWorld: (clientX: number, clientY: number) => Point
}

const ZoomPanContext = React.createContext<ZoomPanApi | null>(null)

/** The viewport and the moves of the nearest `ZoomPan`, for anything rendered inside it. */
function useZoomPan() {
  const context = React.useContext(ZoomPanContext)
  if (!context) throw new Error('useZoomPan must be used inside <ZoomPan>')
  return context
}

/** A target the keyboard types into, where the canvas keys must stay out of the way. */
const typing = (target: EventTarget) =>
  target instanceof HTMLElement &&
  (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))

const ZOOM_STEP = 1.2
const PAN_STEP = 50

export interface ZoomPanProps extends React.ComponentProps<'div'> {
  /** Controlled viewport. */
  viewport?: Viewport
  /** Where to start when the component owns the viewport. Default `{ x: 0, y: 0, zoom: 1 }`. */
  defaultViewport?: Viewport
  /** Every change, including the ones during a gesture. */
  onViewportChange?: (viewport: Viewport) => void
  /** Smallest scale. Default 0.25. */
  minZoom?: number
  /** Largest scale. Default 4. */
  maxZoom?: number
  /** Show the + / − / fit / 100% buttons. Default true. */
  controls?: boolean
  /** Show a small map of the content and of what is on screen. Drag in it to move. */
  minimap?: boolean
  /** Words to use instead of the English ones. A `LabelsProvider` sets them for the whole app. */
  labels?: Partial<ZoomPanLabels>
}

/**
 * A canvas bigger than its box. Drag empty space to move it (or hold space, or use the middle
 * button, to drag from anywhere), ctrl or ⌘ and the wheel or a pinch to zoom toward the pointer,
 * and two fingers on a trackpad to scroll it. Focused, + and − zoom, 0 goes back to 100% and the
 * arrow keys move it. Children are laid out in canvas pixels; position them with `absolute`.
 */
function ZoomPan({
  viewport: viewportProp,
  defaultViewport = { x: 0, y: 0, zoom: 1 },
  onViewportChange,
  minZoom = 0.25,
  maxZoom = 4,
  controls = true,
  minimap = false,
  labels: labelsProp,
  className,
  style,
  children,
  onPointerDown,
  onKeyDown,
  onKeyUp,
  ...props
}: ZoomPanProps) {
  const labels = useLabels('zoom-pan', defaultZoomPanLabels, labelsProp)
  const [own, setOwn] = React.useState(defaultViewport)
  const view = viewportProp ?? own
  const rootRef = React.useRef<HTMLDivElement>(null)
  const layerRef = React.useRef<HTMLDivElement>(null)
  // Events can come faster than renders, so gestures build on the last viewport they set.
  const viewRef = React.useRef(view)
  const pointers = React.useRef(new Map<number, Point>())
  const spaceRef = React.useRef(false)
  const [panning, setPanning] = React.useState(false)

  React.useEffect(() => {
    viewRef.current = view
  }, [view])

  const set = React.useCallback(
    (next: Viewport) => {
      viewRef.current = next
      if (viewportProp === undefined) setOwn(next)
      onViewportChange?.(next)
    },
    [viewportProp, onViewportChange],
  )

  const api = React.useMemo<ZoomPanApi>(() => {
    const center = (): Point => {
      const root = rootRef.current
      return { x: (root?.clientWidth ?? 0) / 2, y: (root?.clientHeight ?? 0) / 2 }
    }
    const fitBounds = (bounds: Rect, padding = 32) => {
      const root = rootRef.current
      if (!root) return
      set(
        fitView(
          bounds,
          { width: root.clientWidth, height: root.clientHeight },
          padding,
          minZoom,
          maxZoom,
        ),
      )
    }
    return {
      viewport: view,
      zoomTo: (zoom, point = center()) =>
        set(zoomAt(viewRef.current, zoom, point, minZoom, maxZoom)),
      panBy: (dx, dy) => {
        const current = viewRef.current
        set({ ...current, x: current.x + dx, y: current.y + dy })
      },
      fitBounds,
      fit: () => {
        const { bounds } = measureContent(layerRef.current)
        if (bounds) fitBounds(bounds)
        else set({ x: 0, y: 0, zoom: clamp(1, minZoom, maxZoom) })
      },
      toWorld: (clientX, clientY) => {
        const box = rootRef.current?.getBoundingClientRect()
        const current = viewRef.current
        return {
          x: (clientX - (box?.left ?? 0) - current.x) / current.zoom,
          y: (clientY - (box?.top ?? 0) - current.y) / current.zoom,
        }
      },
    }
  }, [view, set, minZoom, maxZoom])

  // React's wheel listener is passive, and the page must not scroll or zoom under the canvas.
  React.useEffect(() => {
    const root = rootRef.current
    if (!root) return
    const wheel = (event: WheelEvent) => {
      event.preventDefault()
      const box = root.getBoundingClientRect()
      const scale = event.deltaMode === 1 ? 16 : 1
      const current = viewRef.current
      if (event.ctrlKey || event.metaKey) {
        // A trackpad pinch arrives as a ctrl wheel with small steps; a mouse notch is capped.
        const delta = clamp(event.deltaY * scale, -30, 30)
        const point = { x: event.clientX - box.left, y: event.clientY - box.top }
        set(zoomAt(current, current.zoom * Math.exp(-delta * 0.01), point, minZoom, maxZoom))
      } else {
        set({
          ...current,
          x: current.x - event.deltaX * scale,
          y: current.y - event.deltaY * scale,
        })
      }
    }
    root.addEventListener('wheel', wheel, { passive: false })
    return () => root.removeEventListener('wheel', wheel)
  }, [set, minZoom, maxZoom])

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    onPointerDown?.(event)
    if (event.defaultPrevented) return
    const empty = event.target === event.currentTarget || event.target === layerRef.current
    const touch = event.pointerType === 'touch'
    // A second finger turns any touch into a pinch, even one that began on a child.
    if (!(empty || spaceRef.current || event.button === 1 || (touch && pointers.current.size)))
      return
    if (event.button === 1) event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY })
    setPanning(true)
  }

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const previous = pointers.current.get(event.pointerId)
    if (!previous) return
    const other = [...pointers.current.entries()].find(([id]) => id !== event.pointerId)?.[1]
    const current = viewRef.current
    const next = { x: event.clientX, y: event.clientY }
    pointers.current.set(event.pointerId, next)
    if (!other) {
      set({ ...current, x: current.x + next.x - previous.x, y: current.y + next.y - previous.y })
      return
    }
    // Pinch: zoom by how much the two fingers spread, around their midpoint, and follow it.
    const box = event.currentTarget.getBoundingClientRect()
    const before = {
      x: (previous.x + other.x) / 2 - box.left,
      y: (previous.y + other.y) / 2 - box.top,
    }
    const after = { x: (next.x + other.x) / 2 - box.left, y: (next.y + other.y) / 2 - box.top }
    const spread =
      Math.hypot(next.x - other.x, next.y - other.y) /
      (Math.hypot(previous.x - other.x, previous.y - other.y) || 1)
    const zoomed = zoomAt(current, current.zoom * spread, before, minZoom, maxZoom)
    set({ ...zoomed, x: zoomed.x + after.x - before.x, y: zoomed.y + after.y - before.y })
  }

  const handlePointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    pointers.current.delete(event.pointerId)
    if (!pointers.current.size) setPanning(false)
  }

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event)
    if (event.defaultPrevented || typing(event.target) || event.altKey) return
    const { key } = event
    const current = viewRef.current
    if (key === ' ' && event.target === event.currentTarget) spaceRef.current = true
    else if (key === '+' || key === '=') api.zoomTo(current.zoom * ZOOM_STEP)
    else if (key === '-' || key === '_') api.zoomTo(current.zoom / ZOOM_STEP)
    else if (key === '0') api.zoomTo(1)
    else if (key === 'ArrowLeft') api.panBy(PAN_STEP, 0)
    else if (key === 'ArrowRight') api.panBy(-PAN_STEP, 0)
    else if (key === 'ArrowUp') api.panBy(0, PAN_STEP)
    else if (key === 'ArrowDown') api.panBy(0, -PAN_STEP)
    else return
    event.preventDefault()
  }

  const handleKeyUp = (event: React.KeyboardEvent<HTMLDivElement>) => {
    onKeyUp?.(event)
    if (event.key === ' ') spaceRef.current = false
  }

  return (
    <ZoomPanContext.Provider value={api}>
      {/* biome-ignore lint/a11y/useSemanticElements: a fieldset would bring its own box model */}
      <div
        ref={rootRef}
        data-slot="zoom-pan"
        role="group"
        aria-label={labels.canvas}
        aria-keyshortcuts="+ - 0 ArrowUp ArrowDown ArrowLeft ArrowRight"
        // biome-ignore lint/a11y/noNoninteractiveTabindex: the canvas takes focus so its keys can zoom and move it
        tabIndex={0}
        data-panning={panning ? '' : undefined}
        {...props}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onKeyDown={handleKeyDown}
        onKeyUp={handleKeyUp}
        className={cn(
          'relative h-96 touch-none select-none overflow-hidden rounded-lg border bg-background outline-none',
          'focus-visible:ring-[3px] focus-visible:ring-ring/50 data-[panning]:cursor-grabbing',
          // A dot grid that moves and scales with the content, so a pan over empty space shows.
          'bg-[radial-gradient(var(--border)_1px,transparent_1px)]',
          className,
        )}
        style={{
          backgroundSize: `${20 * view.zoom}px ${20 * view.zoom}px`,
          backgroundPosition: `${view.x}px ${view.y}px`,
          ...style,
        }}
      >
        <div
          ref={layerRef}
          data-slot="zoom-pan-content"
          className="absolute top-0 left-0 origin-top-left"
          style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.zoom})` }}
        >
          {children}
        </div>
        {controls ? <ZoomPanControls labels={labels} minZoom={minZoom} maxZoom={maxZoom} /> : null}
        {minimap ? <ZoomPanMinimap layerRef={layerRef} rootRef={rootRef} /> : null}
      </div>
    </ZoomPanContext.Provider>
  )
}

function ZoomPanControls({
  labels,
  minZoom,
  maxZoom,
}: {
  labels: ZoomPanLabels
  minZoom: number
  maxZoom: number
}) {
  const { viewport, zoomTo, fit } = useZoomPan()
  const percent = `${Math.round(viewport.zoom * 100)}%`
  return (
    // biome-ignore lint/a11y/useSemanticElements: a fieldset would bring its own box model
    <div
      data-slot="zoom-pan-controls"
      role="group"
      aria-label={labels.controls}
      className="absolute bottom-2 left-2 flex items-center gap-0.5 rounded-lg border bg-background/90 p-0.5 shadow-sm backdrop-blur"
    >
      <Button
        variant="ghost"
        size="icon"
        className="size-8"
        aria-label={labels.zoomOut}
        disabled={viewport.zoom <= minZoom}
        onClick={() => zoomTo(viewport.zoom / ZOOM_STEP)}
      >
        <ZoomOutIcon />
      </Button>
      <Button
        variant="ghost"
        size="sm"
        className="w-14 px-0 font-mono tabular-nums"
        aria-label={`${labels.reset} (${percent})`}
        onClick={() => zoomTo(1)}
      >
        {percent}
      </Button>
      <Button
        variant="ghost"
        size="icon"
        className="size-8"
        aria-label={labels.zoomIn}
        disabled={viewport.zoom >= maxZoom}
        onClick={() => zoomTo(viewport.zoom * ZOOM_STEP)}
      >
        <ZoomInIcon />
      </Button>
      <Button variant="ghost" size="icon" className="size-8" aria-label={labels.fit} onClick={fit}>
        <MaximizeIcon />
      </Button>
    </div>
  )
}

const MAP_WIDTH = 160
const MAP_HEIGHT = 112

/**
 * The content in small, with a frame for what is on screen. Pressing or dragging in it centers
 * the canvas there. Pointer only and hidden from screen readers: the arrow keys do the same job.
 */
function ZoomPanMinimap({
  layerRef,
  rootRef,
}: {
  layerRef: React.RefObject<HTMLDivElement | null>
  rootRef: React.RefObject<HTMLDivElement | null>
}) {
  const { viewport, panBy } = useZoomPan()
  const [content, setContent] = React.useState<ReturnType<typeof measureContent>>({
    bounds: null,
    items: [],
  })
  const [size, setSize] = React.useState({ width: 0, height: 0 })

  // Children move by changing their style, so watching styles and the child list catches it.
  React.useEffect(() => {
    const layer = layerRef.current
    const root = rootRef.current
    if (!layer || !root) return
    const update = () => {
      setContent(measureContent(layer))
      setSize({ width: root.clientWidth, height: root.clientHeight })
    }
    update()
    const mutations = new MutationObserver(update)
    mutations.observe(layer, { subtree: true, childList: true, attributeFilter: ['style'] })
    const resize = new ResizeObserver(update)
    resize.observe(root)
    return () => {
      mutations.disconnect()
      resize.disconnect()
    }
  }, [layerRef, rootRef])

  // What is on screen, in canvas pixels.
  const screen = {
    x: -viewport.x / viewport.zoom,
    y: -viewport.y / viewport.zoom,
    width: size.width / viewport.zoom,
    height: size.height / viewport.zoom,
  }
  const all = content.bounds ? [content.bounds, screen] : [screen]
  const left = Math.min(...all.map((r) => r.x))
  const top = Math.min(...all.map((r) => r.y))
  const width = Math.max(...all.map((r) => r.x + r.width)) - left || 1
  const height = Math.max(...all.map((r) => r.y + r.height)) - top || 1
  const scale = Math.min(MAP_WIDTH / width, MAP_HEIGHT / height)

  const center = (event: React.PointerEvent<SVGSVGElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    // The map is drawn centered by preserveAspectRatio, so measure from its middle.
    const worldX = left + width / 2 + (event.clientX - box.left - box.width / 2) / scale
    const worldY = top + height / 2 + (event.clientY - box.top - box.height / 2) / scale
    panBy(
      (screen.x + screen.width / 2 - worldX) * viewport.zoom,
      (screen.y + screen.height / 2 - worldY) * viewport.zoom,
    )
  }

  return (
    <svg
      data-slot="zoom-pan-minimap"
      aria-hidden="true"
      width={MAP_WIDTH}
      height={MAP_HEIGHT}
      viewBox={`${left} ${top} ${width} ${height}`}
      className="absolute right-2 bottom-2 cursor-pointer rounded-md border bg-background/90 shadow-sm backdrop-blur"
      onPointerDown={(event) => {
        event.stopPropagation()
        event.currentTarget.setPointerCapture(event.pointerId)
        center(event)
      }}
      onPointerMove={(event) => {
        if (event.currentTarget.hasPointerCapture(event.pointerId)) center(event)
      }}
    >
      {content.items.map((item, i) => (
        <rect
          // biome-ignore lint/suspicious/noArrayIndexKey: boxes have no identity beyond their order
          key={i}
          x={item.x}
          y={item.y}
          width={item.width}
          height={item.height}
          rx={4 / scale}
          className="fill-muted-foreground/30"
        />
      ))}
      <rect
        x={screen.x}
        y={screen.y}
        width={screen.width}
        height={screen.height}
        fill="none"
        strokeWidth={1.5 / scale}
        className="stroke-primary"
      />
    </svg>
  )
}

export { fitView, useZoomPan, ZoomPan, zoomAt }
