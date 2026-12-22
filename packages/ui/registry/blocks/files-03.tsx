'use client'

import {
  ChevronLeftIcon,
  ChevronRightIcon,
  DownloadIcon,
  FileArchiveIcon,
  FileAudioIcon,
  FileCodeIcon,
  FileIcon,
  FileImageIcon,
  FileTextIcon,
  FileVideoIcon,
  Maximize2Icon,
  MusicIcon,
} from 'lucide-react'
import * as React from 'react'
import { AudioPlayer } from '@/components/ui/audio-player'
import { Button } from '@/components/ui/button'
import { CodeBlock } from '@/components/ui/code-block'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { cn } from '@/lib/utils'

export interface PreviewFile {
  id: string
  name: string
  /** MIME type. It picks the viewer: images, PDFs, audio, video, and code when `code` is set. */
  type: string
  /** Bytes. */
  size?: number
  /** When it last changed, as an ISO date. */
  modified?: string
  /** The file's URL, for images, PDFs, audio and video. A PDF without one shows blank pages. */
  src?: string
  /** The text of a code or text file, shown with line numbers. */
  code?: string
  /** The language of `code`, like `ts`. */
  language?: string
  /** Page count, for the blank pages of a PDF without `src`. Default 3. */
  pages?: number
  /** Waveform heights from 0 to 1, for audio. Without them the player decodes `src`. */
  peaks?: number[]
}

export interface Files03Labels {
  files: string
  previous: string
  next: string
  download: string
  fullScreen: string
  noPreview: string
  /** Where the file sits in the set, like "3 of 8". */
  position: (index: number, total: number) => string
  pages: (count: number) => string
}

export interface Files03Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  title?: React.ReactNode
  files?: PreviewFile[]
  /** The file shown at first. Default the first. */
  defaultFile?: string
  /** Shows a download button, and is called with the file shown. */
  onDownload?: (file: PreviewFile) => void
  labels?: Partial<Files03Labels>
}

const defaultLabels: Files03Labels = {
  files: 'Files',
  previous: 'Previous file',
  next: 'Next file',
  download: 'Download',
  fullScreen: 'Full screen',
  noPreview: 'No preview for this file.',
  position: (index, total) => `${index} of ${total}`,
  pages: (count) => `${count} ${count === 1 ? 'page' : 'pages'}`,
}

const MB = 1024 * 1024

const defaultFiles: PreviewFile[] = [
  {
    id: 'g1',
    name: 'gallery-1.png',
    type: 'image/png',
    size: 1.9 * MB,
    modified: '2026-12-19',
    src: '/img/gallery-1.png',
  },
  {
    id: 'report',
    name: 'Q4 report.pdf',
    type: 'application/pdf',
    size: 2.4 * MB,
    modified: '2026-12-15',
    pages: 4,
  },
  {
    id: 'hook',
    name: 'use-debounce.ts',
    type: 'text/typescript',
    size: 412,
    modified: '2026-12-12',
    language: 'ts',
    code: `import { useEffect, useState } from 'react'

/** The value, once it has stopped changing for \`delay\` ms. */
export function useDebounce<T>(value: T, delay = 300) {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(timer)
  }, [value, delay])
  return debounced
}`,
  },
  {
    id: 'memo',
    name: 'Voice memo.m4a',
    type: 'audio/mp4',
    size: 3.1 * MB,
    modified: '2026-12-10',
    peaks: Array.from(
      { length: 72 },
      (_, i) => 0.2 + 0.75 * Math.abs(Math.sin(i * 0.7) * Math.cos(i * 0.23)),
    ),
  },
  {
    id: 'g2',
    name: 'gallery-2.png',
    type: 'image/png',
    size: 2.2 * MB,
    modified: '2026-12-08',
    src: '/img/gallery-2.png',
  },
  {
    id: 'readme',
    name: 'README.md',
    type: 'text/markdown',
    size: 236,
    modified: '2026-12-04',
    language: 'md',
    code: `# Launch kit

Everything for the December launch.

- Press photos in /photos
- The deck in Q4 report.pdf
- Questions go to the #launch channel`,
  },
  {
    id: 'g3',
    name: 'gallery-3.png',
    type: 'image/png',
    size: 2.6 * MB,
    modified: '2026-12-01',
    src: '/img/gallery-3.png',
  },
  {
    id: 'zip',
    name: 'Assets.zip',
    type: 'application/zip',
    size: 84 * MB,
    modified: '2026-11-29',
  },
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

const formatDate = (iso?: string) =>
  iso ? new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(new Date(iso)) : ''

type Kind = 'image' | 'pdf' | 'code' | 'audio' | 'video' | 'other'

const kindOf = (file: PreviewFile): Kind =>
  file.code !== undefined
    ? 'code'
    : file.type.startsWith('image/')
      ? 'image'
      : file.type === 'application/pdf'
        ? 'pdf'
        : file.type.startsWith('audio/')
          ? 'audio'
          : file.type.startsWith('video/')
            ? 'video'
            : 'other'

const icons = {
  image: FileImageIcon,
  pdf: FileTextIcon,
  code: FileCodeIcon,
  audio: FileAudioIcon,
  video: FileVideoIcon,
  other: FileIcon,
}

function KindIcon({ file, ...props }: { file: PreviewFile } & React.ComponentProps<'svg'>) {
  const Icon = /zip|tar|rar|7z/.test(file.type) ? FileArchiveIcon : icons[kindOf(file)]
  return <Icon {...props} />
}

/**
 * A file viewer that opens images, PDFs, code and audio in place, one after another. The arrows,
 * the buttons and the filmstrip move through the set, and the stage slides in the direction you
 * went. Full screen opens the same viewer in a dialog. Each kind gets its own viewer: images fit
 * the stage, code shows with line numbers, audio plays on its waveform, and a PDF without a URL
 * shows blank pages as a placeholder.
 */
function Files03({
  title = 'Preview',
  files = defaultFiles,
  defaultFile,
  onDownload,
  labels: labelsProp,
  className,
  ...props
}: Files03Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const id = React.useId()
  const [index, setIndex] = React.useState(() =>
    Math.max(
      0,
      files.findIndex((f) => f.id === defaultFile),
    ),
  )
  const [dir, setDir] = React.useState<1 | -1>(1)
  const [full, setFull] = React.useState(false)
  const at = Math.min(index, files.length - 1)
  const file = files[at]

  const go = (next: number) => {
    if (!files.length) return
    setDir(next < at ? -1 : 1)
    setIndex((next + files.length) % files.length)
  }

  if (!file) return null
  const viewer = (large: boolean) => (
    <Viewer
      files={files}
      at={at}
      dir={dir}
      go={go}
      large={large}
      labels={labels}
      onDownload={onDownload}
      onFullScreen={large ? undefined : () => setFull(true)}
    />
  )

  return (
    <section
      data-slot="block-files-03"
      aria-labelledby={`${id}-title`}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto max-w-5xl px-4 py-10 @xl:px-6">
        <h2 id={`${id}-title`} className="mb-4 text-subheading">
          {title}
        </h2>
        <div className="overflow-clip rounded-2xl border bg-card shadow-sm">{viewer(false)}</div>
      </div>
      <Dialog open={full} onOpenChange={setFull}>
        <DialogContent className="@container h-[calc(100dvh-2rem)] gap-0 overflow-hidden p-0 sm:max-w-[min(72rem,calc(100%-2rem))]">
          <DialogTitle className="sr-only">{file.name}</DialogTitle>
          {viewer(true)}
        </DialogContent>
      </Dialog>
    </section>
  )
}

interface ViewerProps {
  files: PreviewFile[]
  at: number
  dir: 1 | -1
  go: (index: number) => void
  large: boolean
  labels: Files03Labels
  onDownload?: (file: PreviewFile) => void
  onFullScreen?: () => void
}

function Viewer({ files, at, dir, go, large, labels, onDownload, onFullScreen }: ViewerProps) {
  const reduced = useReducedMotion()
  const strip = React.useRef<HTMLDivElement>(null)
  const focusThumb = React.useRef(false)
  const file = files[at] as PreviewFile
  const kind = kindOf(file)

  React.useLayoutEffect(() => {
    const thumb = strip.current?.children[at] as HTMLElement | undefined
    thumb?.scrollIntoView?.({
      block: 'nearest',
      inline: 'nearest',
      behavior: reduced ? 'auto' : 'smooth',
    })
    if (focusThumb.current) thumb?.focus({ preventScroll: true })
    focusThumb.current = false
  }, [at, reduced])

  const handleKeyDown = (event: React.KeyboardEvent) => {
    const target = event.target as HTMLElement
    // The waveform, fields and media keep their own arrows.
    if (target.closest('[role=slider],input,textarea,video,audio')) return
    const next =
      event.key === 'ArrowRight'
        ? at + 1
        : event.key === 'ArrowLeft'
          ? at - 1
          : event.key === 'Home'
            ? 0
            : event.key === 'End'
              ? files.length - 1
              : null
    if (next === null) return
    event.preventDefault()
    focusThumb.current = target.getAttribute('role') === 'option'
    go(next)
  }

  const meta = [file.size !== undefined && formatBytes(file.size), formatDate(file.modified)]
    .filter(Boolean)
    .join(' · ')

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: arrow keys anywhere in the viewer move between files, like a lightbox
    <div onKeyDown={handleKeyDown} className={cn('flex flex-col', large && 'h-full min-h-0')}>
      <div className={cn('flex items-center gap-3 border-b px-4 py-2.5', large && 'pe-12')}>
        <KindIcon file={file} aria-hidden className="size-5 shrink-0 text-muted-foreground" />
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium text-sm">{file.name}</p>
          <p className="truncate text-muted-foreground text-xs">{meta}</p>
        </div>
        <span className="hidden text-muted-foreground text-xs tabular-nums @md:block">
          {labels.position(at + 1, files.length)}
        </span>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            aria-label={labels.previous}
            onClick={() => go(at - 1)}
          >
            <ChevronLeftIcon aria-hidden />
          </Button>
          <Button variant="ghost" size="icon" aria-label={labels.next} onClick={() => go(at + 1)}>
            <ChevronRightIcon aria-hidden />
          </Button>
          {onDownload && (
            <Button
              variant="ghost"
              size="icon"
              aria-label={labels.download}
              onClick={() => onDownload(file)}
            >
              <DownloadIcon aria-hidden />
            </Button>
          )}
          {onFullScreen && (
            <Button
              variant="ghost"
              size="icon"
              aria-label={labels.fullScreen}
              onClick={onFullScreen}
            >
              <Maximize2Icon aria-hidden />
            </Button>
          )}
        </div>
      </div>

      <div
        className={cn(
          'relative overflow-hidden bg-muted/40',
          large ? 'min-h-0 flex-1' : 'h-[22rem] @3xl:h-[28rem]',
        )}
      >
        <div
          key={file.id}
          data-kind={kind}
          className={cn(
            'flex size-full items-center justify-center duration-(--duration-normal,200ms) animate-in fade-in-0 motion-reduce:animate-none',
            dir === 1 ? 'slide-in-from-right-6' : 'slide-in-from-left-6',
          )}
        >
          <Stage file={file} kind={kind} labels={labels} onDownload={onDownload} />
        </div>
      </div>

      <div
        ref={strip}
        role="listbox"
        aria-label={labels.files}
        aria-orientation="horizontal"
        className="flex gap-2 overflow-x-auto border-t p-2"
      >
        {files.map((f, i) => (
          // biome-ignore lint/a11y/useKeyWithClickEvents: the viewer handles the arrows for every thumbnail
          <div
            key={f.id}
            role="option"
            aria-selected={i === at}
            aria-label={f.name}
            tabIndex={i === at ? 0 : -1}
            onClick={() => go(i)}
            className="relative flex size-14 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-md border bg-muted/60 opacity-70 outline-none transition-[opacity,box-shadow] duration-(--duration-fast,150ms) hover:opacity-100 focus-visible:ring-2 focus-visible:ring-ring/60 aria-selected:opacity-100 aria-selected:ring-2 aria-selected:ring-primary motion-reduce:transition-none"
          >
            {kindOf(f) === 'image' && f.src ? (
              <img src={f.src} alt="" draggable={false} className="size-full object-cover" />
            ) : (
              <KindIcon file={f} aria-hidden className="size-5 text-muted-foreground" />
            )}
          </div>
        ))}
      </div>
      <p aria-live="polite" className="sr-only">
        {`${file.name}, ${labels.position(at + 1, files.length)}`}
      </p>
    </div>
  )
}

function Stage({
  file,
  kind,
  labels,
  onDownload,
}: {
  file: PreviewFile
  kind: Kind
  labels: Files03Labels
  onDownload?: (file: PreviewFile) => void
}) {
  if (kind === 'image' && file.src) {
    return (
      <img
        src={file.src}
        alt={file.name}
        className="max-h-full max-w-full object-contain p-4 drop-shadow-md"
      />
    )
  }
  if (kind === 'video' && file.src) {
    // biome-ignore lint/a11y/useMediaCaption: captions come with the user's own files, when they have them
    return <video src={file.src} controls className="max-h-full max-w-full" />
  }
  if (kind === 'pdf') {
    if (file.src) return <iframe src={file.src} title={file.name} className="size-full" />
    const pages = file.pages ?? 3
    return (
      <div
        role="img"
        aria-label={`${file.name}, ${labels.pages(pages)}`}
        className="flex size-full flex-col items-center gap-4 overflow-y-auto p-6"
      >
        {Array.from({ length: pages }, (_, page) => (
          <div
            // biome-ignore lint/suspicious/noArrayIndexKey: the pages never reorder
            key={page}
            className="flex aspect-[1/1.414] w-full max-w-xs shrink-0 flex-col gap-2 rounded-sm bg-background p-6 shadow-md ring-1 ring-border"
          >
            <span className="mb-2 h-3 w-2/3 rounded-full bg-foreground/15" />
            {Array.from({ length: 9 }, (_, line) => (
              <span
                // biome-ignore lint/suspicious/noArrayIndexKey: decorative lines
                key={line}
                className="h-1.5 rounded-full bg-muted-foreground/15"
                style={{ width: `${70 + ((line * 37 + page * 13) % 30)}%` }}
              />
            ))}
            <span className="mt-auto self-center text-[10px] text-muted-foreground tabular-nums">
              {page + 1} / {pages}
            </span>
          </div>
        ))}
      </div>
    )
  }
  if (kind === 'code') {
    return (
      <div className="size-full overflow-auto p-4">
        <CodeBlock
          code={file.code ?? ''}
          language={file.language}
          filename={file.name}
          maxLines={false}
        />
      </div>
    )
  }
  if (kind === 'audio') {
    return (
      <div className="flex w-full max-w-md flex-col items-center gap-5 p-6">
        <span className="flex size-28 items-center justify-center rounded-2xl bg-gradient-to-br from-primary/80 to-primary/30 text-primary-foreground shadow-lg">
          <MusicIcon aria-hidden className="size-10" />
        </span>
        <AudioPlayer src={file.src} peaks={file.peaks} className="w-full" />
      </div>
    )
  }
  return (
    <div className="flex flex-col items-center gap-3 p-6 text-center text-muted-foreground text-sm">
      <KindIcon file={file} aria-hidden className="size-12" />
      {labels.noPreview}
      {onDownload && (
        <Button variant="outline" size="sm" onClick={() => onDownload(file)}>
          <DownloadIcon aria-hidden />
          {labels.download}
        </Button>
      )}
    </div>
  )
}

export { Files03 }
