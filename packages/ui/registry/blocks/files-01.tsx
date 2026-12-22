'use client'

import { useDraggable, useDropTarget, useDropZone } from '@uiness/dnd'
import {
  ArrowDownIcon,
  ArrowUpIcon,
  FileIcon,
  FileImageIcon,
  FileSpreadsheetIcon,
  FileTextIcon,
  FileVideoIcon,
  FolderIcon,
  FolderOpenIcon,
  HardDriveIcon,
  LayoutGridIcon,
  ListIcon,
  UploadCloudIcon,
  XIcon,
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
import {
  type ContextMenuAction,
  ContextMenuProvider,
  useContextMenu,
} from '@/components/ui/context-menu'
import { Progress } from '@/components/ui/progress'
import { SegmentedControl, SegmentedControlItem } from '@/components/ui/segmented-control'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { type TreeNode, TreeView } from '@/components/ui/tree-view'
import { cn } from '@/lib/utils'

export interface FileEntry {
  id: string
  name: string
  /** The folder it sits in, `null` at the top. */
  parentId: string | null
  kind: 'folder' | 'file'
  /** Bytes, for files. */
  size?: number
  /** MIME type, for the icon and the preview. */
  type?: string
  /** When it last changed, as an ISO date. */
  modified?: string
  /** An image URL for the tile and the details panel. */
  preview?: string
}

export type FilesSortKey = 'name' | 'modified' | 'size' | 'kind'

export interface FilesUploadContext {
  /** Where the file was dropped, `null` at the top. */
  folderId: string | null
  /** Aborted when the upload is cancelled. Pass it to fetch or XHR. */
  signal: AbortSignal
  /** Report progress from 0 to 1. */
  onProgress: (progress: number) => void
}

/**
 * Sends one file. Resolve with any `FileEntry` fields the server decided, like its id or a
 * preview URL, or with nothing. Throw to mark it failed.
 */
export type FilesUploadFn = (file: File, context: FilesUploadContext) => Promise<unknown>

export interface Files01Labels {
  root: string
  folders: string
  upload: string
  view: string
  grid: string
  list: string
  sortBy: string
  ascending: string
  descending: string
  name: string
  modified: string
  size: string
  kind: string
  folder: string
  file: string
  open: string
  rename: string
  moveTo: string
  delete: string
  details: string
  noSelection: string
  /** `{count}` is replaced. */
  selected: string
  /** The size of a folder, by what is in it. */
  items: (count: number) => string
  empty: string
  /** `{folder}` is replaced. */
  dropHere: string
  uploading: string
  cancel: string
  location: string
  failed: string
  /** `{count}` and `{folder}` are replaced. */
  moved: string
  /** `{count}` is replaced. */
  deleted: string
  /** `{name}` is replaced. */
  uploaded: string
}

export interface Files01Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  title?: React.ReactNode
  /** Every file and folder, flat, each pointing at its folder. The block keeps its own copy. */
  items?: FileEntry[]
  /** The folder open at first. Default the top. */
  defaultFolder?: string | null
  /** Default `grid`. */
  defaultView?: 'grid' | 'list'
  /** Sends a dropped file. Without it uploads are simulated. */
  upload?: FilesUploadFn
  /** A file was opened with a double click or Enter. Folders open in place. */
  onOpen?: (entry: FileEntry) => void
  onRename?: (id: string, name: string) => void
  /** Ids moved, and the folder they went to (`null` for the top). */
  onMove?: (ids: string[], folderId: string | null) => void
  /** Ids deleted. What was inside a deleted folder goes with it. */
  onDelete?: (ids: string[]) => void
  /** A finished upload, as it now appears in the list. */
  onUploaded?: (entry: FileEntry) => void
  labels?: Partial<Files01Labels>
}

const defaultLabels: Files01Labels = {
  root: 'My files',
  folders: 'Folders',
  upload: 'Upload',
  view: 'View',
  grid: 'Grid',
  list: 'List',
  sortBy: 'Sort by',
  ascending: 'Ascending',
  descending: 'Descending',
  name: 'Name',
  modified: 'Modified',
  size: 'Size',
  kind: 'Kind',
  folder: 'Folder',
  file: 'File',
  open: 'Open',
  rename: 'Rename',
  moveTo: 'Move to',
  delete: 'Delete',
  details: 'Details',
  noSelection: 'Select a file to see its details.',
  selected: '{count} selected',
  items: (count) => `${count} ${count === 1 ? 'item' : 'items'}`,
  empty: 'This folder is empty. Drop files here to upload them.',
  dropHere: 'Drop to upload to {folder}',
  uploading: 'Uploading',
  cancel: 'Cancel',
  location: 'Location',
  failed: 'Upload failed',
  moved: 'Moved {count} to {folder}',
  deleted: 'Deleted {count}',
  uploaded: '{name} uploaded',
}

const MB = 1024 * 1024

const defaultItems: FileEntry[] = [
  { id: 'projects', name: 'Projects', parentId: null, kind: 'folder', modified: '2026-12-18' },
  { id: 'photos', name: 'Photos', parentId: null, kind: 'folder', modified: '2026-12-12' },
  { id: 'docs', name: 'Documents', parentId: null, kind: 'folder', modified: '2026-11-30' },
  { id: 'web', name: 'Website', parentId: 'projects', kind: 'folder', modified: '2026-12-18' },
  { id: 'brand', name: 'Brand', parentId: 'projects', kind: 'folder', modified: '2026-12-02' },
  ...[1, 2, 3, 4, 5].map<FileEntry>((n) => ({
    id: `photo-${n}`,
    name: `gallery-${n}.png`,
    parentId: n < 4 ? null : 'photos',
    kind: 'file',
    size: (1.2 + n * 0.7) * MB,
    type: 'image/png',
    modified: `2026-12-${String(20 - n).padStart(2, '0')}`,
    preview: `/img/gallery-${n}.png`,
  })),
  {
    id: 'plan',
    name: 'Launch plan.pdf',
    parentId: null,
    kind: 'file',
    size: 2.4 * MB,
    type: 'application/pdf',
    modified: '2026-12-15',
  },
  {
    id: 'budget',
    name: 'Budget 2027.xlsx',
    parentId: null,
    kind: 'file',
    size: 820 * 1024,
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    modified: '2026-12-09',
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
  open,
  ...props
}: { entry: FileEntry; open?: boolean } & React.ComponentProps<typeof FileIcon>) {
  const type = entry.type ?? ''
  if (entry.kind === 'folder')
    return open ? <FolderOpenIcon {...props} /> : <FolderIcon {...props} />
  if (type.startsWith('image/')) return <FileImageIcon {...props} />
  if (type.startsWith('video/')) return <FileVideoIcon {...props} />
  if (/sheet|excel|csv/.test(type)) return <FileSpreadsheetIcon {...props} />
  if (/pdf|text|word|document/.test(type)) return <FileTextIcon {...props} />
  return <FileIcon {...props} />
}

/** Sorted with folders first, the way every file manager does it, and ties broken by name. */
function sortEntries(
  list: FileEntry[],
  key: FilesSortKey,
  dir: 1 | -1,
  count: (id: string) => number,
) {
  const byName = (a: FileEntry, b: FileEntry) =>
    a.name.localeCompare(b.name, undefined, { numeric: true })
  const sizeOf = (e: FileEntry) => (e.kind === 'folder' ? count(e.id) : (e.size ?? 0))
  const compare = (a: FileEntry, b: FileEntry) =>
    key === 'modified'
      ? new Date(a.modified ?? 0).getTime() - new Date(b.modified ?? 0).getTime()
      : key === 'size'
        ? sizeOf(a) - sizeOf(b)
        : key === 'kind'
          ? (a.type ?? '').localeCompare(b.type ?? '')
          : 0
  return [...list].sort((a, b) =>
    a.kind !== b.kind ? (a.kind === 'folder' ? -1 : 1) : (compare(a, b) || byName(a, b)) * dir,
  )
}

/** Pretends to send a file, in uneven steps. Stops when the signal aborts. */
function simulate(size: number, { signal, onProgress }: FilesUploadContext) {
  return new Promise<void>((resolve, reject) => {
    let progress = 0
    const perTick = Math.min(0.25, Math.max(0.05, (0.8 * MB) / Math.max(size, 1)))
    const id = setInterval(() => {
      progress = Math.min(1, progress + perTick * (0.5 + Math.random()))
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

interface Upload {
  id: string
  name: string
  progress: number
  error?: boolean
}

let counter = 0
const nextId = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${++counter}`

/**
 * A file manager: a folder tree beside the current folder, breadcrumbs, grid or list, sorting,
 * selection with Shift, Ctrl and a rubber band, files dragged onto folders, uploads dropped
 * from the desktop with progress, a right click menu to rename, move and delete, and a panel
 * with the details of what is selected. Every action has a keyboard path. The block keeps its
 * own copy of `items` and reports each change through a callback.
 */
function Files01({
  title = 'Files',
  items: initialItems = defaultItems,
  defaultFolder = null,
  defaultView = 'grid',
  upload,
  onOpen,
  onRename,
  onMove,
  onDelete,
  onUploaded,
  labels: labelsProp,
  className,
  ...props
}: Files01Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const id = React.useId()
  const rootId = `${id}-root`
  const [entries, setEntries] = React.useState(initialItems)
  const [folder, setFolder] = React.useState<string | null>(defaultFolder)
  const [view, setView] = React.useState(defaultView)
  const [sortKey, setSortKey] = React.useState<FilesSortKey>('name')
  const [sortDir, setSortDir] = React.useState<1 | -1>(1)
  const [selected, setSelected] = React.useState<string[]>([])
  const [focusId, setFocusId] = React.useState<string | null>(null)
  const [renaming, setRenaming] = React.useState<string | null>(null)
  const [dragging, setDragging] = React.useState<string[]>([])
  const [uploads, setUploads] = React.useState<Upload[]>([])
  const [band, setBand] = React.useState<{ x: number; y: number; w: number; h: number } | null>(
    null,
  )
  const [announcement, setAnnouncement] = React.useState('')
  const [expanded, setExpanded] = React.useState<string[]>(() => [rootId])

  const listRef = React.useRef<HTMLDivElement>(null)
  const anchor = React.useRef<string | null>(null)
  const dragIds = React.useRef<string[]>([])
  const bandStart = React.useRef<{ x: number; y: number; base: string[]; moved: boolean } | null>(
    null,
  )
  const focusAfterNav = React.useRef(false)
  const controllers = React.useRef(new Map<string, AbortController>())

  const byId = React.useMemo(() => new Map(entries.map((e) => [e.id, e])), [entries])
  const childCount = (folderId: string) => entries.filter((e) => e.parentId === folderId).length
  const visible = sortEntries(
    entries.filter((e) => e.parentId === folder),
    sortKey,
    sortDir,
    childCount,
  )
  const visibleIds = visible.map((e) => e.id)
  const selectedSet = new Set(selected)
  const folderName = (folderId: string | null) =>
    folderId === null ? labels.root : (byId.get(folderId)?.name ?? labels.root)

  const path: FileEntry[] = []
  for (
    let at = folder ? byId.get(folder) : undefined;
    at;
    at = at.parentId ? byId.get(at.parentId) : undefined
  ) {
    path.unshift(at)
  }

  /** Whether `ids` can all go into `target`: never into themselves or anything inside them. */
  const canMove = (ids: string[], target: string | null) =>
    ids.length > 0 &&
    ids.every((moving) => {
      const entry = byId.get(moving)
      if (!entry || entry.parentId === target) return false
      for (let at = target; at; at = byId.get(at)?.parentId ?? null) if (at === moving) return false
      return true
    })

  const navigate = (next: string | null, focusList = false) => {
    if (next === folder) return
    setFolder(next)
    setSelected([])
    setFocusId(null)
    setRenaming(null)
    anchor.current = null
    focusAfterNav.current = focusList
    // The tree opens down to the folder, so it can be seen there.
    const opens = [rootId]
    for (let at = next; at; at = byId.get(at)?.parentId ?? null) opens.push(at)
    setExpanded((list) => [...new Set([...list, ...opens])])
  }

  // biome-ignore lint/correctness/useExhaustiveDependencies: runs when the folder changes, to focus its contents
  React.useLayoutEffect(() => {
    if (!focusAfterNav.current) return
    focusAfterNav.current = false
    const first = listRef.current?.querySelector<HTMLElement>('[role=option]')
    ;(first ?? listRef.current)?.focus()
  }, [folder])

  const say = (text: string) => setAnnouncement(text)
  const tileOf = (target: string) =>
    Array.from(listRef.current?.querySelectorAll<HTMLElement>('[role=option]') ?? []).find(
      (tile) => tile.dataset.fileId === target,
    )

  const move = (ids: string[], target: string | null) => {
    if (!canMove(ids, target)) return
    setEntries((list) => list.map((e) => (ids.includes(e.id) ? { ...e, parentId: target } : e)))
    setSelected((list) => list.filter((s) => !ids.includes(s)))
    say(labels.moved.replace('{count}', String(ids.length)).replace('{folder}', folderName(target)))
    onMove?.(ids, target)
  }

  const remove = (ids: string[]) => {
    const gone = new Set(ids)
    // A folder takes what is inside it along.
    let grew = true
    while (grew) {
      grew = false
      for (const e of entries) {
        if (e.parentId && gone.has(e.parentId) && !gone.has(e.id)) {
          gone.add(e.id)
          grew = true
        }
      }
    }
    // Focus moves to the neighbour of the first deleted item, instead of falling to the page.
    const at = visibleIds.findIndex((v) => gone.has(v))
    const neighbour =
      visibleIds.slice(at).find((v) => !gone.has(v)) ??
      visibleIds
        .slice(0, at)
        .reverse()
        .find((v) => !gone.has(v))
    setEntries((list) => list.filter((e) => !gone.has(e.id)))
    setSelected([])
    say(labels.deleted.replace('{count}', String(ids.length)))
    onDelete?.(ids)
    requestAnimationFrame(() => {
      ;((neighbour && tileOf(neighbour)) || listRef.current)?.focus()
    })
  }

  const rename = (target: string, name: string) => {
    setRenaming(null)
    const clean = name.trim()
    const entry = byId.get(target)
    if (entry && clean && clean !== entry.name) {
      setEntries((list) => list.map((e) => (e.id === target ? { ...e, name: clean } : e)))
      onRename?.(target, clean)
    }
    requestAnimationFrame(() => tileOf(target)?.focus())
  }

  const open = (entry: FileEntry) => {
    if (entry.kind === 'folder') navigate(entry.id, true)
    else onOpen?.(entry)
  }

  const select = (target: string, how: 'replace' | 'toggle' | 'range') => {
    setFocusId(target)
    if (how === 'range' && anchor.current && visibleIds.includes(anchor.current)) {
      const a = visibleIds.indexOf(anchor.current)
      const b = visibleIds.indexOf(target)
      setSelected(visibleIds.slice(Math.min(a, b), Math.max(a, b) + 1))
      return
    }
    anchor.current = target
    if (how === 'toggle') {
      setSelected(
        selectedSet.has(target) ? selected.filter((s) => s !== target) : [...selected, target],
      )
    } else {
      setSelected([target])
    }
  }

  // -- uploads ----------------------------------------------------------------------------

  const uploadRef = React.useRef(upload)
  const onUploadedRef = React.useRef(onUploaded)
  React.useLayoutEffect(() => {
    uploadRef.current = upload
    onUploadedRef.current = onUploaded
  })
  React.useEffect(() => {
    const running = controllers.current
    return () => {
      for (const controller of running.values()) controller.abort()
    }
  }, [])

  const startUpload = async (file: File, folderId: string | null) => {
    const uploadId = nextId('upload')
    const controller = new AbortController()
    controllers.current.set(uploadId, controller)
    const { signal } = controller
    const patch = (next: Partial<Upload>) =>
      setUploads((list) => list.map((u) => (u.id === uploadId ? { ...u, ...next } : u)))
    setUploads((list) => [...list, { id: uploadId, name: file.name, progress: 0 }])
    const context = {
      folderId,
      signal,
      onProgress: (p: number) => {
        if (!signal.aborted) patch({ progress: Math.max(0, Math.min(1, p)) })
      },
    }
    try {
      const send = uploadRef.current
      const extra = send ? await send(file, context) : await simulate(file.size, context)
      if (signal.aborted) return
      const entry: FileEntry = {
        id: nextId('file'),
        name: file.name,
        parentId: folderId,
        kind: 'file',
        size: file.size,
        type: file.type,
        modified: new Date().toISOString(),
        ...(extra && typeof extra === 'object' ? (extra as Partial<FileEntry>) : {}),
      }
      setEntries((list) => [...list, entry])
      setUploads((list) => list.filter((u) => u.id !== uploadId))
      say(labels.uploaded.replace('{name}', file.name))
      onUploadedRef.current?.(entry)
    } catch {
      if (signal.aborted) return
      patch({ error: true })
      say(`${file.name}: ${labels.failed}`)
    } finally {
      controllers.current.delete(uploadId)
    }
  }

  const cancelUpload = (uploadId: string) => {
    controllers.current.get(uploadId)?.abort()
    controllers.current.delete(uploadId)
    setUploads((list) => list.filter((u) => u.id !== uploadId))
  }

  const zone = useDropZone({
    onDrop: (files) => {
      for (const file of files) void startUpload(file, folder)
    },
  })

  // -- keyboard -----------------------------------------------------------------------------

  /** How many tiles fit in a row of the grid, read from where they wrap. */
  const columns = () => {
    if (view === 'list') return 1
    const tiles = Array.from(listRef.current?.querySelectorAll<HTMLElement>('[role=option]') ?? [])
    const top = tiles[0]?.offsetTop
    const count = tiles.findIndex((t) => t.offsetTop !== top)
    return count === -1 ? Math.max(1, tiles.length) : count
  }

  const focusEntry = (target: string | undefined, event: React.KeyboardEvent) => {
    if (!target) return
    if (event.shiftKey) {
      anchor.current ??= focusId
      select(target, 'range')
    } else if (event.ctrlKey || event.metaKey) {
      setFocusId(target)
    } else {
      select(target, 'replace')
    }
    tileOf(target)?.focus()
  }

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement
    // The rename field keeps its own keys.
    if (target.tagName === 'INPUT') return
    const current = target.dataset.fileId
    const at = current ? visibleIds.indexOf(current) : -1
    const entry = current ? byId.get(current) : undefined
    const ctrl = event.ctrlKey || event.metaKey
    let handled = true
    switch (event.key) {
      case 'ArrowRight':
        if (view === 'grid') focusEntry(visibleIds[at + 1], event)
        else handled = false
        break
      case 'ArrowLeft':
        if (view === 'grid') focusEntry(visibleIds[at - 1], event)
        else handled = false
        break
      case 'ArrowDown':
        focusEntry(visibleIds[at === -1 ? 0 : at + columns()], event)
        break
      case 'ArrowUp':
        if (event.altKey) {
          if (folder) navigate(byId.get(folder)?.parentId ?? null, true)
        } else focusEntry(visibleIds[at - columns()], event)
        break
      case 'Home':
        focusEntry(visibleIds[0], event)
        break
      case 'End':
        focusEntry(visibleIds[visibleIds.length - 1], event)
        break
      case 'Backspace':
        if (folder) navigate(byId.get(folder)?.parentId ?? null, true)
        break
      case 'Enter':
        if (entry) open(entry)
        break
      case ' ':
        if (current) select(current, ctrl ? 'toggle' : event.shiftKey ? 'range' : 'replace')
        break
      case 'Delete':
        if (selected.length) remove(selected)
        break
      case 'F2':
        if (current) setRenaming(current)
        break
      case 'Escape':
        if (selected.length) setSelected([])
        else handled = false
        break
      default:
        if (ctrl && event.key.toLowerCase() === 'a') setSelected(visibleIds)
        else handled = false
    }
    if (handled) event.preventDefault()
  }

  // -- rubber band --------------------------------------------------------------------------

  const bandDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (view !== 'grid' || event.button !== 0 || event.pointerType === 'touch') return
    if ((event.target as HTMLElement).closest('[role=option]')) return
    event.currentTarget.setPointerCapture?.(event.pointerId)
    const add = event.shiftKey || event.ctrlKey || event.metaKey
    bandStart.current = {
      x: event.clientX,
      y: event.clientY,
      base: add ? selected : [],
      moved: false,
    }
  }

  const bandMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const start = bandStart.current
    const list = listRef.current
    if (!start || !list) return
    if (!start.moved && Math.hypot(event.clientX - start.x, event.clientY - start.y) < 4) return
    start.moved = true
    const box = list.getBoundingClientRect()
    const left = Math.min(start.x, event.clientX)
    const top = Math.min(start.y, event.clientY)
    const right = Math.max(start.x, event.clientX)
    const bottom = Math.max(start.y, event.clientY)
    setBand({ x: left - box.left, y: top - box.top, w: right - left, h: bottom - top })
    const hits: string[] = []
    for (const tile of list.querySelectorAll<HTMLElement>('[role=option]')) {
      const r = tile.getBoundingClientRect()
      if (r.right > left && r.left < right && r.bottom > top && r.top < bottom) {
        hits.push(tile.dataset.fileId as string)
      }
    }
    setSelected([...new Set([...start.base, ...hits])])
  }

  const bandUp = () => {
    const start = bandStart.current
    bandStart.current = null
    setBand(null)
    // A plain click on the empty space clears the selection.
    if (start && !start.moved) setSelected(start.base)
  }

  // -- menus --------------------------------------------------------------------------------

  const folders = entries.filter((e) => e.kind === 'folder')
  const actionsFor = (entry: FileEntry): ContextMenuAction[] => {
    // A right click on something unselected selects it, like a desktop file manager.
    const ids = selectedSet.has(entry.id) ? selected : [entry.id]
    if (!selectedSet.has(entry.id)) select(entry.id, 'replace')
    const destinations = [null, ...folders.map((f) => f.id)].filter((f) => canMove(ids, f))
    return [
      ids.length === 1 && { id: 'open', label: labels.open, onSelect: () => open(entry) },
      ids.length === 1 && {
        id: 'rename',
        label: labels.rename,
        shortcut: 'F2',
        onSelect: () => setRenaming(entry.id),
      },
      destinations.length > 0 && {
        type: 'sub',
        id: 'move',
        label: labels.moveTo,
        actions: destinations.map((f) => ({
          id: f ?? rootId,
          label: folderName(f),
          icon: f === null ? <HardDriveIcon /> : <FolderIcon />,
          onSelect: () => move(ids, f),
        })),
      },
      'separator',
      {
        id: 'delete',
        label: labels.delete,
        shortcut: 'Del',
        variant: 'destructive',
        onSelect: () => remove(ids),
      },
    ]
  }

  // -- tree ---------------------------------------------------------------------------------

  const dropAccepts = (target: string | null) => (dragId: string) =>
    canMove(dragging.length ? dragging : [dragId], target)

  const toTree = (parent: string | null): TreeNode[] =>
    sortEntries(
      folders.filter((f) => f.parentId === parent),
      'name',
      1,
      childCount,
    ).map((f) => {
      const children = toTree(f.id)
      return {
        id: f.id,
        textValue: f.name,
        label: <FolderTarget id={f.id} accepts={dropAccepts(f.id)} label={f.name} />,
        children: children.length ? children : undefined,
      }
    })

  const tree: TreeNode[] = [
    {
      id: rootId,
      textValue: labels.root,
      label: <FolderTarget id={rootId} accepts={dropAccepts(null)} label={labels.root} />,
      icon: <HardDriveIcon />,
      children: toTree(null),
    },
  ]

  const tabbable =
    focusId && visibleIds.includes(focusId)
      ? focusId
      : (visibleIds.find((v) => selectedSet.has(v)) ?? visibleIds[0])

  const single = selected.length === 1 ? byId.get(selected[0] as string) : undefined
  const selectedBytes = selected.reduce((sum, s) => sum + (byId.get(s)?.size ?? 0), 0)

  return (
    <section
      data-slot="block-files-01"
      aria-labelledby={`${id}-title`}
      className={cn('@container w-full', className)}
      {...props}
    >
      <ContextMenuProvider>
        <div className="mx-auto max-w-6xl px-4 py-10 @xl:px-6">
          <div className="overflow-clip rounded-2xl border bg-card shadow-sm">
            <div className="flex flex-wrap items-center gap-3 border-b px-4 py-3">
              <h2 id={`${id}-title`} className="me-auto text-subheading">
                {title}
              </h2>
              <Select value={sortKey} onValueChange={(value) => setSortKey(value as FilesSortKey)}>
                <SelectTrigger size="sm" aria-label={labels.sortBy} className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(['name', 'modified', 'size', 'kind'] as const).map((key) => (
                    <SelectItem key={key} value={key}>
                      {labels[key]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button
                variant="outline"
                size="icon"
                className="size-8"
                aria-label={sortDir === 1 ? labels.ascending : labels.descending}
                onClick={() => setSortDir(sortDir === 1 ? -1 : 1)}
              >
                {sortDir === 1 ? <ArrowUpIcon aria-hidden /> : <ArrowDownIcon aria-hidden />}
              </Button>
              <SegmentedControl
                size="sm"
                aria-label={labels.view}
                value={view}
                onValueChange={(value) => setView(value as 'grid' | 'list')}
              >
                <SegmentedControlItem value="grid" aria-label={labels.grid}>
                  <LayoutGridIcon aria-hidden />
                </SegmentedControlItem>
                <SegmentedControlItem value="list" aria-label={labels.list}>
                  <ListIcon aria-hidden />
                </SegmentedControlItem>
              </SegmentedControl>
              <Button size="sm" onClick={zone.open}>
                <UploadCloudIcon aria-hidden />
                {labels.upload}
              </Button>
              <input {...zone.getInputProps()} />
            </div>

            <div className="grid @3xl:grid-cols-[13rem_minmax(0,1fr)] @5xl:grid-cols-[13rem_minmax(0,1fr)_16rem]">
              <nav aria-label={labels.folders} className="hidden border-e p-2 @3xl:block">
                <TreeView
                  data={tree}
                  selected={[folder ?? rootId]}
                  onSelectedChange={(ids) => {
                    const next = ids[0]
                    if (next) navigate(next === rootId ? null : next)
                  }}
                  expanded={expanded}
                  onExpandedChange={setExpanded}
                  renderIcon={(_, state) => (state.expanded ? <FolderOpenIcon /> : <FolderIcon />)}
                  aria-label={labels.folders}
                />
              </nav>

              <div
                {...zone.getZoneProps()}
                className="group/zone relative flex min-h-96 min-w-0 flex-col"
              >
                <Breadcrumb className="border-b px-4 py-2.5">
                  <BreadcrumbList>
                    {[null, ...path.map((p) => p.id)].map((crumb, i, all) => {
                      const last = i === all.length - 1
                      return (
                        <React.Fragment key={crumb ?? rootId}>
                          {i > 0 && <BreadcrumbSeparator />}
                          <BreadcrumbItem>
                            {last ? (
                              <BreadcrumbPage>{folderName(crumb)}</BreadcrumbPage>
                            ) : (
                              <BreadcrumbLink asChild>
                                <button type="button" onClick={() => navigate(crumb)}>
                                  {folderName(crumb)}
                                </button>
                              </BreadcrumbLink>
                            )}
                          </BreadcrumbItem>
                        </React.Fragment>
                      )
                    })}
                  </BreadcrumbList>
                </Breadcrumb>

                {view === 'list' && visible.length > 0 && (
                  <div
                    aria-hidden
                    className="grid grid-cols-[minmax(0,1fr)_5rem] gap-3 border-b px-6 py-2 text-muted-foreground text-xs @2xl:grid-cols-[minmax(0,1fr)_8rem_5rem]"
                  >
                    <span>{labels.name}</span>
                    <span className="hidden @2xl:block">{labels.modified}</span>
                    <span className="text-end">{labels.size}</span>
                  </div>
                )}

                <div
                  ref={listRef}
                  role="listbox"
                  aria-multiselectable
                  aria-label={folderName(folder)}
                  aria-orientation={view === 'list' ? 'vertical' : undefined}
                  tabIndex={visible.length ? -1 : 0}
                  onKeyDown={handleKeyDown}
                  onPointerDown={bandDown}
                  onPointerMove={bandMove}
                  onPointerUp={bandUp}
                  onPointerCancel={bandUp}
                  className={cn(
                    'relative flex-1 select-none p-3 outline-none focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:ring-inset',
                    view === 'grid'
                      ? 'grid content-start grid-cols-[repeat(auto-fill,minmax(7.5rem,1fr))] gap-2'
                      : 'flex flex-col gap-0.5',
                  )}
                >
                  {visible.map((entry) => (
                    <FileTile
                      key={entry.id}
                      entry={entry}
                      view={view}
                      labels={labels}
                      selected={selectedSet.has(entry.id)}
                      tabbable={entry.id === tabbable}
                      renaming={renaming === entry.id}
                      faded={dragging.length > 1 && dragging.includes(entry.id)}
                      carrying={dragging.length}
                      count={entry.kind === 'folder' ? childCount(entry.id) : undefined}
                      accepts={entry.kind === 'folder' ? dropAccepts(entry.id) : undefined}
                      actions={() => actionsFor(entry)}
                      onClick={(event) =>
                        select(
                          entry.id,
                          event.shiftKey
                            ? 'range'
                            : event.ctrlKey || event.metaKey
                              ? 'toggle'
                              : 'replace',
                        )
                      }
                      onOpen={() => open(entry)}
                      onFocus={() => setFocusId(entry.id)}
                      onRename={(name) => rename(entry.id, name)}
                      onDragStart={() => {
                        const ids = selectedSet.has(entry.id) ? selected : [entry.id]
                        dragIds.current = ids
                        setDragging(ids)
                      }}
                      onDragDone={(targetId) => {
                        const ids = dragIds.current
                        dragIds.current = []
                        setDragging([])
                        if (targetId === rootId) move(ids, null)
                        else if (targetId && byId.get(targetId)?.kind === 'folder') {
                          move(ids, targetId)
                        }
                      }}
                    />
                  ))}
                  {visible.length === 0 && uploads.length === 0 && (
                    <p className="col-span-full flex flex-col items-center gap-3 py-16 text-center text-muted-foreground text-sm">
                      <FolderOpenIcon aria-hidden className="size-8" />
                      {labels.empty}
                    </p>
                  )}
                  {band && (
                    <span
                      aria-hidden
                      className="pointer-events-none absolute z-(--z-raised,10) rounded-sm border border-primary bg-primary/10"
                      style={{ left: band.x, top: band.y, width: band.w, height: band.h }}
                    />
                  )}
                </div>

                {uploads.length > 0 && (
                  <ul aria-label={labels.uploading} className="flex flex-col gap-2 border-t p-3">
                    {uploads.map((u) => (
                      <li key={u.id} className="flex items-center gap-3 text-sm">
                        <UploadCloudIcon
                          aria-hidden
                          className="size-4 shrink-0 text-muted-foreground"
                        />
                        <span className="w-40 truncate">{u.name}</span>
                        {u.error ? (
                          <span className="flex-1 text-destructive text-xs">{labels.failed}</span>
                        ) : (
                          <Progress
                            value={Math.round(u.progress * 100)}
                            aria-label={u.name}
                            className="h-1.5 flex-1"
                          />
                        )}
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-7"
                          aria-label={`${labels.cancel} ${u.name}`}
                          onClick={() => cancelUpload(u.id)}
                        >
                          <XIcon aria-hidden />
                        </Button>
                      </li>
                    ))}
                  </ul>
                )}

                {zone.isOver && (
                  <div
                    aria-hidden
                    className="pointer-events-none absolute inset-2 z-(--z-raised,10) flex items-center justify-center rounded-xl border-2 border-primary border-dashed bg-background/80 font-medium text-sm backdrop-blur-sm"
                  >
                    <UploadCloudIcon className="me-2 size-5" />
                    {labels.dropHere.replace('{folder}', folderName(folder))}
                  </div>
                )}
              </div>

              <aside
                aria-label={labels.details}
                className="border-t p-4 @3xl:col-span-2 @5xl:col-span-1 @5xl:border-s @5xl:border-t-0"
              >
                <h3 className="mb-3 font-medium text-muted-foreground text-xs uppercase tracking-wide">
                  {labels.details}
                </h3>
                {single ? (
                  <Details
                    entry={single}
                    labels={labels}
                    location={folderName(single.parentId)}
                    count={single.kind === 'folder' ? childCount(single.id) : 0}
                  />
                ) : selected.length > 1 ? (
                  <p className="text-sm">
                    <span className="font-medium">
                      {labels.selected.replace('{count}', String(selected.length))}
                    </span>
                    {selectedBytes > 0 && (
                      <span className="text-muted-foreground"> · {formatBytes(selectedBytes)}</span>
                    )}
                  </p>
                ) : (
                  <p className="text-muted-foreground text-sm">{labels.noSelection}</p>
                )}
              </aside>
            </div>
          </div>
        </div>
        <div role="status" aria-live="polite" className="sr-only">
          {announcement}
        </div>
      </ContextMenuProvider>
    </section>
  )
}

/** A folder in the tree that takes files dragged onto its row. */
function FolderTarget({
  id,
  label,
  accepts,
}: {
  id: string
  label: string
  accepts: (dragId: string) => boolean
}) {
  const target = useDropTarget({ id, accepts })
  return (
    <span
      ref={(node) => target.ref(node?.closest<HTMLElement>('[data-slot=tree-view-row]') ?? node)}
      data-over={target.isOver || undefined}
      className="-mx-1 rounded px-1 py-0.5 transition-colors data-over:bg-primary/15 data-over:text-primary"
    >
      {label}
    </span>
  )
}

interface FileTileProps {
  entry: FileEntry
  view: 'grid' | 'list'
  labels: Files01Labels
  selected: boolean
  tabbable: boolean
  renaming: boolean
  /** Picked up along with another tile. */
  faded: boolean
  /** How many tiles the current drag carries. */
  carrying: number
  /** Items in a folder. */
  count?: number
  /** Given for folders, which take dropped tiles. */
  accepts?: (dragId: string) => boolean
  actions: () => ContextMenuAction[]
  onClick: (event: React.MouseEvent) => void
  onOpen: () => void
  onFocus: () => void
  onRename: (name: string) => void
  onDragStart: () => void
  onDragDone: (targetId: string | null) => void
}

function FileTile({
  entry,
  view,
  labels,
  selected,
  tabbable,
  renaming,
  faded,
  carrying,
  count,
  accepts,
  actions,
  onClick,
  onOpen,
  onFocus,
  onRename,
  onDragStart,
  onDragDone,
}: FileTileProps) {
  const folder = entry.kind === 'folder'
  const dropped = React.useRef<string | null>(null)
  // A drag ends in a click on the tile; this keeps it from changing the selection.
  const justDragged = React.useRef(false)
  const drag = useDraggable({
    id: entry.id,
    activationDistance: 6,
    onStart: onDragStart,
    onDropOn: (targetId) => {
      dropped.current = targetId
    },
    onEnd: () => {
      justDragged.current = true
      drag.setPosition({ x: 0, y: 0 })
      onDragDone(dropped.current)
      dropped.current = null
    },
    onCancel: () => {
      justDragged.current = true
      onDragDone(null)
    },
  })
  const target = useDropTarget({
    id: entry.id,
    accepts: accepts ?? (() => false),
    disabled: !accepts,
  })
  const menu = useContextMenu({ actions })
  const element = drag.getElementProps()
  const handle = drag.getHandleProps()
  const size = folder ? labels.items(count ?? 0) : formatBytes(entry.size ?? 0)

  const name = renaming ? (
    <RenameField name={entry.name} folder={folder} label={labels.rename} onDone={onRename} />
  ) : (
    <span className="truncate" title={entry.name}>
      {entry.name}
    </span>
  )

  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: the listbox handles keys for every option
    <div
      ref={(node) => {
        element.ref(node)
        target.ref(node)
      }}
      role="option"
      aria-selected={selected}
      aria-label={folder ? `${entry.name}, ${labels.folder}` : entry.name}
      data-file-id={entry.id}
      data-selected={selected || undefined}
      data-dragging={element['data-dragging']}
      data-over={target.isOver || undefined}
      tabIndex={tabbable ? 0 : -1}
      style={element.style}
      {...menu}
      onPointerDown={(event) => {
        justDragged.current = false
        menu.onPointerDown(event)
        // Touch long-presses open the menu instead, which has Move to.
        if (event.pointerType !== 'touch') handle.onPointerDown(event)
      }}
      onClick={(event) => {
        if (justDragged.current) {
          justDragged.current = false
          return
        }
        onClick(event)
      }}
      onDoubleClick={onOpen}
      onFocus={(event) => {
        if (event.target === event.currentTarget) onFocus()
      }}
      className={cn(
        'group/tile relative cursor-default rounded-lg text-sm outline-none transition-[background-color,box-shadow,opacity,transform] duration-(--duration-fast,150ms) hover:bg-accent/60 focus-visible:ring-2 focus-visible:ring-ring/60 data-selected:bg-primary/10 data-selected:ring-1 data-selected:ring-primary/40 data-over:bg-primary/15 data-over:ring-2 data-over:ring-primary motion-reduce:transition-none',
        // Lifted above everything, opaque and shrunk, so the folder under it shows its highlight.
        'data-dragging:z-(--z-overlay,50) data-dragging:scale-75 data-dragging:bg-card! data-dragging:opacity-90 data-dragging:shadow-lg data-dragging:ring-1 data-dragging:ring-border',
        faded && 'not-data-dragging:opacity-50',
        view === 'grid'
          ? 'flex flex-col items-center gap-2 p-2 text-center'
          : 'grid grid-cols-[minmax(0,1fr)_5rem] items-center gap-3 px-3 py-1.5 @2xl:grid-cols-[minmax(0,1fr)_8rem_5rem]',
      )}
    >
      {view === 'grid' ? (
        <>
          <span className="flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-md bg-muted/60">
            {entry.preview ? (
              <img
                src={entry.preview}
                alt=""
                draggable={false}
                className="size-full object-cover"
              />
            ) : (
              <EntryIcon
                entry={entry}
                open={false}
                aria-hidden
                className={cn(
                  'size-8',
                  folder ? 'fill-primary/15 text-primary' : 'text-muted-foreground',
                )}
              />
            )}
          </span>
          <span className="flex w-full min-w-0 flex-col">
            {name}
            <span className="text-muted-foreground text-xs">{size}</span>
          </span>
        </>
      ) : (
        <>
          <span className="flex min-w-0 items-center gap-2">
            <EntryIcon
              entry={entry}
              aria-hidden
              className={cn(
                'size-4 shrink-0',
                folder ? 'fill-primary/15 text-primary' : 'text-muted-foreground',
              )}
            />
            {name}
          </span>
          <span className="hidden text-muted-foreground @2xl:block">
            {formatDate(entry.modified)}
          </span>
          <span className="text-end text-muted-foreground tabular-nums">{size}</span>
        </>
      )}
      {element['data-dragging'] !== undefined && carrying > 1 && (
        <span
          aria-hidden
          className="absolute -top-2 -right-2 flex size-6 items-center justify-center rounded-full bg-primary font-medium text-primary-foreground text-xs tabular-nums shadow"
        >
          {carrying}
        </span>
      )}
    </div>
  )
}

/** The name, editable in place. Enter or leaving the field keeps it, Escape puts it back. */
function RenameField({
  name,
  folder,
  label,
  onDone,
}: {
  name: string
  folder: boolean
  label: string
  onDone: (name: string) => void
}) {
  // Enter and the blur that follows would both report it.
  const done = React.useRef(false)
  const finish = (value: string) => {
    if (done.current) return
    done.current = true
    onDone(value)
  }
  return (
    <input
      // biome-ignore lint/a11y/noAutofocus: the field appears because someone asked to rename
      autoFocus
      defaultValue={name}
      aria-label={label}
      onFocus={(e) => {
        // Select the name without its extension, which is what people usually change.
        const dot = name.lastIndexOf('.')
        e.currentTarget.setSelectionRange(0, folder || dot <= 0 ? name.length : dot)
      }}
      onKeyDown={(e) => {
        e.stopPropagation()
        if (e.key === 'Enter') finish(e.currentTarget.value)
        if (e.key === 'Escape') finish(name)
      }}
      onBlur={(e) => finish(e.currentTarget.value)}
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
      onDoubleClick={(e) => e.stopPropagation()}
      className="w-full min-w-0 rounded-sm border border-ring bg-background px-1 text-sm outline-none"
    />
  )
}

function Details({
  entry,
  labels,
  location,
  count,
}: {
  entry: FileEntry
  labels: Files01Labels
  location: string
  count: number
}) {
  const folder = entry.kind === 'folder'
  const dot = entry.name.lastIndexOf('.')
  const ext = dot > 0 ? entry.name.slice(dot + 1) : ''
  const rows: [string, string][] = [
    [labels.kind, folder ? labels.folder : ext ? ext.toUpperCase() : labels.file],
    [labels.size, folder ? labels.items(count) : formatBytes(entry.size ?? 0)],
    [labels.modified, formatDate(entry.modified)],
    [labels.location, location],
  ]
  return (
    // Under the folder, the preview sits beside the facts instead of filling the width.
    <div className="grid gap-4 @3xl:grid-cols-[10rem_minmax(0,1fr)] @3xl:items-start @5xl:grid-cols-1">
      <div className="flex aspect-[4/3] items-center justify-center overflow-hidden rounded-lg border bg-muted/50 @3xl:row-span-2 @5xl:row-span-1">
        {entry.preview ? (
          <img src={entry.preview} alt={entry.name} className="size-full object-cover" />
        ) : (
          <EntryIcon
            entry={entry}
            aria-hidden
            className={cn(
              'size-12',
              folder ? 'fill-primary/15 text-primary' : 'text-muted-foreground',
            )}
          />
        )}
      </div>
      <p className="break-words font-medium text-sm">{entry.name}</p>
      <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1.5 text-sm">
        {rows.map(([term, value]) => (
          <React.Fragment key={term}>
            <dt className="text-muted-foreground">{term}</dt>
            <dd className="truncate text-end">{value}</dd>
          </React.Fragment>
        ))}
      </dl>
    </div>
  )
}

export { Files01 }
