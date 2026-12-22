'use client'

import {
  CalendarDaysIcon,
  CodeIcon,
  Heading1Icon,
  Heading2Icon,
  ListIcon,
  ListOrderedIcon,
  type LucideIcon,
  MinusIcon,
  QuoteIcon,
  TableIcon,
} from 'lucide-react'
import * as React from 'react'
import { commandScore } from '@/components/ui/command'
import { StreamingMarkdown } from '@/components/ui/streaming-markdown'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { cn } from '@/lib/utils'

export interface SlashCommand {
  id: string
  label: string
  description?: string
  icon: LucideIcon
  keywords?: string[]
  /** What replaces the slash and the word typed after it. A function runs at insert time. */
  insert: string | (() => string)
  /** Where the caret lands inside the inserted text. Default its end. */
  caret?: number
  /** Starts its own line, like a heading or a list. Default true; false for words in a line. */
  block?: boolean
}

export interface CommandPalette05Labels {
  write: string
  preview: string
  /** The accessible name of the text area. */
  editor: string
  placeholder: string
  /** Follows a / key cap above the editor. */
  hint: string
  menu: string
  empty: string
  /** Read out when the menu opens. */
  opened: (count: number) => string
  /** `{label}` is replaced. */
  inserted: string
  /** `{count}` is replaced. */
  words: string
}

export interface CommandPalette05Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  /** The small line above the heading. `null` hides it. */
  eyebrow?: React.ReactNode | null
  title?: React.ReactNode
  description?: React.ReactNode | null
  commands?: SlashCommand[]
  defaultValue?: string
  onValueChange?: (value: string) => void
  labels?: Partial<CommandPalette05Labels>
}

const defaultCommands: SlashCommand[] = [
  {
    id: 'h1',
    label: 'Heading 1',
    description: 'Big section title',
    icon: Heading1Icon,
    keywords: ['title', 'h1'],
    insert: '# ',
  },
  {
    id: 'h2',
    label: 'Heading 2',
    description: 'Medium section title',
    icon: Heading2Icon,
    keywords: ['subtitle', 'h2'],
    insert: '## ',
  },
  {
    id: 'bullets',
    label: 'Bulleted list',
    description: 'A simple list',
    icon: ListIcon,
    keywords: ['ul', 'unordered'],
    insert: '- ',
  },
  {
    id: 'numbers',
    label: 'Numbered list',
    description: 'A list with numbers',
    icon: ListOrderedIcon,
    keywords: ['ol', 'ordered'],
    insert: '1. ',
  },
  {
    id: 'quote',
    label: 'Quote',
    description: 'Words from someone else',
    icon: QuoteIcon,
    keywords: ['blockquote', 'cite'],
    insert: '> ',
  },
  {
    id: 'code',
    label: 'Code block',
    description: 'Code with highlighting',
    icon: CodeIcon,
    keywords: ['snippet', 'pre'],
    insert: '```ts\n\n```\n',
    caret: 6,
  },
  {
    id: 'table',
    label: 'Table',
    description: 'Rows and columns',
    icon: TableIcon,
    keywords: ['grid'],
    insert: '| Column | Column |\n| --- | --- |\n| Cell | Cell |\n',
  },
  {
    id: 'divider',
    label: 'Divider',
    description: 'A line between parts',
    icon: MinusIcon,
    keywords: ['hr', 'rule', 'separator'],
    insert: '---\n',
  },
  {
    id: 'date',
    label: 'Today’s date',
    description: 'Insert the date',
    icon: CalendarDaysIcon,
    keywords: ['today', 'now'],
    insert: () => new Date().toLocaleDateString(undefined, { dateStyle: 'long' }),
    block: false,
  },
]

const defaultLabels: CommandPalette05Labels = {
  write: 'Write',
  preview: 'Preview',
  editor: 'Note',
  placeholder: 'Write something, or type / for commands…',
  hint: 'for commands',
  menu: 'Commands',
  empty: 'No commands match',
  opened: (count: number) =>
    `${count} commands. Up and down to choose, Enter to insert, Escape to dismiss.`,
  inserted: 'Inserted {label}',
  words: '{count} words',
}

const defaultText =
  '# Launch notes\n\nType / at the start of a line to add a heading, a list, a table and more.\n\n'

/** A slash at the start or after a space, and the word typed after it so far, right before `caret`. */
export function slashToken(value: string, caret: number) {
  const match = /(^|\s)\/([\w-]*)$/.exec(value.slice(0, caret))
  if (!match) return null
  const query = match[2] ?? ''
  return { start: caret - query.length - 1, query }
}

const MIRRORED = [
  'box-sizing',
  'width',
  'padding-top',
  'padding-right',
  'padding-bottom',
  'padding-left',
  'border-top-width',
  'border-left-width',
  'font-family',
  'font-size',
  'font-weight',
  'line-height',
  'letter-spacing',
  'tab-size',
]

/** Where character `index` sits inside the text area, from a hidden copy laid out the same way. */
function caretPoint(el: HTMLTextAreaElement, index: number) {
  const style = getComputedStyle(el)
  const mirror = document.createElement('div')
  for (const prop of MIRRORED) mirror.style.setProperty(prop, style.getPropertyValue(prop))
  mirror.style.cssText +=
    ';position:absolute;visibility:hidden;top:0;left:0;white-space:pre-wrap;overflow-wrap:break-word'
  mirror.textContent = el.value.slice(0, index)
  const marker = document.createElement('span')
  marker.textContent = '\u200b'
  mirror.append(marker)
  document.body.append(mirror)
  const point = {
    top: el.offsetTop + marker.offsetTop + marker.offsetHeight - el.scrollTop,
    left: el.offsetLeft + marker.offsetLeft - el.scrollLeft,
  }
  mirror.remove()
  return point
}

/**
 * A note editor with a slash menu. Typing / at the start of a line, or after a space, opens a
 * menu of blocks at the caret; the words that follow filter it, arrows choose, Enter or Tab
 * inserts and Escape leaves the slash as typed. It writes markdown, and Preview shows it
 * rendered.
 */
function CommandPalette05({
  eyebrow = 'Slash commands',
  title = 'Format without leaving the keyboard',
  description = 'Type a slash anywhere a line begins and pick what comes next: headings, lists, tables, code and more.',
  commands = defaultCommands,
  defaultValue = defaultText,
  onValueChange,
  labels: labelsProp,
  className,
  ...props
}: CommandPalette05Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const headingId = React.useId()
  const listId = React.useId()
  const [value, setValue] = React.useState(defaultValue)
  const [caret, setCaret] = React.useState(-1)
  const [focused, setFocused] = React.useState(false)
  // The slash the reader dismissed with Escape: its menu stays shut until a new slash.
  const [dismissed, setDismissed] = React.useState(-1)
  const [active, setActive] = React.useState(0)
  const [anchor, setAnchor] = React.useState({ start: -1, top: 0, left: 0 })
  const [status, setStatus] = React.useState('')
  const ref = React.useRef<HTMLTextAreaElement>(null)
  const pendingCaret = React.useRef<number | null>(null)

  const token = caret < 0 ? null : slashToken(value, caret)
  const open = focused && token !== null && token.start !== dismissed
  const matches = open
    ? commands
        .map((command) => ({
          command,
          score: commandScore(command.label, token.query, command.keywords),
        }))
        .filter((m) => m.score > 0)
        .sort((a, b) => b.score - a.score)
        .map((m) => m.command)
    : []
  const current = matches[Math.min(active, matches.length - 1)]
  const optionId = (id: string) => `${listId}-${id}`

  // Puts the caret after inserted text, once the text area holds it.
  React.useLayoutEffect(() => {
    const at = pendingCaret.current
    if (at === null || !ref.current) return
    pendingCaret.current = null
    ref.current.setSelectionRange(at, at)
  })

  const sync = (el: HTMLTextAreaElement) => {
    const at = el.selectionStart
    setCaret(at)
    const next = slashToken(el.value, at)
    if (!next) {
      // The slash is gone, so a new one in the same place opens the menu again.
      if (anchor.start !== -1) setAnchor((a) => ({ ...a, start: -1 }))
      if (dismissed !== -1) setDismissed(-1)
    } else if (next.start !== anchor.start) {
      setAnchor({ start: next.start, ...caretPoint(el, next.start) })
      setActive(0)
      setStatus(labels.opened(commands.length))
    }
  }

  const change = (next: string) => {
    setValue(next)
    onValueChange?.(next)
  }

  const insert = (command: SlashCommand) => {
    if (!token) return
    const text = typeof command.insert === 'function' ? command.insert() : command.insert
    const newline =
      command.block !== false && token.start > 0 && value[token.start - 1] !== '\n' ? '\n' : ''
    const at = token.start + newline.length + (command.caret ?? text.length)
    pendingCaret.current = at
    change(value.slice(0, token.start) + newline + text + value.slice(caret))
    setCaret(at)
    setAnchor((a) => ({ ...a, start: -1 }))
    setStatus(labels.inserted.replace('{label}', command.label))
  }

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (!open) return
    if (e.key === 'Escape') {
      e.preventDefault()
      setDismissed(token.start)
      return
    }
    if (!current) return
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      const from = Math.min(active, matches.length - 1)
      setActive((from + (e.key === 'ArrowDown' ? 1 : -1) + matches.length) % matches.length)
    } else if (
      (e.key === 'Enter' || e.key === 'Tab') &&
      !e.shiftKey &&
      !e.nativeEvent.isComposing
    ) {
      e.preventDefault()
      insert(current)
    }
  }

  const words = value.trim() ? value.trim().split(/\s+/).length : 0

  return (
    <section
      data-slot="block-command-palette-05"
      aria-labelledby={headingId}
      // Not clipped: the slash menu may hang below the editor.
      className={cn('@container relative isolate w-full', className)}
      {...props}
    >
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

        <Tabs
          defaultValue="write"
          className="mt-10 w-full max-w-2xl gap-0 overflow-visible rounded-2xl border bg-background text-left shadow-sm"
        >
          <div className="flex items-center justify-between gap-3 border-b px-3 py-2">
            <TabsList className="h-8">
              <TabsTrigger value="write">{labels.write}</TabsTrigger>
              <TabsTrigger value="preview">{labels.preview}</TabsTrigger>
            </TabsList>
            <span className="hidden items-center gap-1.5 text-muted-foreground text-xs @sm:flex">
              <kbd className="inline-flex h-5 min-w-5 items-center justify-center rounded border border-b-2 bg-muted px-1 font-sans">
                /
              </kbd>
              {labels.hint}
            </span>
          </div>

          <TabsContent value="write" className="relative">
            <textarea
              ref={ref}
              aria-label={labels.editor}
              aria-controls={open ? listId : undefined}
              aria-autocomplete="list"
              aria-activedescendant={open && current ? optionId(current.id) : undefined}
              placeholder={labels.placeholder}
              value={value}
              onChange={(e) => {
                change(e.target.value)
                sync(e.target)
              }}
              onSelect={(e) => sync(e.currentTarget)}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              onKeyDown={onKeyDown}
              spellCheck
              className="block min-h-72 w-full resize-y bg-transparent px-5 py-4 font-mono text-sm leading-6 outline-none placeholder:text-muted-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-inset"
            />
            {open && (
              <div
                id={listId}
                role="listbox"
                aria-label={labels.menu}
                className="absolute z-10 w-64 animate-in overflow-hidden rounded-xl border bg-popover p-1 text-popover-foreground shadow-lg fade-in-0 zoom-in-95 duration-(--duration-fast,150ms) motion-reduce:animate-none"
                style={{
                  top: anchor.top + 4,
                  left: `max(0.5rem, min(${anchor.left}px, calc(100% - 16.5rem)))`,
                }}
              >
                {matches.length === 0 ? (
                  <p className="px-2 py-3 text-center text-muted-foreground text-sm">
                    {labels.empty}
                  </p>
                ) : (
                  <div className="max-h-64 overflow-y-auto">
                    {matches.map((command) => {
                      const Icon = command.icon
                      const selected = command === current
                      return (
                        // biome-ignore lint/a11y/useKeyWithClickEvents: keys are handled by the text area
                        <div
                          key={command.id}
                          id={optionId(command.id)}
                          role="option"
                          tabIndex={-1}
                          aria-selected={selected}
                          data-selected={selected ? '' : undefined}
                          onPointerMove={() => {
                            const at = matches.indexOf(command)
                            if (at !== active) setActive(at)
                          }}
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => insert(command)}
                          className="flex cursor-pointer select-none items-center gap-3 rounded-lg px-2 py-1.5 data-[selected]:bg-accent data-[selected]:text-accent-foreground"
                        >
                          <span className="flex size-8 shrink-0 items-center justify-center rounded-md border bg-background text-muted-foreground">
                            <Icon aria-hidden className="size-4" />
                          </span>
                          <span className="flex min-w-0 flex-col">
                            <span className="truncate font-medium text-sm">{command.label}</span>
                            {command.description && (
                              <span className="truncate text-muted-foreground text-xs">
                                {command.description}
                              </span>
                            )}
                          </span>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            )}
          </TabsContent>

          <TabsContent value="preview" className="min-h-72 px-5 py-4">
            <StreamingMarkdown>{value}</StreamingMarkdown>
          </TabsContent>

          <p className="border-t px-4 py-2 text-muted-foreground text-xs tabular-nums">
            {labels.words.replace('{count}', String(words))}
          </p>
        </Tabs>

        <p aria-live="polite" className="sr-only">
          {status}
        </p>
      </div>
    </section>
  )
}

export { CommandPalette05 }
