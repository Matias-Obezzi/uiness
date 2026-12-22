'use client'

import { type SortableChange, useSortable } from '@uiness/dnd'
import { ImagePlusIcon, RotateCcwIcon, StarIcon, XIcon } from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { Dropzone, type DropzoneRejection } from '@/components/ui/dropzone'
import { cn } from '@/lib/utils'

export interface GalleryPhoto {
  id: string
  name: string
  /** What the thumbnail shows: a URL, or an object URL for a picked file. */
  src: string
  file?: File
  status: 'uploading' | 'done' | 'error'
  /** 0 to 1. */
  progress: number
  error?: string
}

export interface GalleryUploadContext {
  /** Aborted when the photo is removed. Pass it to fetch or XHR. */
  signal: AbortSignal
  /** Report progress from 0 to 1. */
  onProgress: (progress: number) => void
}

/**
 * Sends one photo. Report progress through `onProgress` and resolve when done, or return an async
 * iterable that yields progress from 0 to 1. Throw to mark the photo failed with your message.
 */
export type GalleryUploadFn = (
  file: File,
  context: GalleryUploadContext,
) => Promise<unknown> | AsyncIterable<number>

export interface FileUpload04Labels {
  add: string
  /** `{count}` and `{max}` are replaced. */
  count: string
  cover: string
  coverHint: string
  makeCover: string
  remove: string
  retry: string
  failed: string
  /** What a screen reader calls a tile. */
  photo: string
  /** Read when a photo becomes the cover. `{name}` is replaced. */
  coverSet: string
  empty: string
}

export interface FileUpload04Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  title?: React.ReactNode
  description?: React.ReactNode | null
  /** Photos there from the start. The first one is the cover. */
  defaultPhotos?: { name: string; src: string }[]
  /** Most photos in the gallery. Default 12. */
  maxPhotos?: number
  /** Largest file in bytes. Default 10 MB. */
  maxSize?: number
  /** Sends a photo for real. Without it uploads are simulated, which is handy for previews. */
  upload?: GalleryUploadFn
  /** Called with the photos in order, the cover first, after every add, remove and move. */
  onPhotosChange?: (photos: GalleryPhoto[]) => void
  labels?: Partial<FileUpload04Labels>
}

const MB = 1024 * 1024
const COLUMNS = 3

const defaultLabels: FileUpload04Labels = {
  add: 'Add photos',
  count: '{count} of {max} photos',
  cover: 'Cover',
  coverHint: 'The cover is the first thing people see. Drag photos to change their order.',
  makeCover: 'Make cover',
  remove: 'Remove',
  retry: 'Retry',
  failed: 'Upload failed.',
  photo: 'photo',
  coverSet: '{name} is the cover now.',
  empty: 'Add a photo to choose a cover.',
}

const defaultSeeds = [1, 2, 3, 4, 5].map((n) => ({
  name: `gallery-${n}.png`,
  src: `/img/gallery-${n}.png`,
}))

const isAsyncIterable = (value: unknown): value is AsyncIterable<number> =>
  value != null && typeof (value as AsyncIterable<number>)[Symbol.asyncIterator] === 'function'

function simulate({ signal, onProgress }: GalleryUploadContext) {
  return new Promise<void>((resolve, reject) => {
    let progress = 0
    const id = setInterval(() => {
      progress = Math.min(1, progress + 0.07 * (0.5 + Math.random()))
      onProgress(progress)
      if (progress >= 1) {
        clearInterval(id)
        resolve()
      }
    }, 140)
    signal.addEventListener('abort', () => {
      clearInterval(id)
      reject(signal.reason)
    })
  })
}

let counter = 0
const nextId = () => `photo-${++counter}`

/**
 * A photo gallery for a listing or a post: drop or pick images, watch each one upload on its own
 * tile, drag tiles (or use space and the arrows) to set the order, and pick the cover, which is
 * always the first photo and shows large beside the grid. Simulated until you pass `upload`.
 */
function FileUpload04({
  title = 'Listing photos',
  description = 'JPEG, PNG or WebP, up to 10 MB each. Bright, wide shots work best.',
  defaultPhotos = defaultSeeds,
  maxPhotos = 12,
  maxSize = 10 * MB,
  upload,
  onPhotosChange,
  labels: labelsProp,
  className,
  ...props
}: FileUpload04Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const headingId = React.useId()
  const [photos, setPhotos] = React.useState<GalleryPhoto[]>(() =>
    defaultPhotos.map((seed) => ({ ...seed, id: nextId(), status: 'done', progress: 1 })),
  )
  const [message, setMessage] = React.useState('')
  const controllers = React.useRef(new Map<string, AbortController>())
  const urls = React.useRef(new Set<string>())
  const uploadRef = React.useRef(upload)
  React.useLayoutEffect(() => {
    uploadRef.current = upload
  })
  React.useEffect(() => {
    const running = controllers.current
    const made = urls.current
    return () => {
      for (const controller of running.values()) controller.abort()
      for (const url of made) URL.revokeObjectURL(url)
    }
  }, [])

  const commit = (next: GalleryPhoto[]) => {
    setPhotos(next)
    onPhotosChange?.(next)
  }

  const patch = React.useCallback((id: string, next: Partial<GalleryPhoto>) => {
    setPhotos((list) => list.map((p) => (p.id === id ? { ...p, ...next } : p)))
  }, [])

  const start = async (photo: GalleryPhoto) => {
    if (!photo.file) return
    const controller = new AbortController()
    controllers.current.set(photo.id, controller)
    const { signal } = controller
    patch(photo.id, { status: 'uploading', progress: 0, error: undefined })
    const onProgress = (p: number) => {
      if (!signal.aborted) patch(photo.id, { progress: Math.max(0, Math.min(1, p)) })
    }
    try {
      const send = uploadRef.current
      if (send) {
        const result = send(photo.file, { signal, onProgress })
        if (isAsyncIterable(result)) {
          for await (const p of result) {
            if (signal.aborted) break
            onProgress(p)
          }
        } else {
          await result
        }
      } else {
        await simulate({ signal, onProgress })
      }
      if (signal.aborted) return
      patch(photo.id, { status: 'done', progress: 1 })
    } catch (err) {
      if (signal.aborted) return
      const error = err instanceof Error && err.message ? err.message : labels.failed
      patch(photo.id, { status: 'error', error })
      setMessage(`${photo.name}: ${error}`)
    } finally {
      if (controllers.current.get(photo.id) === controller) controllers.current.delete(photo.id)
    }
  }

  const add = (files: File[]) => {
    const room = Math.max(0, maxPhotos - photos.length)
    const fresh = files.slice(0, room).map<GalleryPhoto>((file) => {
      const src = URL.createObjectURL(file)
      urls.current.add(src)
      return { id: nextId(), name: file.name, src, file, status: 'uploading', progress: 0 }
    })
    if (!fresh.length) return
    commit([...photos, ...fresh])
    for (const photo of fresh) void start(photo)
  }

  const reject = (rejections: DropzoneRejection[]) =>
    setMessage(rejections.map((r) => r.message).join(' '))

  const remove = (photo: GalleryPhoto) => {
    controllers.current.get(photo.id)?.abort()
    controllers.current.delete(photo.id)
    if (urls.current.delete(photo.src)) URL.revokeObjectURL(photo.src)
    commit(photos.filter((p) => p.id !== photo.id))
  }

  const makeCover = (photo: GalleryPhoto) => {
    commit([photo, ...photos.filter((p) => p.id !== photo.id)])
    setMessage(labels.coverSet.replace('{name}', photo.name))
  }

  const byId = new Map(photos.map((p) => [p.id, p]))
  const sortable = useSortable({
    items: photos.map((p) => p.id),
    onReorder: (ids: string[], _change: SortableChange) =>
      commit(ids.flatMap((id) => byId.get(id) ?? [])),
    axis: 'both',
    columns: COLUMNS,
    roleDescription: labels.photo,
  })
  // shortcut: @uiness/dnd memoizes `items` on drag state only, so an add, remove or cover pick made
  // while idle would render stale; its order is used only mid drag. Drop this once dnd follows `items`.
  const order = sortable.isDragging ? sortable.items : photos.map((p) => p.id)
  const cover = photos[0]
  const full = photos.length >= maxPhotos

  return (
    <section
      data-slot="block-file-upload-04"
      aria-labelledby={headingId}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto max-w-5xl px-4 py-12 @md:px-6 @3xl:py-16">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
          <div>
            <h2 id={headingId} className="text-subheading">
              {title}
            </h2>
            {description != null && (
              <p className="mt-1 text-muted-foreground text-sm">{description}</p>
            )}
          </div>
          <p className="text-muted-foreground text-sm tabular-nums">
            {labels.count
              .replace('{count}', String(photos.length))
              .replace('{max}', String(maxPhotos))}
          </p>
        </div>

        <div className="grid gap-6 @3xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
          <figure className="flex flex-col gap-3">
            <div className="relative aspect-[4/3] overflow-hidden rounded-3xl border bg-muted">
              {cover ? (
                <img
                  key={cover.id}
                  src={cover.src}
                  alt={cover.name}
                  className="size-full object-cover duration-(--duration-slow,300ms) animate-in fade-in-0 zoom-in-105 motion-reduce:animate-none"
                />
              ) : (
                <p className="flex size-full items-center justify-center p-6 text-center text-muted-foreground text-sm">
                  {labels.empty}
                </p>
              )}
              {cover && (
                <span className="absolute top-3 left-3 inline-flex items-center gap-1 rounded-full bg-background/90 px-2.5 py-1 font-medium text-xs shadow-sm backdrop-blur">
                  <StarIcon aria-hidden className="size-3.5 fill-amber-400 text-amber-500" />
                  {labels.cover}
                </span>
              )}
            </div>
            <figcaption className="text-muted-foreground text-sm">{labels.coverHint}</figcaption>
          </figure>

          <div>
            <div
              {...sortable.getListProps()}
              className="grid gap-3"
              style={{ gridTemplateColumns: `repeat(${COLUMNS}, minmax(0, 1fr))` }}
            >
              {order.map((id, index) => {
                const photo = byId.get(id)
                if (!photo) return null
                const { style: handleStyle, tabIndex, ...handle } = sortable.getHandleProps(id)
                return (
                  <div
                    key={id}
                    {...sortable.getItemProps(id)}
                    className="group/tile relative aspect-square overflow-hidden rounded-xl border bg-muted data-[dragging]:opacity-40"
                  >
                    {/* biome-ignore lint/a11y/useSemanticElements: the drag handle props bring the role and the focus; a button would swallow the drag */}
                    <div
                      role="button"
                      tabIndex={tabIndex}
                      {...handle}
                      style={handleStyle}
                      aria-label={`${index + 1}. ${photo.name}${index === 0 ? `, ${labels.cover}` : ''}`}
                      className="absolute inset-0 cursor-grab outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-inset data-[dragging]:cursor-grabbing"
                    >
                      <img
                        src={photo.src}
                        alt=""
                        draggable={false}
                        className="size-full object-cover"
                      />
                    </div>
                    <span
                      aria-hidden
                      className="pointer-events-none absolute top-1.5 left-1.5 flex h-5 min-w-5 items-center justify-center gap-0.5 rounded-full bg-background/90 px-1.5 font-medium text-[11px] tabular-nums shadow-sm"
                    >
                      {index === 0 ? (
                        <StarIcon className="size-3 fill-amber-400 text-amber-500" />
                      ) : (
                        index + 1
                      )}
                    </span>
                    <div className="absolute top-1 right-1 flex gap-1 opacity-100 transition-opacity @3xl:opacity-0 @3xl:group-focus-within/tile:opacity-100 @3xl:group-hover/tile:opacity-100 pointer-coarse:opacity-100">
                      {index > 0 && photo.status === 'done' && (
                        <TileButton
                          label={`${labels.makeCover}: ${photo.name}`}
                          onClick={() => makeCover(photo)}
                        >
                          <StarIcon />
                        </TileButton>
                      )}
                      <TileButton
                        label={`${labels.remove} ${photo.name}`}
                        onClick={() => remove(photo)}
                      >
                        <XIcon />
                      </TileButton>
                    </div>
                    {photo.status !== 'done' && (
                      <TileProgress
                        photo={photo}
                        retry={labels.retry}
                        onRetry={() => void start(photo)}
                      />
                    )}
                  </div>
                )
              })}
              {!full && (
                <Dropzone
                  multiple
                  accept="image/png,image/jpeg,image/webp"
                  maxSize={maxSize}
                  maxFiles={maxPhotos - photos.length}
                  preview={false}
                  magnetic={false}
                  onFiles={add}
                  onRejected={reject}
                  aria-label={labels.add}
                  className="aspect-square gap-1 rounded-xl p-2 text-muted-foreground [&_[data-slot=dropzone-hint]]:sr-only"
                >
                  <ImagePlusIcon aria-hidden className="size-6" />
                  <span className="font-medium text-xs">{labels.add}</span>
                </Dropzone>
              )}
            </div>
            <div
              {...sortable.getOverlayProps()}
              className="overflow-hidden rounded-xl shadow-xl ring-2 ring-ring"
            >
              {sortable.activeId && sortable.mode === 'pointer' ? (
                <img
                  src={byId.get(sortable.activeId)?.src}
                  alt=""
                  className="size-full object-cover"
                />
              ) : null}
            </div>
            <div {...sortable.getLiveRegionProps()}>{sortable.announcement}</div>
          </div>
        </div>
        <p role="status" aria-live="polite" className="mt-4 min-h-5 text-muted-foreground text-sm">
          {message}
        </p>
      </div>
    </section>
  )
}

function TileButton({ label, ...props }: { label: string } & React.ComponentProps<typeof Button>) {
  return (
    <Button
      variant="secondary"
      size="icon"
      aria-label={label}
      className="size-7 rounded-full bg-background/90 shadow-sm backdrop-blur hover:bg-background [&_svg]:size-3.5"
      {...props}
    />
  )
}

function TileProgress({
  photo,
  retry,
  onRetry,
}: {
  photo: GalleryPhoto
  retry: string
  onRetry: () => void
}) {
  const percent = Math.round(photo.progress * 100)
  const c = 2 * Math.PI * 16
  if (photo.status === 'error') {
    return (
      <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-1 bg-destructive/90 p-1.5 pl-2 text-white text-xs">
        <span className="truncate" title={photo.error}>
          {photo.error}
        </span>
        <Button
          size="icon"
          variant="ghost"
          aria-label={`${retry} ${photo.name}`}
          onClick={onRetry}
          className="size-6 shrink-0 text-white hover:bg-white/20 hover:text-white [&_svg]:size-3.5"
        >
          <RotateCcwIcon />
        </Button>
      </div>
    )
  }
  return (
    <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/40">
      <svg
        role="progressbar"
        aria-label={photo.name}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        viewBox="0 0 40 40"
        className="size-12 -rotate-90"
      >
        <circle cx="20" cy="20" r="16" fill="none" strokeWidth="3.5" className="stroke-white/30" />
        <circle
          cx="20"
          cy="20"
          r="16"
          fill="none"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - photo.progress)}
          className="stroke-white transition-[stroke-dashoffset] duration-(--duration-normal,200ms) motion-reduce:transition-none"
        />
      </svg>
    </div>
  )
}

export { FileUpload04 }
