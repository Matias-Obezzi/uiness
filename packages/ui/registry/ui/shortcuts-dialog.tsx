'use client'

import { SearchIcon } from 'lucide-react'
import * as React from 'react'
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { KbdGroup } from '@/components/ui/kbd'
import { useLabels } from '@/lib/labels'
import { cn } from '@/lib/utils'

export interface ShortcutsDialogLabels {
  title: string
  /** Read out when the dialog opens. */
  description: string
  /** Placeholder and name of the search field. */
  search: string
  /** Shown, and read out, when the search matches nothing. */
  empty: string
}

export const defaultShortcutsDialogLabels: ShortcutsDialogLabels = {
  title: 'Keyboard shortcuts',
  description: 'Every shortcut on this page, by section.',
  search: 'Search shortcuts',
  empty: 'No shortcuts match.',
}

export interface Shortcut {
  /** Keys as Kbd reads them, like "mod+k": ⌘ K on a Mac, Ctrl + K elsewhere. */
  keys: string
  description: string
}

export interface ShortcutSection {
  title: string
  shortcuts: Shortcut[]
}

export interface ShortcutsDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  sections: ShortcutSection[]
  /** Classes for the dialog panel. */
  className?: string
  /** Words to use instead of the English ones. A `LabelsProvider` sets them for the whole app. */
  labels?: Partial<ShortcutsDialogLabels>
}

/** Sections whose title matches keep every row; others keep the rows whose words or keys match. */
function filterSections(sections: ShortcutSection[], query: string) {
  const q = query.trim().toLowerCase()
  if (!q) return sections
  return sections
    .map((section) =>
      section.title.toLowerCase().includes(q)
        ? section
        : {
            ...section,
            shortcuts: section.shortcuts.filter(
              (s) => s.description.toLowerCase().includes(q) || s.keys.toLowerCase().includes(q),
            ),
          },
    )
    .filter((section) => section.shortcuts.length)
}

/** Inside the dialog's content, so the search starts empty each time it opens. */
function ShortcutsList({
  sections,
  labels,
}: {
  sections: ShortcutSection[]
  labels: ShortcutsDialogLabels
}) {
  const [query, setQuery] = React.useState('')
  const id = React.useId()
  const visible = filterSections(sections, query)
  return (
    <>
      <div className="relative shrink-0">
        <SearchIcon
          aria-hidden
          className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
        />
        <Input
          type="search"
          aria-label={labels.search}
          placeholder={labels.search}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="pl-9"
        />
      </div>
      <DialogBody className="grid gap-5">
        {visible.map((section, i) => (
          <section key={section.title} aria-labelledby={`${id}-${i}`}>
            <h3
              id={`${id}-${i}`}
              className="mb-1 font-medium text-muted-foreground text-xs uppercase tracking-wide"
            >
              {section.title}
            </h3>
            <dl className="divide-y">
              {section.shortcuts.map((shortcut) => (
                <div
                  key={`${shortcut.keys}-${shortcut.description}`}
                  className="flex items-center justify-between gap-4 py-2 text-sm"
                >
                  <dt>{shortcut.description}</dt>
                  <dd className="shrink-0">
                    <KbdGroup keys={shortcut.keys} />
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
        <p
          aria-live="polite"
          className="py-6 text-center text-muted-foreground text-sm empty:hidden"
        >
          {visible.length ? null : labels.empty}
        </p>
      </DialogBody>
    </>
  )
}

/**
 * The "?" help: every keyboard shortcut, grouped by section, with a search. Pass the shortcuts
 * as data; the keys show the way the platform writes them. Open it with `useShortcutsDialog`.
 */
function ShortcutsDialog({
  open,
  onOpenChange,
  sections,
  className,
  labels: labelsProp,
}: ShortcutsDialogProps) {
  const labels = useLabels('shortcuts-dialog', defaultShortcutsDialogLabels, labelsProp)
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent data-slot="shortcuts-dialog" className={cn('sm:max-w-xl', className)}>
        <DialogHeader>
          <DialogTitle>{labels.title}</DialogTitle>
          <DialogDescription className="sr-only">{labels.description}</DialogDescription>
        </DialogHeader>
        <ShortcutsList sections={sections} labels={labels} />
      </DialogContent>
    </Dialog>
  )
}

/** True when a key press is typing, in a field or in editable text, and not a shortcut. */
function isTyping(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false
  return (
    target.isContentEditable || Boolean(target.closest('input, textarea, select, [role=textbox]'))
  )
}

/**
 * Open state for `ShortcutsDialog`, opened by pressing "?" anywhere but in a field. Spread it:
 * `<ShortcutsDialog {...useShortcutsDialog()} sections={…} />`.
 */
function useShortcutsDialog() {
  const [open, setOpen] = React.useState(false)
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== '?' || e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return
      if (isTyping(e.target)) return
      e.preventDefault()
      setOpen(true)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])
  return { open, onOpenChange: setOpen }
}

export { filterSections, ShortcutsDialog, useShortcutsDialog }
