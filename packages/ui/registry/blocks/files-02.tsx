'use client'

import {
  ChevronRightIcon,
  FileIcon,
  FileImageIcon,
  FileSpreadsheetIcon,
  FileTextIcon,
  FileVideoIcon,
  FolderIcon,
  HardDriveIcon,
} from 'lucide-react'
import * as React from 'react'
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb'
import { Button } from '@/components/ui/button'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { cn } from '@/lib/utils'

export interface ColumnEntry {
  id: string
  name: string
  /** The folder it sits in, `null` at the top. */
  parentId: string | null
  kind: 'folder' | 'file'
  /** Bytes, for files. */
  size?: number
  /** MIME type, for the icon. */
  type?: string
  /** When it last changed, as an ISO date. */
  modified?: string
  /** An image URL for the preview column. */
  preview?: string
}

export interface Files02Labels {
  root: string
  path: string
  folder: string
  file: string
  open: string
  empty: string
  kind: string
  size: string
  modified: string
  preview: string
  /** The size of a folder, by what is in it. */
  items: (count: number) => string
}

export interface Files02Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  title?: React.ReactNode
  /** Every file and folder, flat, each pointing at its folder. */
  items?: ColumnEntry[]
  /** The entry selected at first. Its folders open as columns up to it. */
  defaultSelected?: string
  /** A file was opened with a double click, Enter or the Open button. */
  onOpen?: (entry: ColumnEntry) => void
  labels?: Partial<Files02Labels>
}

const defaultLabels: Files02Labels = {
  root: 'My files',
  path: 'Path',
  folder: 'Folder',
  file: 'File',
  open: 'Open',
  empty: 'Empty folder',
  kind: 'Kind',
  size: 'Size',
  modified: 'Modified',
  preview: 'Preview',
  items: (count) => `${count} ${count === 1 ? 'item' : 'items'}`,
}

const MB = 1024 * 1024
const folder = (id: string, name: string, parentId: string | null): ColumnEntry => ({
  id,
  name,
  parentId,
  kind: 'folder',
})

const defaultItems: ColumnEntry[] = [
  folder('projects', 'Projects', null),
  folder('photos', 'Photos', null),
  folder('docs', 'Documents', null),
  folder('web', 'Website', 'projects'),
  folder('brand', 'Brand', 'projects'),
  folder('assets', 'Assets', 'web'),
  folder('trips', 'Patagonia', 'photos'),
  ...[1, 2, 3, 4, 5].map<ColumnEntry>((n) => ({
    id: `photo-${n}`,
    name: `gallery-${n}.png`,
    parentId: n < 3 ? 'assets' : 'trips',
    kind: 'file',
    size: (1.2 + n * 0.7) * MB,
    type: 'image/png',
    modified: `2026-12-${String(20 - n).padStart(2, '0')}`,
    preview: `/img/gallery-${n}.png`,
  })),
  {
    id: 'sitemap',
    name: 'Sitemap.pdf',
    parentId: 'web',
    kind: 'file',
    size: 1.1 * MB,
    type: 'application/pdf',
    modified: '2026-12-14',
  },
  {
    id: 'demo',
    name: 'Product demo.mp4',
    parentId: 'web',
    kind: 'file',
    size: 48 * MB,
    type: 'video/mp4',
    modified: '2026-12-17',
  },
  {
    id: 'guide',
    name: 'Brand guide.pdf',
    parentId: 'brand',
    kind: 'file',
    size: 6.4 * MB,
    type: 'application/pdf',
    modified: '2026-12-02',
  },
  {
    id: 'budget',
    name: 'Budget 2027.xlsx',
    parentId: 'docs',
    kind: 'file',
    size: 820 * 1024,
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    modified: '2026-12-09',
  },
  {
    id: 'notes',
    name: 'Meeting notes.txt',
    parentId: 'docs',
    kind: 'file',
    size: 12 * 1024,
    type: 'text/plain',
    modified: '2026-11-28',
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
  iso ? new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(new Date(iso)) : '—'

function EntryIcon({
  entry,
  ...props
}: { entry: ColumnEntry } & React.ComponentProps<typeof FileIcon>) {
  const type = entry.type ?? ''
  if (entry.kind === 'folder') return <FolderIcon {...props} />
  if (type.startsWith('image/')) return <FileImageIcon {...props} />
  if (type.startsWith('video/')) return <FileVideoIcon {...props} />
  if (/sheet|excel|csv/.test(type)) return <FileSpreadsheetIcon {...props} />
  if (/pdf|text|word|document/.test(type)) return <FileTextIcon {...props} />
  return <FileIcon {...props} />
}

const byName = (a: ColumnEntry, b: ColumnEntry) =>
  a.kind !== b.kind
    ? a.kind === 'folder'
      ? -1
      : 1
    : a.name.localeCompare(b.name, undefined, { numeric: true })

/**
 * A column browser, the way Finder's column view works: each folder you pick opens its contents
 * in a new column to the right, and a file shows its preview in the last one, so the whole path
 * stays in sight. The arrows walk it: up and down within a column, right into a folder, left
 * back out, and typing a letter jumps to the next name that starts with it. On a narrow screen
 * the columns snap one at a time and swipe sideways.
 */
function Files02({
  title = 'Files',
  items = defaultItems,
  defaultSelected = 'photo-1',
  onOpen,
  labels: labelsProp,
  className,
  ...props
}: Files02Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const id = React.useId()
  const reduced = useReducedMotion()
  const [selectedId, setSelectedId] = React.useState<string | null>(defaultSelected)
  const scroller = React.useRef<HTMLDivElement>(null)
  const pendingFocus = React.useRef(false)

  const byId = React.useMemo(() => new Map(items.map((e) => [e.id, e])), [items])
  const childrenOf = (parent: string | null) =>
    items.filter((e) => e.parentId === parent).sort(byName)

  // The selected entry and every folder above it, from the top down.
  const path: ColumnEntry[] = []
  for (
    let at = selectedId ? byId.get(selectedId) : undefined;
    at;
    at = at.parentId ? byId.get(at.parentId) : undefined
  ) {
    path.unshift(at)
  }
  const leaf = path[path.length - 1]
  const columns: (string | null)[] = [
    null,
    ...path.filter((e) => e.kind === 'folder').map((e) => e.id),
  ]
  const lastColumn = columns[columns.length - 1] ?? null
  const folderName = (folderId: string | null) =>
    folderId === null ? labels.root : (byId.get(folderId)?.name ?? labels.root)

  const optionOf = (target: string) =>
    Array.from(scroller.current?.querySelectorAll<HTMLElement>('[role=option]') ?? []).find(
      (option) => option.dataset.entryId === target,
    )

  const select = (target: string | null, focus = false) => {
    pendingFocus.current = focus
    setSelectedId(target)
  }

  // biome-ignore lint/correctness/useExhaustiveDependencies: runs when the selection changes, to move focus and show the newest column
  React.useLayoutEffect(() => {
    if (pendingFocus.current && selectedId) optionOf(selectedId)?.focus({ preventScroll: true })
    pendingFocus.current = false
    const node = scroller.current
    node?.scrollTo?.({ left: node.scrollWidth, behavior: reduced ? 'auto' : 'smooth' })
  }, [selectedId, reduced])

  const handleKeyDown = (event: React.KeyboardEvent, column: string | null) => {
    const siblings = childrenOf(column)
    const current = (event.target as HTMLElement).dataset.entryId
    const at = siblings.findIndex((e) => e.id === current)
    const entry = siblings[at]
    const into = () => {
      const first = entry && entry.kind === 'folder' ? childrenOf(entry.id)[0] : undefined
      if (first) select(first.id, true)
    }
    let handled = true
    switch (event.key) {
      case 'ArrowDown':
        select((siblings[at + 1] ?? siblings[at])?.id ?? null, true)
        break
      case 'ArrowUp':
        select((siblings[at - 1] ?? siblings[0])?.id ?? null, true)
        break
      case 'Home':
        select(siblings[0]?.id ?? null, true)
        break
      case 'End':
        select(siblings[siblings.length - 1]?.id ?? null, true)
        break
      case 'ArrowRight':
        into()
        break
      case 'ArrowLeft':
        if (column) select(column, true)
        break
      case 'Enter':
        if (entry?.kind === 'file') onOpen?.(entry)
        else into()
        break
      default: {
        // Type a letter to jump to the next name starting with it, wrapping around.
        if (event.key.length !== 1 || event.ctrlKey || event.metaKey || event.altKey) {
          handled = false
          break
        }
        const key = event.key.toLowerCase()
        const order = [...siblings.slice(at + 1), ...siblings.slice(0, at + 1)]
        const match = order.find((e) => e.name.toLowerCase().startsWith(key))
        if (match) select(match.id, true)
        else handled = false
      }
    }
    if (handled) event.preventDefault()
  }

  const column = 'h-[26rem] w-[85cqw] shrink-0 snap-start overflow-y-auto border-e @xl:w-52'

  return (
    <section
      data-slot="block-files-02"
      aria-labelledby={`${id}-title`}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto max-w-6xl px-4 py-10 @xl:px-6">
        <div className="overflow-clip rounded-2xl border bg-card shadow-sm">
          <h2 id={`${id}-title`} className="border-b px-4 py-3 text-subheading">
            {title}
          </h2>

          <div
            ref={scroller}
            className="flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain @xl:snap-none"
          >
            {columns.map((folderId) => {
              const list = childrenOf(folderId)
              const chosen = list.find((e) => path.includes(e))
              const tabbable = chosen?.id ?? list[0]?.id
              return (
                <div
                  key={folderId ?? `${id}-root`}
                  role="listbox"
                  aria-label={folderName(folderId)}
                  tabIndex={list.length ? undefined : 0}
                  onKeyDown={(event) => handleKeyDown(event, folderId)}
                  className={cn(
                    column,
                    'p-1.5 outline-none focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:ring-inset',
                  )}
                >
                  {list.map((entry) => {
                    const onPath = path.includes(entry)
                    const active = entry === leaf
                    return (
                      // biome-ignore lint/a11y/useKeyWithClickEvents: the listbox handles keys for every option
                      <div
                        key={entry.id}
                        role="option"
                        aria-selected={onPath}
                        aria-label={
                          entry.kind === 'folder' ? `${entry.name}, ${labels.folder}` : entry.name
                        }
                        data-entry-id={entry.id}
                        data-active={active || undefined}
                        data-on-path={(onPath && !active) || undefined}
                        tabIndex={entry.id === tabbable ? 0 : -1}
                        onClick={() => select(entry.id)}
                        onDoubleClick={() => entry.kind === 'file' && onOpen?.(entry)}
                        className="flex cursor-default select-none items-center gap-2 rounded-md px-2 py-1.5 text-sm outline-none hover:bg-accent/60 focus-visible:ring-2 focus-visible:ring-ring/60 data-active:bg-primary data-active:text-primary-foreground data-on-path:bg-accent pointer-coarse:py-3"
                      >
                        <EntryIcon
                          entry={entry}
                          aria-hidden
                          className={cn(
                            'size-4 shrink-0',
                            active
                              ? ''
                              : entry.kind === 'folder'
                                ? 'fill-primary/15 text-primary'
                                : 'text-muted-foreground',
                          )}
                        />
                        <span className="min-w-0 flex-1 truncate">{entry.name}</span>
                        {entry.kind === 'folder' && (
                          <ChevronRightIcon aria-hidden className="size-4 shrink-0 opacity-60" />
                        )}
                      </div>
                    )
                  })}
                  {list.length === 0 && (
                    <p className="px-2 py-6 text-center text-muted-foreground text-sm">
                      {labels.empty}
                    </p>
                  )}
                </div>
              )
            })}

            {leaf?.kind === 'file' && (
              <aside
                aria-label={labels.preview}
                className={cn(column, 'flex flex-col gap-4 border-e-0 p-4 @xl:w-64 @xl:grow')}
              >
                <div className="flex aspect-[4/3] items-center justify-center overflow-hidden rounded-lg border bg-muted/50">
                  {leaf.preview ? (
                    <img src={leaf.preview} alt={leaf.name} className="size-full object-cover" />
                  ) : (
                    <EntryIcon entry={leaf} aria-hidden className="size-12 text-muted-foreground" />
                  )}
                </div>
                <p className="break-words font-medium text-sm">{leaf.name}</p>
                <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1.5 text-sm">
                  {(
                    [
                      [
                        labels.kind,
                        leaf.name.includes('.')
                          ? (leaf.name.split('.').pop()?.toUpperCase() ?? labels.file)
                          : labels.file,
                      ],
                      [labels.size, formatBytes(leaf.size ?? 0)],
                      [labels.modified, formatDate(leaf.modified)],
                    ] as const
                  ).map(([term, value]) => (
                    <React.Fragment key={term}>
                      <dt className="text-muted-foreground">{term}</dt>
                      <dd className="truncate text-end">{value}</dd>
                    </React.Fragment>
                  ))}
                </dl>
                {onOpen && (
                  <Button size="sm" className="mt-auto" onClick={() => onOpen(leaf)}>
                    {labels.open}
                  </Button>
                )}
              </aside>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t px-4 py-2">
            <Breadcrumb aria-label={labels.path} className="me-auto min-w-0">
              <BreadcrumbList>
                {[null, ...path.map((e) => e.id)].map((crumb, i, all) => (
                  <React.Fragment key={crumb ?? `${id}-root`}>
                    {i > 0 && <BreadcrumbSeparator />}
                    <BreadcrumbItem>
                      {i === all.length - 1 ? (
                        <BreadcrumbPage>{folderName(crumb)}</BreadcrumbPage>
                      ) : (
                        <BreadcrumbLink asChild>
                          <button
                            type="button"
                            className="inline-flex items-center gap-1"
                            onClick={() => select(crumb, true)}
                          >
                            {crumb === null && <HardDriveIcon aria-hidden className="size-3.5" />}
                            {folderName(crumb)}
                          </button>
                        </BreadcrumbLink>
                      )}
                    </BreadcrumbItem>
                  </React.Fragment>
                ))}
              </BreadcrumbList>
            </Breadcrumb>
            <span className="text-muted-foreground text-xs tabular-nums">
              {labels.items(childrenOf(lastColumn).length)}
            </span>
          </div>
        </div>
      </div>
    </section>
  )
}

export { Files02 }
