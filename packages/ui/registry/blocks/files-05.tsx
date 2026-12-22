'use client'

import {
  FileIcon,
  FileImageIcon,
  FileSpreadsheetIcon,
  FileTextIcon,
  FileVideoIcon,
  FolderIcon,
  PinIcon,
  PresentationIcon,
  StarIcon,
} from 'lucide-react'
import * as React from 'react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { AvatarGroup } from '@/components/ui/avatar-group'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { cn } from '@/lib/utils'

export interface HomePerson {
  name: string
  /** A photo URL. Without one the initials show. */
  src?: string
}

export interface HomeFolder {
  id: string
  name: string
  /** How many items it holds. */
  items: number
  /** People with access. */
  members?: HomePerson[]
  pinned?: boolean
  /** Any CSS color for the folder icon. Default the primary color. */
  color?: string
}

export interface HomeFile {
  id: string
  name: string
  /** MIME type, for the icon. */
  type?: string
  owner: HomePerson
  /** Everyone with access, shown as avatars. */
  people?: HomePerson[]
  /** Someone else's file shared with you. */
  shared?: boolean
  /** When you last opened it, as an ISO date. Recent sorts by it. */
  opened?: string
  /** When it was shared with you, as an ISO date. */
  sharedAt?: string
  starred?: boolean
}

export interface HomeActivity {
  id: string
  person: HomePerson
  /** What they did, like "edited" or "commented on". */
  action: string
  /** The file or folder, by name. */
  target: string
  /** ISO date. */
  time: string
}

export interface Files05Labels {
  folders: string
  recent: string
  shared: string
  starred: string
  activity: string
  pin: string
  star: string
  today: string
  yesterday: string
  earlier: string
  emptyStarred: string
  emptyShared: string
  /** The size of a folder, by what is in it. */
  items: (count: number) => string
  /** Under a recent file, with the relative time. */
  youOpened: (when: string) => string
  /** Under a shared file, with who shared it and the relative time. */
  sharedBy: (name: string, when: string) => string
}

export interface Files05Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  title?: React.ReactNode
  folders?: HomeFolder[]
  files?: HomeFile[]
  activity?: HomeActivity[]
  /** The moment relative times are measured from. Defaults to now. */
  now?: Date
  onOpen?: (file: HomeFile) => void
  onOpenFolder?: (folder: HomeFolder) => void
  onStar?: (id: string, starred: boolean) => void
  onPin?: (id: string, pinned: boolean) => void
  labels?: Partial<Files05Labels>
}

const defaultLabels: Files05Labels = {
  folders: 'Folders',
  recent: 'Recent',
  shared: 'Shared with me',
  starred: 'Starred',
  activity: 'Activity',
  pin: 'Pin',
  star: 'Star',
  today: 'Today',
  yesterday: 'Yesterday',
  earlier: 'Earlier',
  emptyStarred: 'Star a file to keep it here.',
  emptyShared: 'Nothing has been shared with you yet.',
  items: (count) => `${count} ${count === 1 ? 'item' : 'items'}`,
  youOpened: (when) => `You opened ${when}`,
  sharedBy: (name, when) => `${name} shared ${when}`,
}

const ago = (minutes: number) => new Date(Date.now() - minutes * 60 * 1000).toISOString()

const you = { name: 'You' }
const ana = { name: 'Ana Ruiz' }
const kenji = { name: 'Kenji Mori' }
const priya = { name: 'Priya Shah' }
const leo = { name: 'Léo Martin' }
const sara = { name: 'Sara Okafor' }

// Written relative to the moment it is shown, so the preview never looks stale.
const defaultFolders: HomeFolder[] = [
  { id: 'launch', name: 'Launch', items: 24, members: [ana, kenji, priya, leo], pinned: true },
  {
    id: 'brand',
    name: 'Brand',
    items: 58,
    members: [sara, ana],
    pinned: true,
    color: 'var(--chart-2)',
  },
  { id: 'finance', name: 'Finance', items: 12, members: [priya], color: 'var(--chart-4)' },
  { id: 'research', name: 'Research', items: 31, members: [kenji, leo], color: 'var(--chart-3)' },
]

const sheet = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
const defaultFiles: HomeFile[] = [
  {
    id: 'budget',
    name: 'Budget 2027.xlsx',
    type: sheet,
    owner: priya,
    people: [priya, you, ana],
    shared: true,
    sharedAt: ago(60 * 3),
    opened: ago(25),
    starred: true,
  },
  {
    id: 'deck',
    name: 'Launch deck.key',
    type: 'application/vnd.apple.keynote',
    owner: you,
    people: [you, ana, kenji, leo, sara],
    opened: ago(90),
  },
  {
    id: 'brief',
    name: 'Creative brief.pdf',
    type: 'application/pdf',
    owner: sara,
    people: [sara, you],
    shared: true,
    sharedAt: ago(60 * 20),
    opened: ago(60 * 26),
  },
  {
    id: 'hero',
    name: 'Hero shot.png',
    type: 'image/png',
    owner: you,
    people: [you, sara],
    opened: ago(60 * 30),
    starred: true,
  },
  {
    id: 'interviews',
    name: 'User interviews.mp4',
    type: 'video/mp4',
    owner: kenji,
    people: [kenji, leo, you],
    shared: true,
    sharedAt: ago(60 * 24 * 3),
    opened: ago(60 * 24 * 4),
  },
  {
    id: 'plan',
    name: 'Q1 plan.docx',
    type: 'application/msword',
    owner: you,
    people: [you, priya],
    opened: ago(60 * 24 * 6),
  },
]

const defaultActivity: HomeActivity[] = [
  { id: 'a1', person: ana, action: 'edited', target: 'Launch deck.key', time: ago(4) },
  { id: 'a2', person: priya, action: 'commented on', target: 'Budget 2027.xlsx', time: ago(38) },
  { id: 'a3', person: sara, action: 'shared', target: 'Creative brief.pdf', time: ago(60 * 20) },
  {
    id: 'a4',
    person: kenji,
    action: 'uploaded 6 files to',
    target: 'Research',
    time: ago(60 * 27),
  },
  { id: 'a5', person: leo, action: 'renamed', target: 'Q1 plan.docx', time: ago(60 * 24 * 2) },
]

function TypeIcon({ type = '', ...props }: { type?: string } & React.ComponentProps<'svg'>) {
  if (type.startsWith('image/')) return <FileImageIcon {...props} />
  if (type.startsWith('video/')) return <FileVideoIcon {...props} />
  if (/sheet|excel|csv/.test(type)) return <FileSpreadsheetIcon {...props} />
  if (/keynote|presentation|powerpoint/.test(type)) return <PresentationIcon {...props} />
  if (/pdf|text|word|document/.test(type)) return <FileTextIcon {...props} />
  return <FileIcon {...props} />
}

const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('')

/**
 * The home of a shared drive: pinned folders up top, then what you opened lately grouped by
 * day, what others shared with you and what you starred, with who has access to each, and a
 * feed of what people did. Pins and stars toggle in place and report through callbacks.
 */
function Files05({
  title = 'Home',
  folders: initialFolders = defaultFolders,
  files: initialFiles = defaultFiles,
  activity = defaultActivity,
  now: nowProp,
  onOpen,
  onOpenFolder,
  onStar,
  onPin,
  labels: labelsProp,
  className,
  ...props
}: Files05Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const id = React.useId()
  const [folders, setFolders] = React.useState(initialFolders)
  const [files, setFiles] = React.useState(initialFiles)
  const now = nowProp ?? new Date()

  const midnight = new Date(now).setHours(0, 0, 0, 0)
  const relative = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto', style: 'short' })
  const when = (iso?: string) => {
    if (!iso) return ''
    const minutes = Math.round((new Date(iso).getTime() - now.getTime()) / 60000)
    if (Math.abs(minutes) < 60) return relative.format(minutes, 'minute')
    if (Math.abs(minutes) < 60 * 24) return relative.format(Math.round(minutes / 60), 'hour')
    // Past a day, count calendar days, so the wording matches the day groups.
    const day = new Date(iso).setHours(0, 0, 0, 0)
    return relative.format(Math.round((day - midnight) / 864e5), 'day')
  }
  const dayOf = (iso?: string) => {
    const t = iso ? new Date(iso).getTime() : 0
    return t >= midnight ? labels.today : t >= midnight - 864e5 ? labels.yesterday : labels.earlier
  }

  const pin = (folder: HomeFolder) => {
    setFolders((list) => list.map((f) => (f.id === folder.id ? { ...f, pinned: !f.pinned } : f)))
    onPin?.(folder.id, !folder.pinned)
  }
  const star = (file: HomeFile) => {
    setFiles((list) => list.map((f) => (f.id === file.id ? { ...f, starred: !f.starred } : f)))
    onStar?.(file.id, !file.starred)
  }

  // Pinned folders lead; the sort is stable, so the rest keep their order.
  const ordered = [...folders].sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned))
  const byOpened = [...files].sort((a, b) => (b.opened ?? '').localeCompare(a.opened ?? ''))
  const groups: [string, HomeFile[]][] = []
  for (const file of byOpened) {
    const day = dayOf(file.opened)
    const group = groups.find(([d]) => d === day)
    if (group) group[1].push(file)
    else groups.push([day, [file]])
  }
  const shared = files
    .filter((f) => f.shared)
    .sort((a, b) => (b.sharedAt ?? '').localeCompare(a.sharedAt ?? ''))
  const starred = byOpened.filter((f) => f.starred)

  const row = (file: HomeFile, subtitle: React.ReactNode) => (
    <li
      key={file.id}
      className="relative flex items-center gap-3 rounded-lg px-2 py-2 transition-colors focus-within:bg-accent/60 hover:bg-accent/60 motion-reduce:transition-none"
    >
      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted">
        <TypeIcon type={file.type} aria-hidden className="size-4 text-muted-foreground" />
      </span>
      <div className="min-w-0 flex-1">
        <button
          type="button"
          onClick={() => onOpen?.(file)}
          className="block max-w-full truncate text-start font-medium text-sm outline-none after:absolute after:inset-0 after:rounded-lg focus-visible:after:ring-2 focus-visible:after:ring-ring/60"
        >
          {file.name}
        </button>
        <p className="truncate text-muted-foreground text-xs">{subtitle}</p>
      </div>
      {file.people && file.people.length > 0 && (
        <AvatarGroup items={file.people} size="sm" max={3} className="relative hidden @lg:flex" />
      )}
      <Button
        variant="ghost"
        size="icon"
        aria-label={`${labels.star} ${file.name}`}
        aria-pressed={!!file.starred}
        onClick={() => star(file)}
        className="relative text-muted-foreground aria-pressed:text-amber-500"
      >
        <StarIcon aria-hidden className={cn(file.starred && 'fill-current')} />
      </Button>
    </li>
  )

  const empty = (text: string) => (
    <p className="py-10 text-center text-muted-foreground text-sm">{text}</p>
  )

  return (
    <section
      data-slot="block-files-05"
      aria-labelledby={`${id}-title`}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto max-w-6xl px-4 py-10 @xl:px-6">
        <h2 id={`${id}-title`} className="mb-6 text-heading">
          {title}
        </h2>

        <h3 className="mb-3 font-medium text-muted-foreground text-sm">{labels.folders}</h3>
        <ul className="-mx-4 mb-8 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pb-1 @4xl:mx-0 @4xl:grid @4xl:grid-cols-4 @4xl:px-0">
          {ordered.map((folder) => (
            <li
              key={folder.id}
              data-pinned={folder.pinned || undefined}
              className="relative flex w-56 shrink-0 snap-start flex-col gap-4 rounded-xl border bg-card p-4 transition-shadow focus-within:ring-2 focus-within:ring-ring/60 hover:shadow-md data-pinned:border-primary/30 motion-reduce:transition-none @4xl:w-auto"
            >
              <div className="flex items-start justify-between">
                <FolderIcon
                  aria-hidden
                  className="size-8"
                  style={{
                    color: folder.color ?? 'var(--primary)',
                    fill: `color-mix(in oklab, ${folder.color ?? 'var(--primary)'} 20%, transparent)`,
                  }}
                />
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`${labels.pin} ${folder.name}`}
                  aria-pressed={!!folder.pinned}
                  onClick={() => pin(folder)}
                  className="relative z-(--z-raised,10) -me-2 -mt-2 size-8 text-muted-foreground aria-pressed:text-primary"
                >
                  <PinIcon aria-hidden className={cn(folder.pinned && 'fill-current')} />
                </Button>
              </div>
              <div className="flex items-end justify-between gap-2">
                <div className="min-w-0">
                  <button
                    type="button"
                    onClick={() => onOpenFolder?.(folder)}
                    className="block max-w-full truncate text-start font-medium outline-none after:absolute after:inset-0"
                  >
                    {folder.name}
                  </button>
                  <p className="text-muted-foreground text-xs">{labels.items(folder.items)}</p>
                </div>
                {folder.members && folder.members.length > 0 && (
                  <AvatarGroup items={folder.members} size="sm" max={3} className="relative" />
                )}
              </div>
            </li>
          ))}
        </ul>

        <div className="grid gap-8 @4xl:grid-cols-[minmax(0,1fr)_18rem]">
          <Tabs defaultValue="recent">
            <TabsList>
              <TabsTrigger value="recent">{labels.recent}</TabsTrigger>
              <TabsTrigger value="shared">{labels.shared}</TabsTrigger>
              <TabsTrigger value="starred">{labels.starred}</TabsTrigger>
            </TabsList>
            <TabsContent value="recent" className="mt-3">
              {groups.map(([day, list]) => (
                <div key={day} className="mb-3">
                  <h4 className="px-2 py-1 font-medium text-muted-foreground text-xs">{day}</h4>
                  <ul>{list.map((f) => row(f, labels.youOpened(when(f.opened))))}</ul>
                </div>
              ))}
            </TabsContent>
            <TabsContent value="shared" className="mt-3">
              {shared.length ? (
                <ul>
                  {shared.map((f) => row(f, labels.sharedBy(f.owner.name, when(f.sharedAt))))}
                </ul>
              ) : (
                empty(labels.emptyShared)
              )}
            </TabsContent>
            <TabsContent value="starred" className="mt-3">
              {starred.length ? (
                <ul>{starred.map((f) => row(f, labels.youOpened(when(f.opened))))}</ul>
              ) : (
                empty(labels.emptyStarred)
              )}
            </TabsContent>
          </Tabs>

          <aside aria-labelledby={`${id}-activity`}>
            <h3 id={`${id}-activity`} className="mb-3 font-medium text-sm">
              {labels.activity}
            </h3>
            <ol className="relative grid gap-4 before:absolute before:inset-y-2 before:start-4 before:w-px before:bg-border">
              {activity.map((event) => (
                <li key={event.id} className="relative flex gap-3">
                  <Avatar className="size-8 ring-4 ring-background">
                    {event.person.src && <AvatarImage src={event.person.src} alt="" />}
                    <AvatarFallback className="text-xs">
                      {initialsOf(event.person.name)}
                    </AvatarFallback>
                  </Avatar>
                  <p className="min-w-0 text-sm">
                    <span className="font-medium">{event.person.name}</span>{' '}
                    <span className="text-muted-foreground">{event.action}</span>{' '}
                    <span className="break-words font-medium">{event.target}</span>
                    <time dateTime={event.time} className="block text-muted-foreground text-xs">
                      {when(event.time)}
                    </time>
                  </p>
                </li>
              ))}
            </ol>
          </aside>
        </div>
      </div>
    </section>
  )
}

export { Files05 }
