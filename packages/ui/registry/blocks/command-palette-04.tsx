'use client'

import {
  CalculatorIcon,
  CalendarIcon,
  CameraIcon,
  ClipboardListIcon,
  type LucideIcon,
  MailIcon,
  MusicIcon,
  SearchIcon,
  TimerIcon,
  WifiIcon,
} from 'lucide-react'
import * as React from 'react'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  useCommandShortcut,
} from '@/components/ui/command'
import { GlassCard } from '@/components/ui/glass-card'
import { cn } from '@/lib/utils'

export interface LauncherItem {
  id: string
  label: string
  /** A quiet line under the label. */
  subtitle?: string
  icon: LucideIcon
  /** Any CSS color for the icon tile. Defaults cycle through the chart colors. */
  tone?: string
  /** A word on the right, like Application or Command. */
  type?: string
  keywords?: string[]
  onSelect?: () => void
}

export interface LauncherGroup {
  heading: string
  items: LauncherItem[]
}

export interface CommandPalette04Labels {
  placeholder: string
  empty: string
  calculator: string
  open: string
  copy: string
  navigate: string
  clear: string
  /** `{value}` is replaced. */
  copied: string
  /** `{label}` is replaced. */
  ran: string
  bar: string
}

export interface CommandPalette04Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  /** An optional small line above the heading. Off unless you pass one. */
  eyebrow?: React.ReactNode | null
  title?: React.ReactNode
  description?: React.ReactNode | null
  groups?: LauncherGroup[]
  /** The picture behind the glass. Decorative. */
  background?: string
  /** The letter that focuses the launcher with ⌘ or Ctrl. Default `k`. `null` turns it off. */
  hotkey?: string | null
  onRun?: (item: LauncherItem) => void
  labels?: Partial<CommandPalette04Labels>
}

const defaultGroups: LauncherGroup[] = [
  {
    heading: 'Suggestions',
    items: [
      { id: 'mail', label: 'Mail', subtitle: '3 unread', icon: MailIcon, type: 'Application' },
      {
        id: 'calendar',
        label: 'Calendar',
        subtitle: 'Standup at 10:00',
        icon: CalendarIcon,
        type: 'Application',
        keywords: ['events'],
      },
      {
        id: 'music',
        label: 'Music',
        subtitle: 'Paused',
        icon: MusicIcon,
        type: 'Application',
        keywords: ['play', 'songs'],
      },
      { id: 'camera', label: 'Camera', icon: CameraIcon, type: 'Application', keywords: ['photo'] },
    ],
  },
  {
    heading: 'Commands',
    items: [
      {
        id: 'timer',
        label: 'Start focus timer',
        subtitle: '25 minutes',
        icon: TimerIcon,
        type: 'Command',
        keywords: ['pomodoro'],
      },
      {
        id: 'clipboard',
        label: 'Clipboard history',
        icon: ClipboardListIcon,
        type: 'Command',
        keywords: ['paste'],
      },
      {
        id: 'wifi',
        label: 'Toggle Wi-Fi',
        subtitle: 'Connected to Studio',
        icon: WifiIcon,
        type: 'Command',
        keywords: ['network'],
      },
    ],
  },
]

const defaultLabels: CommandPalette04Labels = {
  placeholder: 'Search apps and commands, or do math…',
  empty: 'No results. Try 12 * 7.',
  calculator: 'Calculator',
  open: 'to open',
  copy: 'to copy',
  navigate: 'to move',
  clear: 'to clear',
  copied: 'Copied {value}',
  ran: 'Opened “{label}”',
  bar: 'Launcher',
}

const TONES = [
  'var(--chart-1)',
  'var(--chart-2)',
  'var(--chart-3)',
  'var(--chart-4)',
  'var(--chart-5)',
]

/**
 * Arithmetic typed in the search: `+ - * / % ^`, parentheses, decimals and the `×` and `÷`
 * signs. A small parser, never `eval`. Returns null for anything that is not a sum with at
 * least one operator, so plain numbers and words stay searches.
 */
export function calculate(input: string): number | null {
  const src = input.replace(/×/g, '*').replace(/÷/g, '/').replace(/\s+/g, '')
  if (!/^[\d.+\-*/%^()]+$/.test(src) || !/\d/.test(src) || !/[+\-*/%^]/.test(src.slice(1)))
    return null
  let at = 0
  const expr = (): number => {
    let value = term()
    while (src[at] === '+' || src[at] === '-') {
      const op = src[at++]
      const right = term()
      value = op === '+' ? value + right : value - right
    }
    return value
  }
  const term = (): number => {
    let value = unary()
    while (src[at] === '*' || src[at] === '/' || src[at] === '%') {
      const op = src[at++]
      const right = unary()
      value = op === '*' ? value * right : op === '/' ? value / right : value % right
    }
    return value
  }
  // Minus binds looser than ^, so -2^2 is -4 as on paper.
  const unary = (): number => {
    if (src[at] === '-') {
      at++
      return -unary()
    }
    return power()
  }
  const power = (): number => {
    const base = atom()
    if (src[at] !== '^') return base
    at++
    return base ** unary()
  }
  const atom = (): number => {
    if (src[at] === '(') {
      at++
      const value = expr()
      if (src[at++] !== ')') throw new Error('unclosed')
      return value
    }
    const match = /^(\d+\.?\d*|\.\d+)/.exec(src.slice(at))
    if (!match) throw new Error('number expected')
    at += match[0].length
    return Number(match[0])
  }
  try {
    const value = expr()
    return at === src.length && Number.isFinite(value) ? Number(value.toPrecision(12)) : null
  } catch {
    return null
  }
}

/**
 * A launcher on frosted glass, floating over a picture: apps and commands with big colored
 * icons and a line of context under each, and a calculator that answers as soon as the search
 * is a sum (Enter copies the result). It goes solid for readers who ask for less transparency.
 */
function CommandPalette04({
  eyebrow,
  title = 'Everything on your desk, one keystroke away',
  description = 'Open apps, run commands and do quick math from a single field that floats over your work.',
  groups = defaultGroups,
  background = '/img/gallery-2.png',
  hotkey = 'k',
  onRun,
  labels: labelsProp,
  className,
  ...props
}: CommandPalette04Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const headingId = React.useId()
  const [search, setSearch] = React.useState('')
  const [status, setStatus] = React.useState('')
  const inputRef = React.useRef<HTMLInputElement>(null)
  const result = calculate(search)

  useCommandShortcut(
    (e) => {
      if (!hotkey) return
      e.preventDefault()
      inputRef.current?.focus()
    },
    { key: hotkey ?? 'k' },
  )

  const choose = (item: LauncherItem) => {
    item.onSelect?.()
    onRun?.(item)
    setSearch('')
    setStatus(labels.ran.replace('{label}', item.label))
  }

  const copy = (value: number) => {
    const text = String(value)
    navigator.clipboard?.writeText(text).catch(() => {})
    setStatus(labels.copied.replace('{value}', text))
  }

  // Default tones keep cycling across groups, so neighbors never share a color.
  const offsets = groups.map((_, g) => groups.slice(0, g).reduce((n, x) => n + x.items.length, 0))
  return (
    <section
      data-slot="block-command-palette-04"
      aria-labelledby={headingId}
      className={cn('@container relative isolate w-full overflow-hidden', className)}
      {...props}
    >
      <div className="mx-auto flex max-w-5xl flex-col items-center px-6 py-16 text-center @3xl:py-24">
        {eyebrow != null && (
          <p className="mb-3 text-eyebrow text-muted-foreground uppercase">{eyebrow}</p>
        )}
        <h2 id={headingId} className="max-w-2xl text-balance text-title">
          {title}
        </h2>
        {description != null && (
          <p className="mt-4 max-w-xl text-pretty text-lead text-muted-foreground">{description}</p>
        )}

        <div className="relative mt-10 flex w-full items-start justify-center overflow-hidden rounded-3xl border px-3 py-10 @lg:px-8 @3xl:py-16">
          <div aria-hidden className="absolute inset-0 -z-10">
            <img src={background} alt="" className="size-full object-cover" />
            <div className="absolute top-[10%] left-[15%] size-56 rounded-full bg-(--chart-1) opacity-50 blur-3xl" />
            <div className="absolute right-[10%] bottom-[5%] size-64 rounded-full bg-(--chart-4) opacity-40 blur-3xl" />
          </div>

          <GlassCard depth={3} className="w-full max-w-xl rounded-3xl text-left">
            <Command
              label={labels.bar}
              value={search}
              onValueChange={setSearch}
              onKeyDown={(e) => {
                if (e.key === 'Escape' && search) {
                  e.preventDefault()
                  setSearch('')
                }
              }}
              className="rounded-none bg-transparent [&_[data-slot=command-input-wrapper]]:h-16 [&_[data-slot=command-input-wrapper]]:gap-3 [&_[data-slot=command-input-wrapper]]:border-foreground/10 [&_[data-slot=command-input-wrapper]]:px-5"
            >
              <CommandInput
                ref={inputRef}
                icon={
                  result === null ? (
                    <SearchIcon aria-hidden className="size-5!" />
                  ) : (
                    <CalculatorIcon aria-hidden className="size-5!" />
                  )
                }
                placeholder={labels.placeholder}
                className="text-lg"
              />
              <CommandList className="max-h-[min(25rem,55vh)] p-2">
                <CommandEmpty>{labels.empty}</CommandEmpty>
                {result !== null && (
                  <CommandGroup heading={labels.calculator}>
                    <CommandItem
                      value={search}
                      onSelect={() => copy(result)}
                      className="group/item gap-4 rounded-2xl px-4 py-4 data-[selected]:bg-foreground/10"
                    >
                      <span className="min-w-0 flex-1 truncate text-muted-foreground tabular-nums">
                        {search.trim()}
                      </span>
                      <span aria-hidden className="text-muted-foreground">
                        =
                      </span>
                      <output className="truncate font-semibold text-3xl tabular-nums tracking-tight">
                        {result}
                      </output>
                    </CommandItem>
                  </CommandGroup>
                )}
                {groups.map((group, g) => (
                  <CommandGroup key={group.heading} heading={group.heading}>
                    {group.items.map((item, i) => {
                      const Icon = item.icon
                      const color = item.tone ?? TONES[((offsets[g] ?? 0) + i) % TONES.length]
                      return (
                        <CommandItem
                          key={item.id}
                          value={item.label}
                          keywords={item.keywords}
                          onSelect={() => choose(item)}
                          className="group/item h-14 gap-3.5 rounded-xl px-2.5 data-[selected]:bg-foreground/10"
                        >
                          <span
                            aria-hidden
                            className="flex size-10 shrink-0 items-center justify-center rounded-xl text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.35),0_4px_12px_-4px_rgb(0_0_0/0.4)] [&_svg]:size-5! [&_svg]:text-white!"
                            style={{
                              background: `linear-gradient(to bottom, color-mix(in oklab, ${color} 80%, white), ${color})`,
                            }}
                          >
                            <Icon />
                          </span>
                          <span className="flex min-w-0 flex-1 flex-col">
                            <span className="truncate font-medium">{item.label}</span>
                            {item.subtitle && (
                              <span className="truncate text-muted-foreground text-xs">
                                {item.subtitle}
                              </span>
                            )}
                          </span>
                          {item.type && (
                            <span className="hidden text-muted-foreground text-xs @sm:inline group-data-[selected]/item:hidden">
                              {item.type}
                            </span>
                          )}
                          <kbd className="hidden h-6 min-w-6 items-center justify-center rounded-md border border-foreground/15 bg-background/60 font-sans text-xs group-data-[selected]/item:inline-flex">
                            ↵
                          </kbd>
                        </CommandItem>
                      )
                    })}
                  </CommandGroup>
                ))}
              </CommandList>
              <div className="flex items-center gap-4 border-foreground/10 border-t px-5 py-2.5 text-[0.6875rem] text-muted-foreground">
                {[
                  ['↑↓', labels.navigate],
                  ['↵', result === null ? labels.open : labels.copy],
                  ['esc', labels.clear],
                ].map(([key, text]) => (
                  <span key={key} className="flex items-center gap-1.5">
                    <kbd className="inline-flex h-5 min-w-5 items-center justify-center rounded border border-foreground/15 bg-background/60 px-1 font-sans">
                      {key}
                    </kbd>
                    {text}
                  </span>
                ))}
              </div>
            </Command>
          </GlassCard>
        </div>

        <p aria-live="polite" className="mt-4 min-h-5 text-caption text-muted-foreground">
          {status}
        </p>
      </div>
    </section>
  )
}

export { CommandPalette04 }
