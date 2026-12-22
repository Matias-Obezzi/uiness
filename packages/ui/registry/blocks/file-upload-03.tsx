'use client'

import {
  ArrowUpIcon,
  ChevronDownIcon,
  CircleAlertIcon,
  CircleCheckIcon,
  FileIcon,
  FileImageIcon,
  FileSpreadsheetIcon,
  FileTextIcon,
  FileVideoIcon,
  PauseIcon,
  PlayIcon,
  RotateCcwIcon,
  UploadIcon,
  XIcon,
} from 'lucide-react'
import * as React from 'react'
import { createPortal } from 'react-dom'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export type QueueStatus = 'uploading' | 'paused' | 'done' | 'error' | 'canceled'

export interface QueueItem {
  id: string
  name: string
  /** Bytes. */
  size: number
  type: string
  file?: File
  status: QueueStatus
  /** 0 to 1. */
  progress: number
  /** Seconds left, guessed from the speed so far. */
  eta?: number
  error?: string
}

export interface QueueUploadContext {
  /** Aborted on pause, cancel and unmount. Pass it to fetch or XHR. */
  signal: AbortSignal
  /** Report progress from 0 to 1. */
  onProgress: (progress: number) => void
  /** How much was already sent, from 0 to 1, when this call resumes a paused upload. */
  from: number
}

/**
 * Sends one file. Report progress through `onProgress` and resolve when done, or return an async
 * iterable that yields progress from 0 to 1. Throw to mark the file failed with your message.
 * Pausing aborts the signal; resuming calls this again with `from`, so a resumable upload can
 * carry on where it stopped and any other can start over.
 */
export type QueueUploadFn = (
  file: File,
  context: QueueUploadContext,
) => Promise<unknown> | AsyncIterable<number>

/** A file already in the folder. */
export interface FolderFile {
  name: string
  size: number
  type?: string
}

export interface FileUpload03Labels {
  upload: string
  hint: string
  /** Big words on the overlay while files are dragged over the window. `{folder}` is replaced. */
  dropTo: string
  dragging: (count: number) => string
  uploading: (count: number) => string
  stopped: (count: number) => string
  complete: (count: number) => string
  /** `{time}` is replaced with something like `12 sec`. */
  left: string
  seconds: (n: number) => string
  minutes: (n: number) => string
  paused: string
  canceled: string
  failed: string
  pause: string
  resume: string
  cancel: string
  retry: string
  collapse: string
  expand: string
  close: string
  cancelAll: string
  added: (count: number) => string
  done: string
}

export interface FileUpload03Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  /** The folder name, in the heading and on the drop overlay. */
  title?: string
  /** What is already in the folder. */
  defaultFiles?: FolderFile[]
  /** Files that start in the queue, mid upload, for previews. */
  defaultQueue?: (FolderFile & { status?: QueueStatus; progress?: number; error?: string })[]
  /** Sends a file for real. Without it uploads are simulated, which is handy for previews. */
  upload?: QueueUploadFn
  /** Called each time a file finishes. */
  onUploaded?: (item: QueueItem) => void
  labels?: Partial<FileUpload03Labels>
}

const MB = 1024 * 1024
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

const defaultLabels: FileUpload03Labels = {
  upload: 'Upload',
  hint: 'Drop files anywhere on this page to upload them here.',
  dropTo: 'Drop to upload to {folder}',
  dragging: (count) => plural(count, 'file', 'files'),
  uploading: (count) => `Uploading ${plural(count, 'item', 'items')}`,
  stopped: (count) => `${plural(count, 'upload', 'uploads')} stopped`,
  complete: (count) => `${plural(count, 'upload', 'uploads')} complete`,
  left: '{time} left',
  seconds: (n) => `${n} sec`,
  minutes: (n) => `${n} min`,
  paused: 'Paused',
  canceled: 'Canceled',
  failed: 'Upload failed.',
  pause: 'Pause',
  resume: 'Resume',
  cancel: 'Cancel',
  retry: 'Retry',
  collapse: 'Collapse uploads',
  expand: 'Expand uploads',
  close: 'Close',
  cancelAll: 'Cancel all uploads',
  added: (count) => `${plural(count, 'file', 'files')} added to the queue.`,
  done: 'uploaded',
}

const defaultFolder: FolderFile[] = [
  { name: 'Roadmap 2027.pdf', size: 1.8 * MB, type: 'application/pdf' },
  { name: 'Offsite.jpg', size: 6.4 * MB, type: 'image/jpeg' },
  { name: 'Budget.xlsx', size: 420 * 1024, type: 'text/csv' },
  { name: 'Kickoff.mp4', size: 230 * MB, type: 'video/mp4' },
  { name: 'Notes.txt', size: 12 * 1024, type: 'text/plain' },
]

const defaultQueueSeeds: NonNullable<FileUpload03Props['defaultQueue']> = [
  { name: 'interview-cut.mov', size: 120 * MB, type: 'video/quicktime', progress: 0.15 },
  { name: 'moodboard.png', size: 6 * MB, type: 'image/png', progress: 0.5 },
  { name: 'contracts.zip', size: 40 * MB, status: 'paused', progress: 0.35 },
  { name: 'press-kit.pdf', size: 3 * MB, type: 'application/pdf', status: 'done' },
]

function formatBytes(bytes: number) {
  const units = ['B', 'KB', 'MB', 'GB']
  let value = bytes
  let unit = 0
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024
    unit++
  }
  return `${value >= 10 || unit === 0 ? Math.round(value) : Math.round(value * 10) / 10} ${units[unit]}`
}

function FileTypeIcon({
  type,
  name,
  ...props
}: { type: string; name: string } & React.ComponentProps<typeof FileIcon>) {
  if (type.startsWith('image/')) return <FileImageIcon {...props} />
  if (type.startsWith('video/')) return <FileVideoIcon {...props} />
  if (/sheet|excel|csv/.test(type) || /\.(xlsx?|csv)$/i.test(name)) {
    return <FileSpreadsheetIcon {...props} />
  }
  if (/pdf|text|word|document/.test(type)) return <FileTextIcon {...props} />
  return <FileIcon {...props} />
}

const isAsyncIterable = (value: unknown): value is AsyncIterable<number> =>
  value != null && typeof (value as AsyncIterable<number>)[Symbol.asyncIterator] === 'function'

/** Pretends to send a file, faster for small ones, in uneven steps. Stops when the signal aborts. */
function simulate(size: number, { signal, onProgress, from }: QueueUploadContext) {
  return new Promise<void>((resolve, reject) => {
    let progress = from
    const perTick = Math.min(0.15, Math.max(0.01, (0.8 * MB) / Math.max(size, 1)))
    const id = setInterval(() => {
      progress = Math.min(1, progress + perTick * (0.5 + Math.random()))
      onProgress(progress)
      if (progress >= 1) {
        clearInterval(id)
        resolve()
      }
    }, 200)
    signal.addEventListener('abort', () => {
      clearInterval(id)
      reject(signal.reason)
    })
  })
}

let counter = 0
const nextId = () => `queue-${++counter}`
const hasFiles = (event: DragEvent) => event.dataTransfer?.types.includes('Files') ?? false

/**
 * Tracks a file drag anywhere over the window. Enters and leaves are counted, because each one
 * fires per element crossed. A drag over something on the page that takes files itself (it
 * cancels `dragover` first) is left alone, so other drop targets keep working.
 */
function useWindowDrop(onDrop: (files: File[]) => void) {
  const [drag, setDrag] = React.useState<{ count: number } | null>(null)
  const [claimed, setClaimed] = React.useState(false)
  const onDropRef = React.useRef(onDrop)
  React.useLayoutEffect(() => {
    onDropRef.current = onDrop
  })
  React.useEffect(() => {
    let depth = 0
    const enter = (event: DragEvent) => {
      if (!hasFiles(event)) return
      depth++
      setDrag({ count: event.dataTransfer?.items.length ?? 0 })
    }
    const leave = (event: DragEvent) => {
      if (!hasFiles(event)) return
      depth = Math.max(0, depth - 1)
      if (depth === 0) setDrag(null)
    }
    const over = (event: DragEvent) => {
      if (!hasFiles(event)) return
      setClaimed(event.defaultPrevented)
      if (event.defaultPrevented) return
      // Without this the browser opens the file instead of handing it over.
      event.preventDefault()
      if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy'
    }
    const drop = (event: DragEvent) => {
      depth = 0
      setDrag(null)
      if (event.defaultPrevented || !hasFiles(event)) return
      event.preventDefault()
      const files = Array.from(event.dataTransfer?.files ?? [])
      if (files.length) onDropRef.current(files)
    }
    const end = () => {
      depth = 0
      setDrag(null)
    }
    window.addEventListener('dragenter', enter)
    window.addEventListener('dragleave', leave)
    window.addEventListener('dragover', over)
    window.addEventListener('drop', drop)
    window.addEventListener('dragend', end)
    return () => {
      window.removeEventListener('dragenter', enter)
      window.removeEventListener('dragleave', leave)
      window.removeEventListener('dragover', over)
      window.removeEventListener('drop', drop)
      window.removeEventListener('dragend', end)
    }
  }, [])
  return drag && !claimed ? drag : null
}

/**
 * A folder that takes files dropped anywhere on the window, the way cloud drives do: a full page
 * overlay with a pulsing target shows up while files are dragged over, and a panel in the corner
 * follows each upload with its time left, pause, resume, cancel and retry, and folds away when it
 * is in the way. Finished files join the folder. Simulated until you pass `upload`.
 */
function FileUpload03({
  title = 'Design reviews',
  defaultFiles = defaultFolder,
  defaultQueue = defaultQueueSeeds,
  upload,
  onUploaded,
  labels: labelsProp,
  className,
  ...props
}: FileUpload03Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const headingId = React.useId()
  const panelId = React.useId()
  const input = React.useRef<HTMLInputElement>(null)
  const [folder, setFolder] = React.useState<FolderFile[]>(defaultFiles)
  const [queue, setQueue] = React.useState<QueueItem[]>(() =>
    defaultQueue.map((seed) => ({
      ...seed,
      id: nextId(),
      type: seed.type ?? '',
      status: seed.status ?? 'uploading',
      progress: seed.progress ?? (seed.status === 'done' ? 1 : 0),
    })),
  )
  const [collapsed, setCollapsed] = React.useState(false)
  const [announcement, setAnnouncement] = React.useState('')
  const controllers = React.useRef(new Map<string, AbortController>())
  const queueRef = React.useRef(queue)
  const uploadRef = React.useRef(upload)
  const onUploadedRef = React.useRef(onUploaded)
  React.useLayoutEffect(() => {
    queueRef.current = queue
    uploadRef.current = upload
    onUploadedRef.current = onUploaded
  })

  const patch = React.useCallback((id: string, next: Partial<QueueItem>) => {
    setQueue((list) => list.map((item) => (item.id === id ? { ...item, ...next } : item)))
  }, [])

  const start = React.useCallback(
    async (item: QueueItem, from = 0) => {
      controllers.current.get(item.id)?.abort()
      const controller = new AbortController()
      controllers.current.set(item.id, controller)
      const { signal } = controller
      const began = performance.now()
      patch(item.id, { status: 'uploading', progress: from, error: undefined, eta: undefined })
      const onProgress = (raw: number) => {
        if (signal.aborted) return
        const p = Math.max(0, Math.min(1, raw))
        const rate = (p - from) / (performance.now() - began)
        patch(item.id, { progress: p, eta: rate > 0 ? (1 - p) / rate / 1000 : undefined })
      }
      try {
        const send = uploadRef.current
        if (send) {
          if (!item.file) throw new Error(labels.failed)
          const result = send(item.file, { signal, onProgress, from })
          if (isAsyncIterable(result)) {
            for await (const p of result) {
              if (signal.aborted) break
              onProgress(p)
            }
          } else {
            await result
          }
        } else {
          await simulate(item.size, { signal, onProgress, from })
        }
        if (signal.aborted) return
        controllers.current.delete(item.id)
        const done = { ...item, status: 'done' as const, progress: 1, eta: undefined }
        patch(item.id, done)
        setFolder((list) => [{ name: item.name, size: item.size, type: item.type }, ...list])
        setAnnouncement(`${item.name} ${labels.done}`)
        onUploadedRef.current?.(done)
      } catch (err) {
        if (signal.aborted) return
        controllers.current.delete(item.id)
        const message = err instanceof Error && err.message ? err.message : labels.failed
        patch(item.id, { status: 'error', error: message, eta: undefined })
        setAnnouncement(`${item.name}: ${message}`)
      }
    },
    [patch, labels.done, labels.failed],
  )

  const startRef = React.useRef(start)
  React.useLayoutEffect(() => {
    startRef.current = start
  })
  React.useEffect(() => {
    for (const item of queueRef.current) {
      if (item.status === 'uploading') void startRef.current(item, item.progress)
    }
    const running = controllers.current
    return () => {
      for (const controller of running.values()) controller.abort()
      running.clear()
    }
  }, [])

  const add = (files: File[]) => {
    const fresh = files.map<QueueItem>((file) => ({
      id: nextId(),
      name: file.name,
      size: file.size,
      type: file.type,
      file,
      status: 'uploading',
      progress: 0,
    }))
    setQueue((list) => [...fresh, ...list])
    setCollapsed(false)
    setAnnouncement(labels.added(fresh.length))
    for (const item of fresh) void start(item)
  }

  const drag = useWindowDrop(add)

  const stop = (item: QueueItem, status: 'paused' | 'canceled') => {
    controllers.current.get(item.id)?.abort()
    controllers.current.delete(item.id)
    patch(item.id, { status, eta: undefined, ...(status === 'canceled' ? { progress: 0 } : null) })
  }

  const closeAll = () => {
    for (const controller of controllers.current.values()) controller.abort()
    controllers.current.clear()
    setQueue([])
  }

  const running = queue.filter((item) => item.status === 'uploading')
  const stopped = queue.filter((item) => item.status !== 'uploading' && item.status !== 'done')
  const eta = Math.max(0, ...running.map((item) => item.eta ?? 0))
  const time =
    eta >= 60 ? labels.minutes(Math.ceil(eta / 60)) : labels.seconds(Math.max(1, Math.ceil(eta)))

  return (
    <section
      data-slot="block-file-upload-03"
      aria-labelledby={headingId}
      className={cn('@container relative w-full', className)}
      {...props}
    >
      <div className="mx-auto flex min-h-[36rem] max-w-5xl flex-col px-4 pt-10 pb-28 @md:px-6">
        <div className="flex items-center justify-between gap-3">
          <h2 id={headingId} className="truncate text-subheading">
            {title}
          </h2>
          <Button onClick={() => input.current?.click()}>
            <UploadIcon aria-hidden />
            {labels.upload}
          </Button>
          <input
            ref={input}
            type="file"
            multiple
            tabIndex={-1}
            aria-hidden
            className="sr-only"
            onChange={(event) => {
              add(Array.from(event.target.files ?? []))
              event.target.value = ''
            }}
          />
        </div>
        <p className="mt-1 text-muted-foreground text-sm">{labels.hint}</p>

        <ul className="mt-6 grid grid-cols-2 gap-3 @lg:grid-cols-3 @3xl:grid-cols-5">
          {folder.map((file, i) => (
            <li
              // biome-ignore lint/suspicious/noArrayIndexKey: names repeat when the same file is uploaded twice
              key={`${file.name}-${i}`}
              className="flex min-w-0 flex-col gap-3 rounded-xl border bg-card p-3 duration-(--duration-slow,300ms) animate-in fade-in-0 zoom-in-95 motion-reduce:animate-none"
            >
              <span className="flex aspect-[4/3] items-center justify-center rounded-lg bg-muted/60">
                <FileTypeIcon
                  type={file.type ?? ''}
                  name={file.name}
                  aria-hidden
                  className="size-8 text-muted-foreground"
                />
              </span>
              <span className="min-w-0">
                <span className="block truncate font-medium text-sm" title={file.name}>
                  {file.name}
                </span>
                <span className="text-muted-foreground text-xs">{formatBytes(file.size)}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>

      {queue.length > 0 && (
        <div
          data-slot="file-upload-03-panel"
          className="absolute right-4 bottom-4 z-(--z-raised,10) w-[min(24rem,calc(100%-2rem))] overflow-hidden rounded-2xl border bg-popover text-popover-foreground shadow-xl duration-(--duration-slow,300ms) animate-in fade-in-0 slide-in-from-bottom-4 motion-reduce:animate-none"
        >
          <div className="flex items-center gap-2 border-b bg-muted/50 py-2 pr-2 pl-4">
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium text-sm">
                {running.length
                  ? labels.uploading(running.length)
                  : stopped.length
                    ? labels.stopped(stopped.length)
                    : labels.complete(queue.length)}
              </p>
              {running.length > 0 && (
                <p className="text-muted-foreground text-xs tabular-nums">
                  {labels.left.replace('{time}', time)}
                </p>
              )}
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="size-8"
              aria-expanded={!collapsed}
              aria-controls={panelId}
              aria-label={collapsed ? labels.expand : labels.collapse}
              onClick={() => setCollapsed((c) => !c)}
            >
              <ChevronDownIcon
                aria-hidden
                className={cn(
                  'transition-transform duration-(--duration-normal,200ms) motion-reduce:transition-none',
                  collapsed && 'rotate-180',
                )}
              />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="size-8"
              aria-label={running.length ? labels.cancelAll : labels.close}
              onClick={closeAll}
            >
              <XIcon aria-hidden />
            </Button>
          </div>
          <ul
            id={panelId}
            hidden={collapsed}
            className="max-h-72 divide-y overflow-y-auto overscroll-contain"
          >
            {queue.map((item) => (
              <QueueRow
                key={item.id}
                item={item}
                labels={labels}
                onPause={() => stop(item, 'paused')}
                onResume={() => void start(item, item.progress)}
                onCancel={() => stop(item, 'canceled')}
                onRetry={() => void start(item)}
              />
            ))}
          </ul>
        </div>
      )}

      <div data-slot="file-upload-03-status" role="status" aria-live="polite" className="sr-only">
        {announcement}
      </div>

      {drag &&
        createPortal(
          // Decorative and see-through to the pointer: the drop lands on the page beneath and the
          // window listener takes it. Keyboard and screen reader users have the Upload button.
          <div
            data-slot="file-upload-03-overlay"
            aria-hidden
            className="pointer-events-none fixed inset-0 z-(--z-overlay,50) flex items-center justify-center bg-background/80 p-4 backdrop-blur-sm duration-(--duration-normal,200ms) animate-in fade-in-0 motion-reduce:animate-none"
          >
            <div className="absolute inset-4 rounded-3xl border-2 border-primary/60 border-dashed" />
            <div className="flex flex-col items-center gap-6 text-center">
              <div className="relative flex size-40 items-center justify-center">
                {[0, 1, 2].map((ring) => (
                  <span
                    key={ring}
                    className="absolute inset-0 animate-ping rounded-full border-2 border-primary/40 [animation-duration:2.4s] motion-reduce:hidden"
                    style={{ animationDelay: `${ring * 0.8}s` }}
                  />
                ))}
                <span className="absolute inset-6 rounded-full bg-primary/10" />
                <span className="relative flex size-20 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg duration-(--duration-slow,300ms) animate-in zoom-in-50 motion-reduce:animate-none">
                  <ArrowUpIcon className="size-9 animate-bounce motion-reduce:animate-none" />
                </span>
              </div>
              <div>
                <p className="font-semibold text-2xl tracking-tight">
                  {labels.dropTo.replace('{folder}', title)}
                </p>
                {drag.count > 0 && (
                  <p className="mt-1 text-muted-foreground">{labels.dragging(drag.count)}</p>
                )}
              </div>
            </div>
          </div>,
          document.body,
        )}
    </section>
  )
}

function QueueRow({
  item,
  labels,
  onPause,
  onResume,
  onCancel,
  onRetry,
}: {
  item: QueueItem
  labels: FileUpload03Labels
  onPause: () => void
  onResume: () => void
  onCancel: () => void
  onRetry: () => void
}) {
  const percent = Math.round(item.progress * 100)
  const r = 9
  const c = 2 * Math.PI * r
  return (
    <li data-status={item.status} className="flex items-center gap-3 py-2 pr-2 pl-4">
      <FileTypeIcon
        type={item.type}
        name={item.name}
        aria-hidden
        className={cn(
          'size-5 shrink-0',
          item.status === 'error' ? 'text-destructive' : 'text-muted-foreground',
        )}
      />
      <div className="min-w-0 flex-1">
        <p
          className={cn('truncate text-sm', item.status === 'canceled' && 'text-muted-foreground')}
          title={item.name}
        >
          {item.name}
        </p>
        <p
          className={cn(
            'truncate text-xs tabular-nums',
            item.status === 'error' ? 'text-destructive' : 'text-muted-foreground',
          )}
        >
          {item.status === 'error'
            ? (item.error ?? labels.failed)
            : item.status === 'paused'
              ? `${labels.paused} · ${percent}%`
              : item.status === 'canceled'
                ? labels.canceled
                : item.status === 'done'
                  ? formatBytes(item.size)
                  : `${formatBytes(item.size * item.progress)} / ${formatBytes(item.size)}`}
        </p>
      </div>
      {item.status === 'done' ? (
        <CircleCheckIcon
          aria-label={labels.done}
          className="mr-2 size-5 shrink-0 text-emerald-600 duration-(--duration-slow,300ms) animate-in zoom-in-50 motion-reduce:animate-none dark:text-emerald-400"
        />
      ) : item.status === 'error' ? (
        <CircleAlertIcon aria-hidden className="size-5 shrink-0 text-destructive" />
      ) : item.status === 'uploading' || item.status === 'paused' ? (
        <svg
          role="progressbar"
          aria-label={item.name}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
          viewBox="0 0 24 24"
          className="size-6 shrink-0 -rotate-90"
        >
          <circle cx="12" cy="12" r={r} fill="none" strokeWidth="3" className="stroke-muted" />
          <circle
            cx="12"
            cy="12"
            r={r}
            fill="none"
            strokeWidth="3"
            strokeLinecap="round"
            strokeDasharray={c}
            strokeDashoffset={c * (1 - item.progress)}
            className={cn(
              'transition-[stroke-dashoffset] duration-(--duration-normal,200ms) motion-reduce:transition-none',
              item.status === 'paused' ? 'stroke-muted-foreground' : 'stroke-primary',
            )}
          />
        </svg>
      ) : null}
      <div className="flex shrink-0 items-center">
        {item.status === 'uploading' && (
          <RowButton label={`${labels.pause} ${item.name}`} onClick={onPause}>
            <PauseIcon />
          </RowButton>
        )}
        {item.status === 'paused' && (
          <RowButton label={`${labels.resume} ${item.name}`} onClick={onResume}>
            <PlayIcon />
          </RowButton>
        )}
        {(item.status === 'error' || item.status === 'canceled') && (
          <RowButton label={`${labels.retry} ${item.name}`} onClick={onRetry}>
            <RotateCcwIcon />
          </RowButton>
        )}
        {(item.status === 'uploading' || item.status === 'paused') && (
          <RowButton label={`${labels.cancel} ${item.name}`} onClick={onCancel}>
            <XIcon />
          </RowButton>
        )}
      </div>
    </li>
  )
}

function RowButton({ label, ...props }: { label: string } & React.ComponentProps<typeof Button>) {
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={label}
      className="size-8 text-muted-foreground hover:text-foreground [&_svg]:size-4"
      {...props}
    />
  )
}

export { FileUpload03 }
