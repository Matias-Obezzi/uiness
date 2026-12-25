'use client'

import {
  ClockIcon,
  FileCode2Icon,
  FilePlusIcon,
  FileSpreadsheetIcon,
  FileTextIcon,
  ImageIcon,
  type LucideIcon,
  MoonIcon,
  PackageIcon,
  SearchIcon,
  UserPlusIcon,
  XIcon,
} from 'lucide-react'
import * as React from 'react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { commandScore, useCommandShortcut } from '@/components/ui/command'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { KbdGroup } from '@/components/ui/kbd'
import { cn } from '@/lib/utils'

export type SpotlightKind = 'person' | 'file' | 'action'

export interface SpotlightResult {
  /** Unique across all results. */
  id: string
  kind: SpotlightKind
  title: string
  /** A role, a path or what the action does. */
  subtitle?: string
  /** For files and actions. People show their photo or initials. */
  icon?: LucideIcon
  /** A person's photo, or a file's thumbnail in the preview. */
  image?: string
  /** More words it is found by. */
  keywords?: string[]
  /** Rows in the preview, like `['Role', 'Designer']`. */
  details?: [label: string, value: string][]
  /** Key caps for actions, like `['⌘', 'N']`. Shown, not bound. */
  shortcut?: string[]
  href?: string
  onSelect?: () => void
}

export interface CommandPalette03Labels {
  trigger: string
  placeholder: string
  /** The words before the example searches under the trigger. */
  try: string
  all: string
  person: string
  file: string
  action: string
  filter: string
  recent: string
  clearRecent: string
  /** The button that empties the search. */
  clear: string
  empty: string
  open: string
  navigate: string
  switch: string
  close: string
  /** `{title}` is replaced. */
  opened: string
  dialogTitle: string
  dialogDescription: string
}

export interface CommandPalette03Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  /** An optional small line above the heading. Off unless you pass one. */
  eyebrow?: React.ReactNode | null
  title?: React.ReactNode
  description?: React.ReactNode | null
  items?: SpotlightResult[]
  /** Searches listed under Recent before any has been made. */
  defaultRecent?: string[]
  /** Searches offered under the trigger. Each opens the palette with it typed. */
  examples?: string[]
  /** The letter that opens the palette with ⌘ or Ctrl. Default `k`. `null` turns it off. */
  hotkey?: string | null
  onRun?: (result: SpotlightResult) => void
  defaultOpen?: boolean
  labels?: Partial<CommandPalette03Labels>
}

const defaultResults: SpotlightResult[] = [
  {
    id: 'maya',
    kind: 'person',
    title: 'Maya Chen',
    subtitle: 'Product designer',
    keywords: ['design'],
    details: [
      ['Email', 'maya@acme.co'],
      ['Team', 'Design systems'],
      ['Local time', 'Lisbon, 14:20'],
    ],
  },
  {
    id: 'jonas',
    kind: 'person',
    title: 'Jonas Weber',
    subtitle: 'Engineering lead',
    keywords: ['engineering', 'backend'],
    details: [
      ['Email', 'jonas@acme.co'],
      ['Team', 'Platform'],
      ['Local time', 'Berlin, 15:20'],
    ],
  },
  {
    id: 'priya',
    kind: 'person',
    title: 'Priya Raman',
    subtitle: 'Head of marketing',
    keywords: ['marketing', 'launch'],
    details: [
      ['Email', 'priya@acme.co'],
      ['Team', 'Growth'],
      ['Local time', 'Toronto, 09:20'],
    ],
  },
  {
    id: 'roadmap',
    kind: 'file',
    title: 'Q3 roadmap',
    subtitle: 'Product / Planning',
    icon: FileTextIcon,
    image: '/img/gallery-3.png',
    keywords: ['plan', 'quarter'],
    details: [
      ['Edited', '2 hours ago by Maya'],
      ['Size', '1.2 MB'],
      ['Shared with', 'Everyone'],
    ],
  },
  {
    id: 'brand',
    kind: 'file',
    title: 'Brand guidelines',
    subtitle: 'Marketing / Brand',
    icon: ImageIcon,
    image: '/img/gallery-5.png',
    keywords: ['logo', 'colors'],
    details: [
      ['Edited', 'Yesterday by Priya'],
      ['Size', '18 MB'],
      ['Shared with', 'Marketing'],
    ],
  },
  {
    id: 'metrics',
    kind: 'file',
    title: 'Launch metrics',
    subtitle: 'Growth / Reports',
    icon: FileSpreadsheetIcon,
    keywords: ['numbers', 'sheet', 'launch'],
    details: [
      ['Edited', 'Monday by Priya'],
      ['Rows', '2,481'],
    ],
  },
  {
    id: 'onboarding',
    kind: 'file',
    title: 'onboarding.tsx',
    subtitle: 'web / src / flows',
    icon: FileCode2Icon,
    keywords: ['code'],
    details: [
      ['Edited', '3 days ago by Jonas'],
      ['Lines', '214'],
    ],
  },
  {
    id: 'invite',
    kind: 'action',
    title: 'Invite teammate',
    subtitle: 'Send an invite by email',
    icon: UserPlusIcon,
    keywords: ['member', 'people'],
  },
  {
    id: 'new-doc',
    kind: 'action',
    title: 'New document',
    subtitle: 'Start from a blank page',
    icon: FilePlusIcon,
    shortcut: ['⌘', 'N'],
  },
  {
    id: 'theme',
    kind: 'action',
    title: 'Toggle dark mode',
    subtitle: 'Switch the theme for this device',
    icon: MoonIcon,
    keywords: ['theme', 'light'],
  },
  {
    id: 'export',
    kind: 'action',
    title: 'Export workspace',
    subtitle: 'Download everything as a zip',
    icon: PackageIcon,
    keywords: ['backup', 'download'],
  },
]

const defaultLabels: CommandPalette03Labels = {
  trigger: 'Search people, files and actions',
  placeholder: 'Search everything…',
  try: 'Try',
  all: 'All',
  person: 'People',
  file: 'Files',
  action: 'Actions',
  filter: 'Show',
  recent: 'Recent searches',
  clearRecent: 'Clear recent searches',
  clear: 'Clear search',
  empty: 'Nothing found. Check the spelling or try another tab.',
  open: 'Open',
  navigate: 'to move',
  switch: 'to switch tab',
  close: 'to close',
  opened: 'Opened “{title}”',
  dialogTitle: 'Search',
  dialogDescription: 'Search people, files and actions. Tab switches between them.',
}

const KINDS: SpotlightKind[] = ['person', 'file', 'action']
const TABS = ['all', ...KINDS] as const
type Tab = (typeof TABS)[number]

type Option =
  | { key: string; type: 'recent'; text: string }
  | { key: 'clear'; type: 'clear' }
  | { key: string; type: 'result'; result: SpotlightResult }

const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

function Keys({ keys }: { keys: string[] }) {
  return (
    <span className="flex items-center gap-1">
      {keys.map((key, i) => (
        <kbd
          // biome-ignore lint/suspicious/noArrayIndexKey: the same key can appear twice in a chord
          key={i}
          className="inline-flex h-5 min-w-5 items-center justify-center rounded border border-b-2 bg-background px-1 font-medium font-sans text-[0.6875rem] text-muted-foreground leading-none"
        >
          {key}
        </kbd>
      ))}
    </span>
  )
}

function ResultIcon({ result, large }: { result: SpotlightResult; large?: boolean }) {
  if (result.kind === 'person')
    return (
      <Avatar className={large ? 'size-16 text-lg' : 'size-7 text-[0.625rem]'}>
        {result.image && <AvatarImage src={result.image} alt="" />}
        <AvatarFallback className="font-medium">{initials(result.title)}</AvatarFallback>
      </Avatar>
    )
  const Icon = result.icon ?? FileTextIcon
  return (
    <span
      className={cn(
        'flex shrink-0 items-center justify-center rounded-lg border bg-muted text-muted-foreground',
        large ? 'size-16 rounded-2xl [&_svg]:size-7' : 'size-7 [&_svg]:size-3.5',
      )}
    >
      <Icon aria-hidden />
    </span>
  )
}

const touch =
  'relative pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))]'

/**
 * Spotlight style search over people, files and actions together. Tabs narrow it to one kind
 * (Tab and Shift+Tab switch them from the search), recent searches wait under an empty search,
 * and on wide screens the result under the cursor is previewed on the right: a person's
 * details, a file's thumbnail and facts, or what an action does.
 */
function CommandPalette03({
  eyebrow,
  title = 'Find anyone, anything',
  description = 'People, files and actions in one search, with a preview of whatever you land on.',
  items = defaultResults,
  defaultRecent = ['roadmap', 'maya'],
  examples = ['maya', 'launch', 'invite'],
  hotkey = 'k',
  onRun,
  defaultOpen = false,
  labels: labelsProp,
  className,
  ...props
}: CommandPalette03Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const headingId = React.useId()
  const listId = React.useId()
  const optionId = (key: string) => `${listId}-${key}`
  const [open, setOpen] = React.useState(defaultOpen)
  const [query, setQuery] = React.useState('')
  const [tab, setTab] = React.useState<Tab>('all')
  const [active, setActive] = React.useState(0)
  const [recent, setRecent] = React.useState(defaultRecent)
  const [status, setStatus] = React.useState('')
  const listRef = React.useRef<HTMLDivElement>(null)

  useCommandShortcut(
    () => {
      if (hotkey) setOpen((o) => !o)
    },
    { key: hotkey ?? 'k' },
  )

  const search = (text: string) => {
    setQuery(text)
    setActive(0)
  }
  const switchTab = (next: Tab) => {
    setTab(next)
    setActive(0)
  }
  const show = (text = '') => {
    search(text)
    setTab('all')
    setOpen(true)
  }

  // Scores every result once; tabs and counts both read from it.
  const scored = items
    .map((result) => ({
      result,
      score: commandScore(
        result.title,
        query,
        [result.subtitle ?? '', ...(result.keywords ?? [])].filter(Boolean),
      ),
    }))
    .filter((s) => s.score > 0)
  const counts = Object.fromEntries(
    KINDS.map((k) => [k, scored.filter((s) => s.result.kind === k).length]),
  ) as Record<SpotlightKind, number>

  const groups: { heading: string; options: Option[] }[] = []
  if (!query && recent.length > 0)
    groups.push({
      heading: labels.recent,
      options: [
        ...recent.map((text): Option => ({ key: `recent-${text}`, type: 'recent', text })),
        { key: 'clear', type: 'clear' },
      ],
    })
  for (const kind of KINDS) {
    if (tab !== 'all' && tab !== kind) continue
    const options = scored
      .filter((s) => s.result.kind === kind)
      .sort((a, b) => b.score - a.score)
      .map((s): Option => ({ key: s.result.id, type: 'result', result: s.result }))
    if (options.length > 0) groups.push({ heading: labels[kind], options })
  }
  const flat = groups.flatMap((g) => g.options)
  const current = flat[Math.min(active, flat.length - 1)]
  const preview = current?.type === 'result' ? current.result : null

  // Keep the active option in view inside the list, without scrolling anything else.
  React.useEffect(() => {
    const list = listRef.current
    const el = current && list?.querySelector<HTMLElement>(`[id="${optionId(current.key)}"]`)
    if (!list || !el) return
    if (el.offsetTop < list.scrollTop) list.scrollTop = el.offsetTop
    else if (el.offsetTop + el.offsetHeight > list.scrollTop + list.clientHeight)
      list.scrollTop = el.offsetTop + el.offsetHeight - list.clientHeight
  })

  const choose = (option: Option) => {
    if (option.type === 'recent') return search(option.text)
    if (option.type === 'clear') {
      setRecent([])
      setActive(0)
      return
    }
    const { result } = option
    if (query.trim())
      setRecent((r) => [query.trim(), ...r.filter((t) => t !== query.trim())].slice(0, 5))
    result.onSelect?.()
    onRun?.(result)
    setStatus(labels.opened.replace('{title}', result.title))
    setOpen(false)
    if (result.href) window.location.assign(result.href)
  }

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    const move = (delta: number) => {
      e.preventDefault()
      if (flat.length)
        setActive((Math.min(active, flat.length - 1) + delta + flat.length) % flat.length)
    }
    if (e.key === 'ArrowDown') move(1)
    else if (e.key === 'ArrowUp') move(-1)
    else if (e.key === 'Enter' && current && !e.nativeEvent.isComposing) {
      e.preventDefault()
      choose(current)
    } else if (e.key === 'Tab') {
      e.preventDefault()
      const at = TABS.indexOf(tab)
      switchTab(TABS[(at + (e.shiftKey ? -1 : 1) + TABS.length) % TABS.length] ?? 'all')
    }
  }

  return (
    <section
      data-slot="block-command-palette-03"
      aria-labelledby={headingId}
      className={cn('@container relative isolate w-full overflow-hidden', className)}
      {...props}
    >
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-[linear-gradient(to_bottom,var(--color-muted),transparent_70%)]"
      />
      <div className="mx-auto flex max-w-3xl flex-col items-center px-6 py-16 text-center @3xl:py-24">
        {eyebrow != null && (
          <p className="mb-3 text-eyebrow text-muted-foreground uppercase">{eyebrow}</p>
        )}
        <h2 id={headingId} className="text-balance text-title">
          {title}
        </h2>
        {description != null && (
          <p className="mt-4 max-w-xl text-pretty text-lead text-muted-foreground">{description}</p>
        )}

        <button
          type="button"
          onClick={() => show()}
          aria-haspopup="dialog"
          className="mt-10 flex h-14 w-full max-w-lg items-center gap-3 rounded-full border bg-background pr-3 pl-5 text-left text-muted-foreground shadow-sm outline-none transition-[box-shadow,border-color] hover:border-foreground/20 hover:shadow-md focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          <SearchIcon aria-hidden className="size-5 shrink-0" />
          <span className="min-w-0 flex-1 truncate">{labels.trigger}</span>
          {hotkey && <KbdGroup keys={`mod+${hotkey}`} className="hidden @xs:inline-flex" />}
        </button>

        {examples.length > 0 && (
          <p className="mt-4 flex flex-wrap items-center justify-center gap-2 text-caption text-muted-foreground">
            {labels.try}
            {examples.map((text) => (
              <button
                key={text}
                type="button"
                onClick={() => show(text)}
                className={cn(
                  touch,
                  'rounded-full border bg-background px-2.5 py-0.5 text-foreground outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50',
                )}
              >
                {text}
              </button>
            ))}
          </p>
        )}

        <p aria-live="polite" className="mt-4 min-h-5 text-caption text-muted-foreground">
          {status}
        </p>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          showCloseButton={false}
          onEscapeKeyDown={(e) => {
            // Escape clears the search first, and closes once it is empty.
            if (query) {
              e.preventDefault()
              search('')
            }
          }}
          className="@container top-[10%] max-w-[calc(100%-2rem)] translate-y-0 gap-0 overflow-hidden p-0 sm:max-w-3xl"
        >
          <DialogTitle className="sr-only">{labels.dialogTitle}</DialogTitle>
          <DialogDescription className="sr-only">{labels.dialogDescription}</DialogDescription>

          <div className="flex h-14 items-center gap-3 border-b px-4">
            <SearchIcon aria-hidden className="size-5 shrink-0 text-muted-foreground" />
            <input
              role="combobox"
              aria-expanded
              aria-controls={listId}
              aria-autocomplete="list"
              aria-activedescendant={current ? optionId(current.key) : undefined}
              aria-label={labels.dialogTitle}
              autoComplete="off"
              spellCheck={false}
              placeholder={labels.placeholder}
              value={query}
              onChange={(e) => search(e.target.value)}
              onKeyDown={onKeyDown}
              className="h-full min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground"
            />
            {query && (
              <button
                type="button"
                onClick={() => search('')}
                aria-label={labels.clear}
                className={cn(
                  touch,
                  'flex size-6 items-center justify-center rounded-md text-muted-foreground outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50',
                )}
              >
                <XIcon aria-hidden className="size-4" />
              </button>
            )}
          </div>

          {/* biome-ignore lint/a11y/useSemanticElements: a fieldset would bring its own box model */}
          <div
            role="group"
            aria-label={labels.filter}
            className="flex gap-1 overflow-x-auto border-b px-3 py-2"
          >
            {TABS.map((t) => (
              <button
                key={t}
                type="button"
                aria-pressed={tab === t}
                onClick={() => switchTab(t)}
                className={cn(
                  touch,
                  'flex h-7 shrink-0 items-center gap-1.5 rounded-full px-3 font-medium text-xs outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50',
                  tab === t
                    ? 'bg-foreground text-background'
                    : 'text-muted-foreground hover:bg-accent hover:text-foreground',
                )}
              >
                {labels[t]}
                {t !== 'all' && query && (
                  <span className="tabular-nums opacity-70">{counts[t]}</span>
                )}
              </button>
            ))}
          </div>

          <div className="flex h-[min(24rem,55vh)]">
            <div
              ref={listRef}
              id={listId}
              role="listbox"
              aria-label={labels.dialogTitle}
              className="relative min-w-0 flex-1 overflow-y-auto p-2"
            >
              {flat.length === 0 && (
                <p
                  role="presentation"
                  className="px-4 py-10 text-center text-muted-foreground text-sm"
                >
                  {labels.empty}
                </p>
              )}
              {groups.map((group) => (
                // biome-ignore lint/a11y/useSemanticElements: a fieldset would bring its own box model
                <div key={group.heading} role="group" aria-label={group.heading} className="pb-1">
                  <div
                    aria-hidden
                    className="px-2 pt-2 pb-1 font-medium text-muted-foreground text-xs"
                  >
                    {group.heading}
                  </div>
                  {group.options.map((option) => {
                    const selected = option === current
                    return (
                      // biome-ignore lint/a11y/useKeyWithClickEvents: keys are handled by the search field
                      <div
                        key={option.key}
                        id={optionId(option.key)}
                        role="option"
                        tabIndex={-1}
                        aria-selected={selected}
                        data-selected={selected ? '' : undefined}
                        onPointerMove={() => {
                          const at = flat.indexOf(option)
                          if (at !== active) setActive(at)
                        }}
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => choose(option)}
                        className="flex h-11 cursor-pointer select-none items-center gap-3 rounded-lg px-2.5 text-sm data-[selected]:bg-accent data-[selected]:text-accent-foreground"
                      >
                        {option.type === 'result' ? (
                          <>
                            <ResultIcon result={option.result} />
                            <span className="min-w-0 flex-1 truncate">
                              {option.result.title}
                              {option.result.subtitle && (
                                <span className="ml-2 text-muted-foreground text-xs">
                                  {option.result.subtitle}
                                </span>
                              )}
                            </span>
                            {option.result.shortcut && <Keys keys={option.result.shortcut} />}
                          </>
                        ) : option.type === 'recent' ? (
                          <>
                            <ClockIcon aria-hidden className="size-4 text-muted-foreground" />
                            <span className="min-w-0 flex-1 truncate">{option.text}</span>
                          </>
                        ) : (
                          <>
                            <XIcon aria-hidden className="size-4 text-muted-foreground" />
                            <span className="min-w-0 flex-1 truncate text-muted-foreground">
                              {labels.clearRecent}
                            </span>
                          </>
                        )}
                      </div>
                    )
                  })}
                </div>
              ))}
            </div>

            <aside
              aria-hidden={!preview}
              className="hidden w-72 shrink-0 flex-col border-l bg-muted/30 @2xl:flex"
            >
              {preview && (
                <div
                  key={preview.id}
                  className="flex flex-1 animate-in flex-col fade-in-0 p-5 duration-(--duration-fast,150ms) motion-reduce:animate-none"
                >
                  {preview.kind === 'file' && preview.image ? (
                    <img
                      src={preview.image}
                      alt=""
                      className="mb-4 aspect-video w-full rounded-lg border object-cover"
                    />
                  ) : (
                    <div className="mb-4">
                      <ResultIcon result={preview} large />
                    </div>
                  )}
                  <p className="font-semibold">{preview.title}</p>
                  {preview.subtitle && (
                    <p className="text-muted-foreground text-sm">{preview.subtitle}</p>
                  )}
                  {preview.details && (
                    <dl className="mt-4 flex flex-col gap-2 border-t pt-4 text-xs">
                      {preview.details.map(([term, value]) => (
                        <div key={term} className="flex justify-between gap-3">
                          <dt className="text-muted-foreground">{term}</dt>
                          <dd className="truncate text-right">{value}</dd>
                        </div>
                      ))}
                    </dl>
                  )}
                  <p className="mt-auto flex items-center gap-1.5 pt-4 text-muted-foreground text-xs">
                    <Keys keys={['↵']} />
                    {labels.open}
                  </p>
                </div>
              )}
            </aside>
          </div>

          <div className="flex items-center justify-between gap-4 border-t bg-muted/40 px-3 py-2 text-[0.6875rem] text-muted-foreground">
            <span className="flex items-center gap-3">
              <span className="flex items-center gap-1.5">
                <Keys keys={['↑', '↓']} />
                {labels.navigate}
              </span>
              <span className="flex items-center gap-1.5">
                <Keys keys={['⇥']} />
                {labels.switch}
              </span>
            </span>
            <span className="flex items-center gap-1.5">
              <Keys keys={['esc']} />
              {labels.close}
            </span>
          </div>
        </DialogContent>
      </Dialog>
    </section>
  )
}

export { CommandPalette03 }
