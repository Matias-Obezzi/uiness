'use client'

import * as React from 'react'
import { Slider } from '@/components/ui/slider'
import { useLabels } from '@/lib/labels'
import { cn } from '@/lib/utils'

export interface ImageCropperLabels {
  /** The crop box's name. */
  area: string
  /** How to work the box from the keyboard. */
  hint: string
  zoom: string
  /** The size of the crop, in pixels of the image. */
  size: (width: number, height: number) => string
}

export const defaultImageCropperLabels: ImageCropperLabels = {
  area: 'Crop area',
  hint: 'Arrow keys move it, Shift and the arrow keys resize it.',
  zoom: 'Zoom',
  size: (width, height) => `${width} by ${height} pixels`,
}

/** A box or a view as fractions of the frame, 0 to 1, so they hold at any displayed size. */
export interface CropBox {
  x: number
  y: number
  width: number
  height: number
}

/** The zoom, and where the image's top left corner sits, as fractions of the frame. */
export interface CropView {
  x: number
  y: number
  zoom: number
}

/** A crop in pixels of the image file. */
export type CropArea = CropBox

export type CropHandle = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw'

const HANDLES: CropHandle[] = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w']
const CURSORS = {
  n: 'ns',
  s: 'ns',
  e: 'ew',
  w: 'ew',
  ne: 'nesw',
  sw: 'nesw',
  nw: 'nwse',
  se: 'nwse',
}
/** The smallest box side, as a fraction of the frame. */
const MIN = 0.05
const MAX_ZOOM = 4
const STEP = 0.01

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

/**
 * The height of a box per unit of width, in frame fractions, for a crop of `aspect` (width over
 * height, in pixels) on an image of `imageAspect`. Undefined when the box is free.
 */
export function boxRatio(aspect: number | undefined, imageAspect: number) {
  return aspect ? imageAspect / aspect : undefined
}

/** The starting box: centered, 80% of the frame, or the largest that fits the ratio. */
export function initialBox(ratio?: number): CropBox {
  let width = 0.8
  let height = ratio ? width * ratio : 0.8
  if (height > 0.8) {
    height = 0.8
    width = height / (ratio ?? 1)
  }
  return { x: (1 - width) / 2, y: (1 - height) / 2, width, height }
}

/** Moves the box, stopping at the edges of the frame. */
export function moveBox(box: CropBox, dx: number, dy: number): CropBox {
  return {
    ...box,
    x: clamp(box.x + dx, 0, 1 - box.width),
    y: clamp(box.y + dy, 0, 1 - box.height),
  }
}

/**
 * Drags one handle of the box by `dx`, `dy`. The opposite side stays put and the box stays in
 * the frame. With a `ratio` the width leads: a corner follows whichever way moved more, and an
 * edge grows the box from the middle of the sides next to it.
 */
export function resizeBox(
  box: CropBox,
  handle: CropHandle,
  dx: number,
  dy: number,
  ratio?: number,
): CropBox {
  const left = box.x
  const top = box.y
  const right = box.x + box.width
  const bottom = box.y + box.height
  const e = handle.includes('e')
  const w = handle.includes('w')
  const n = handle.includes('n')
  const s = handle.includes('s')
  if (!ratio) {
    const l = w ? clamp(left + dx, 0, right - MIN) : left
    const r = e ? clamp(right + dx, left + MIN, 1) : right
    const t = n ? clamp(top + dy, 0, bottom - MIN) : top
    const b = s ? clamp(bottom + dy, top + MIN, 1) : bottom
    return { x: l, y: t, width: r - l, height: b - t }
  }
  const horizontal = e || w
  const vertical = n || s
  const cx = left + box.width / 2
  const cy = top + box.height / 2
  const fromX = box.width + (e ? dx : -dx)
  const fromY = (box.height + (s ? dy : -dy)) / ratio
  let width = !vertical
    ? fromX
    : !horizontal
      ? fromY
      : Math.abs(fromX - box.width) > Math.abs(fromY - box.width)
        ? fromX
        : fromY
  const maxWidth = horizontal ? (e ? 1 - left : right) : 2 * Math.min(cx, 1 - cx)
  const maxHeight = vertical ? (s ? 1 - top : bottom) : 2 * Math.min(cy, 1 - cy)
  width = clamp(width, Math.max(MIN, MIN / ratio), Math.min(maxWidth, maxHeight / ratio))
  const height = width * ratio
  return {
    x: horizontal ? (e ? left : right - width) : cx - width / 2,
    y: vertical ? (s ? top : bottom - height) : cy - height / 2,
    width,
    height,
  }
}

/** Keeps the zoomed image covering the frame, so no empty edge can be cropped. */
export function clampView(view: CropView): CropView {
  const zoom = clamp(view.zoom, 1, MAX_ZOOM)
  return { zoom, x: clamp(view.x, 1 - zoom, 0), y: clamp(view.y, 1 - zoom, 0) }
}

/** Zooms to `zoom` keeping the point at `px`, `py` (frame fractions) where it is. */
export function zoomAt(view: CropView, zoom: number, px: number, py: number): CropView {
  const z = clamp(zoom, 1, MAX_ZOOM)
  return clampView({
    zoom: z,
    x: px - ((px - view.x) * z) / view.zoom,
    y: py - ((py - view.y) * z) / view.zoom,
  })
}

/** The box in whole pixels of an image `natural` in size, seen through `view`. */
export function toNatural(
  box: CropBox,
  view: CropView,
  natural: { width: number; height: number },
): CropArea {
  const x = Math.round(((box.x - view.x) / view.zoom) * natural.width)
  const y = Math.round(((box.y - view.y) / view.zoom) * natural.height)
  return {
    x,
    y,
    width: Math.min(Math.round((box.width / view.zoom) * natural.width), natural.width - x),
    height: Math.min(Math.round((box.height / view.zoom) * natural.height), natural.height - y),
  }
}

/**
 * Draws `area` of an image onto a canvas the size of the crop, new unless one is given. The
 * image must be same origin or loaded with `crossOrigin`, or the canvas cannot be exported.
 */
export function drawCrop(
  image: CanvasImageSource,
  area: CropArea,
  canvas: HTMLCanvasElement = document.createElement('canvas'),
) {
  canvas.width = area.width
  canvas.height = area.height
  canvas
    .getContext('2d')
    ?.drawImage(image, area.x, area.y, area.width, area.height, 0, 0, area.width, area.height)
  return canvas
}

export interface ImageCropperHandle {
  /** The crop as an image file. Default PNG. */
  getCroppedBlob: (type?: string, quality?: number) => Promise<Blob | null>
}

export interface ImageCropperProps extends Omit<React.ComponentProps<'div'>, 'ref'> {
  ref?: React.Ref<ImageCropperHandle>
  src: string
  alt: string
  /** Width over height to keep the crop at, like `1` or `16 / 9`. Free when not set. */
  aspect?: number
  /** `circle` masks the crop round for avatars, and keeps it square unless `aspect` says otherwise. */
  shape?: 'rect' | 'circle'
  /** Called with the crop in pixels of the image when it loads and after each change. */
  onCropComplete?: (area: CropArea) => void
  /** For an image from another origin that sends CORS headers, so the crop can be exported. */
  crossOrigin?: React.ComponentProps<'img'>['crossOrigin']
  labels?: Partial<ImageCropperLabels>
}

type Drag =
  | {
      mode: 'move' | 'pan' | 'resize'
      handle?: CropHandle
      x: number
      y: number
      box: CropBox
      view: CropView
    }
  | { mode: 'pinch'; distance: number; view: CropView; mid: [number, number] }

/**
 * Crop an image with a box you drag and resize from its corners and edges, optionally held to
 * an aspect ratio. Zoom with the wheel, a pinch or the slider; drag the image outside the box
 * to pan it once zoomed. The box takes focus: the arrows move it and Shift with the arrows
 * resizes it. The crop comes out in pixels of the image file, through `onCropComplete` or the
 * `getCroppedBlob` of a ref.
 */
function ImageCropper({
  ref,
  src,
  alt,
  aspect: aspectProp,
  shape = 'rect',
  onCropComplete,
  crossOrigin,
  labels: labelsProp,
  className,
  ...props
}: ImageCropperProps) {
  const labels = useLabels('image-cropper', defaultImageCropperLabels, labelsProp)
  const hintId = React.useId()
  const frameRef = React.useRef<HTMLDivElement>(null)
  const imageRef = React.useRef<HTMLImageElement>(null)
  const [natural, setNatural] = React.useState<{ width: number; height: number } | null>(null)
  const aspect = aspectProp ?? (shape === 'circle' ? 1 : undefined)
  const ratio = natural ? boxRatio(aspect, natural.width / natural.height) : undefined
  // The box remembers the ratio it was drawn for, and starts over when that changes.
  const [held, setHeld] = React.useState<{ box: CropBox; ratio?: number }>(() => ({
    box: initialBox(),
  }))
  const box = held.ratio === ratio ? held.box : initialBox(ratio)
  const setBox = (next: CropBox) => setHeld({ box: next, ratio })
  const [view, setView] = React.useState<CropView>({ x: 0, y: 0, zoom: 1 })
  const [dragging, setDragging] = React.useState(false)
  const drag = React.useRef<Drag | null>(null)
  const pointers = React.useRef(new Map<number, [number, number]>())

  const area = natural ? toNatural(box, view, natural) : null
  const { x: ax, y: ay, width: aw, height: ah } = area ?? { x: 0, y: 0, width: 0, height: 0 }
  // Read through a ref, so a new callback each render does not report the crop again.
  const report = React.useRef(onCropComplete)
  React.useEffect(() => {
    report.current = onCropComplete
  })
  React.useEffect(() => {
    if (aw && ah && !dragging) report.current?.({ x: ax, y: ay, width: aw, height: ah })
  }, [ax, ay, aw, ah, dragging])

  React.useImperativeHandle(
    ref,
    (): ImageCropperHandle => ({
      getCroppedBlob: (type = 'image/png', quality) =>
        new Promise((resolve, reject) => {
          const image = imageRef.current
          if (!image || !aw || !ah) return resolve(null)
          try {
            drawCrop(image, { x: ax, y: ay, width: aw, height: ah }).toBlob(resolve, type, quality)
          } catch (error) {
            reject(error)
          }
        }),
    }),
    [ax, ay, aw, ah],
  )

  // Wheel zoom has to cancel the page scroll, which a passive React listener cannot.
  React.useEffect(() => {
    const frame = frameRef.current
    if (!frame) return
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      const r = frame.getBoundingClientRect()
      const px = (e.clientX - r.left) / r.width
      const py = (e.clientY - r.top) / r.height
      setView((v) => zoomAt(v, v.zoom * Math.exp(-e.deltaY / 500), px, py))
    }
    frame.addEventListener('wheel', onWheel, { passive: false })
    return () => frame.removeEventListener('wheel', onWheel)
  }, [])

  const fraction = (clientX: number, clientY: number): [number, number] => {
    const r = frameRef.current?.getBoundingClientRect()
    return r ? [(clientX - r.left) / (r.width || 1), (clientY - r.top) / (r.height || 1)] : [0, 0]
  }

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture?.(e.pointerId)
    pointers.current.set(e.pointerId, fraction(e.clientX, e.clientY))
    setDragging(true)
    const points = [...pointers.current.values()]
    const [a, b] = points
    if (a && b) {
      drag.current = {
        mode: 'pinch',
        distance: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1,
        view,
        mid: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2],
      }
      return
    }
    const target = e.target as HTMLElement
    const handle = target.dataset.handle as CropHandle | undefined
    const [x, y] = fraction(e.clientX, e.clientY)
    const mode = handle
      ? 'resize'
      : target.closest('[data-slot=image-cropper-box]')
        ? 'move'
        : 'pan'
    drag.current = { mode, handle, x, y, box, view }
  }

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (!d || !pointers.current.has(e.pointerId)) return
    const point = fraction(e.clientX, e.clientY)
    pointers.current.set(e.pointerId, point)
    if (d.mode === 'pinch') {
      const [a, b] = [...pointers.current.values()]
      if (!a || !b) return
      const distance = Math.hypot(a[0] - b[0], a[1] - b[1])
      setView(zoomAt(d.view, (d.view.zoom * distance) / d.distance, d.mid[0], d.mid[1]))
      return
    }
    const dx = point[0] - d.x
    const dy = point[1] - d.y
    if (d.mode === 'move') setBox(moveBox(d.box, dx, dy))
    else if (d.mode === 'resize' && d.handle) setBox(resizeBox(d.box, d.handle, dx, dy, ratio))
    else if (d.mode === 'pan') setView(clampView({ ...d.view, x: d.view.x + dx, y: d.view.y + dy }))
  }

  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    pointers.current.delete(e.pointerId)
    // Lifting one finger of a pinch ends it rather than turning into a pan.
    if (pointers.current.size === 0) {
      drag.current = null
      setDragging(false)
    }
  }

  const onKeyDown = (e: React.KeyboardEvent) => {
    const step = e.key.startsWith('Arrow') ? STEP : 0
    if (!step) return
    e.preventDefault()
    const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0
    const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0
    setBox(e.shiftKey ? resizeBox(box, 'se', dx, dy, ratio) : moveBox(box, dx, dy))
  }

  return (
    <div
      data-slot="image-cropper"
      className={cn('flex w-full flex-col gap-3', className)}
      {...props}
    >
      <div
        ref={frameRef}
        data-slot="image-cropper-frame"
        className={cn(
          'relative touch-none select-none overflow-hidden rounded-lg bg-muted',
          view.zoom > 1 && 'cursor-grab active:cursor-grabbing',
        )}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        <img
          ref={imageRef}
          src={src}
          alt={alt}
          crossOrigin={crossOrigin}
          draggable={false}
          onLoad={(e) =>
            setNatural({
              width: e.currentTarget.naturalWidth,
              height: e.currentTarget.naturalHeight,
            })
          }
          className="block h-auto w-full origin-top-left"
          style={{
            transform: `translate(${view.x * 100}%, ${view.y * 100}%) scale(${view.zoom})`,
          }}
        />
        {natural && (
          // biome-ignore lint/a11y/useSemanticElements: no element is a movable box; a group names it
          <div
            role="group"
            // biome-ignore lint/a11y/noNoninteractiveTabindex: the box takes focus so the arrows can move it
            tabIndex={0}
            data-slot="image-cropper-box"
            aria-label={labels.area}
            aria-describedby={hintId}
            onKeyDown={onKeyDown}
            // The shadow dims everything outside the box; the frame clips it.
            className={cn(
              'absolute cursor-move shadow-[0_0_0_100vmax_rgb(0_0_0/0.55)] outline-none ring-1 ring-white/80 focus-visible:ring-[3px] focus-visible:ring-ring',
              shape === 'circle' && 'rounded-full',
            )}
            style={{
              left: `${box.x * 100}%`,
              top: `${box.y * 100}%`,
              width: `${box.width * 100}%`,
              height: `${box.height * 100}%`,
            }}
          >
            {dragging && (
              <div
                aria-hidden="true"
                className={cn(
                  'pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgb(255_255_255/0.4)_1px,transparent_1px),linear-gradient(to_bottom,rgb(255_255_255/0.4)_1px,transparent_1px)] bg-size-[calc(100%/3)_calc(100%/3)]',
                  shape === 'circle' && 'rounded-full',
                )}
              />
            )}
            {HANDLES.map((h) => (
              <span
                key={h}
                aria-hidden="true"
                data-handle={h}
                className="pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))] absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border border-black/20 bg-white shadow"
                style={{
                  left: h.includes('w') ? '0%' : h.includes('e') ? '100%' : '50%',
                  top: h.includes('n') ? '0%' : h.includes('s') ? '100%' : '50%',
                  cursor: `${CURSORS[h]}-resize`,
                }}
              />
            ))}
          </div>
        )}
        <span id={hintId} className="sr-only">
          {labels.hint}
        </span>
      </div>
      <div className="flex items-center gap-3">
        <span className="shrink-0 text-muted-foreground text-sm">{labels.zoom}</span>
        <Slider
          aria-label={labels.zoom}
          min={1}
          max={MAX_ZOOM}
          step={0.01}
          value={[view.zoom]}
          onValueChange={([z]) =>
            setView((v) => zoomAt(v, z ?? 1, box.x + box.width / 2, box.y + box.height / 2))
          }
        />
        <span aria-live="polite" className="shrink-0 text-muted-foreground text-xs tabular-nums">
          <span aria-hidden="true">
            {aw}×{ah}
          </span>
          <span className="sr-only">{labels.size(aw, ah)}</span>
        </span>
      </div>
    </div>
  )
}

export { ImageCropper }
