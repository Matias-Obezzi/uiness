'use client'

import {
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronsLeftIcon,
  ChevronsRightIcon,
} from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { useLabels } from '@/lib/labels'
import { cn } from '@/lib/utils'

export interface TransferListItem {
  value: string
  label: string
  /** Shown but cannot be checked or moved. */
  disabled?: boolean
}

export interface TransferListLabels {
  /** Heading of the list on the left. */
  available: string
  /** Heading of the list on the right. */
  chosen: string
  /** Placeholder of each search field. */
  search: string
  /** Name of the search field of a list. */
  searchIn: (list: string) => string
  /** Name of the checkbox in a header that checks every item of its list. */
  checkAll: (list: string) => string
  /** Shown when a list has nothing to show. */
  empty: string
  moveSelectedRight: string
  moveAllRight: string
  moveSelectedLeft: string
  moveAllLeft: string
  /** The count in a header: how many are checked out of how many there are. */
  count: (checked: number, total: number) => string
  /** Read out after a move. */
  moved: (count: number, list: string) => string
}

export const defaultTransferListLabels: TransferListLabels = {
  available: 'Available',
  chosen: 'Chosen',
  search: 'Search…',
  searchIn: (list) => `Search ${list}`,
  checkAll: (list) => `Check all in ${list}`,
  empty: 'Nothing here.',
  moveSelectedRight: 'Move checked to chosen',
  moveAllRight: 'Move all to chosen',
  moveSelectedLeft: 'Move checked to available',
  moveAllLeft: 'Move all to available',
  count: (checked, total) => `${checked}/${total}`,
  moved: (count, list) => `Moved ${count} to ${list}.`,
}

export interface TransferListProps {
  items: TransferListItem[]
  /** Values on the chosen side. Controlled. */
  value?: string[]
  /** Values on the chosen side to start with when uncontrolled. */
  defaultValue?: string[]
  /** Called with the chosen values, in the order of `items`. */
  onValueChange?: (value: string[]) => void
  /** Posts one value per chosen item with a form. */
  name?: string
  disabled?: boolean
  /** Words to use instead of the English ones. A `LabelsProvider` sets them for the whole app. */
  labels?: Partial<TransferListLabels>
  className?: string
}

const search = (items: TransferListItem[], query: string) => {
  const q = query.trim().toLowerCase()
  return q ? items.filter((i) => i.label.toLowerCase().includes(q)) : items
}

/* -------------------------------------------------------------------------------------------------
 * One side
 * -----------------------------------------------------------------------------------------------*/

interface PaneProps {
  title: string
  items: TransferListItem[]
  checked: Set<string>
  onCheck: (values: string[], on: boolean) => void
  /** Move these values to the other side. */
  onMove: (values: string[]) => void
  query: string
  onQueryChange: (query: string) => void
  disabled?: boolean
  labels: TransferListLabels
}

function TransferPane({
  title,
  items,
  checked,
  onCheck,
  onMove,
  query,
  onQueryChange,
  disabled,
  labels,
}: PaneProps) {
  const id = React.useId()
  const [active, setActive] = React.useState<string | null>(null)
  const visible = search(items, query)
  const enabled = visible.filter((i) => !i.disabled)
  const checkedHere = items.filter((i) => checked.has(i.value)).length
  const allChecked = enabled.length > 0 && enabled.every((i) => checked.has(i.value))
  const someChecked = enabled.some((i) => checked.has(i.value))
  const activeIndex = visible.findIndex((i) => i.value === active)
  const optionId = (index: number) => `${id}-${index}`

  React.useEffect(() => {
    if (activeIndex >= 0)
      document.getElementById(optionId(activeIndex))?.scrollIntoView?.({ block: 'nearest' })
  })

  const move = (item: TransferListItem) => {
    if (item.disabled || disabled) return
    // Keep the highlight in the same spot, on the item that slides up into it.
    const rest = visible.filter((i) => i.value !== item.value)
    setActive(rest[Math.min(visible.indexOf(item), rest.length - 1)]?.value ?? null)
    onMove([item.value])
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!visible.length) return
    const current = visible[activeIndex]
    const go = (index: number) => {
      e.preventDefault()
      setActive(visible[Math.max(0, Math.min(visible.length - 1, index))]?.value ?? null)
    }
    if (e.key === 'ArrowDown') go(activeIndex + 1)
    else if (e.key === 'ArrowUp') go(activeIndex < 0 ? 0 : activeIndex - 1)
    else if (e.key === 'Home') go(0)
    else if (e.key === 'End') go(visible.length - 1)
    else if (e.key === ' ' && current) {
      e.preventDefault()
      if (!current.disabled) onCheck([current.value], !checked.has(current.value))
    } else if (e.key === 'Enter' && current) {
      e.preventDefault()
      move(current)
    } else if (e.key === 'a' && (e.metaKey || e.ctrlKey)) {
      e.preventDefault()
      onCheck(
        enabled.map((i) => i.value),
        !allChecked,
      )
    }
  }

  return (
    <div
      data-slot="transfer-list-pane"
      className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-lg border bg-background"
    >
      <div className="flex items-center gap-2 border-b px-3 py-2">
        <Checkbox
          aria-label={labels.checkAll(title)}
          checked={allChecked ? true : someChecked ? 'indeterminate' : false}
          disabled={disabled || enabled.length === 0}
          onCheckedChange={() =>
            onCheck(
              enabled.map((i) => i.value),
              !allChecked,
            )
          }
        />
        <span id={`${id}-title`} className="font-medium text-sm">
          {title}
        </span>
        <span
          data-slot="transfer-list-count"
          className="ml-auto text-muted-foreground text-xs tabular-nums"
        >
          {labels.count(checkedHere, items.length)}
        </span>
      </div>
      <div className="border-b p-2">
        <Input
          type="search"
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          placeholder={labels.search}
          aria-label={labels.searchIn(title)}
          disabled={disabled}
          className="h-8"
        />
      </div>
      <div
        role="listbox"
        aria-multiselectable
        aria-labelledby={`${id}-title`}
        aria-activedescendant={activeIndex >= 0 ? optionId(activeIndex) : undefined}
        aria-disabled={disabled || undefined}
        tabIndex={disabled ? -1 : 0}
        data-slot="transfer-list-list"
        onKeyDown={handleKeyDown}
        onFocus={() => {
          if (activeIndex < 0 && visible[0]) setActive(visible[0].value)
        }}
        className="h-56 overflow-y-auto p-1 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-inset"
      >
        {visible.length === 0 && (
          <p className="px-2 py-6 text-center text-muted-foreground text-sm">{labels.empty}</p>
        )}
        {visible.map((item, index) => {
          const isChecked = checked.has(item.value)
          return (
            // biome-ignore lint/a11y/useKeyWithClickEvents lint/a11y/useFocusableInteractive: focus stays on the listbox, which handles the keys and points at the lit option
            <div
              key={item.value}
              id={optionId(index)}
              role="option"
              aria-selected={isChecked}
              aria-disabled={item.disabled || undefined}
              data-active={index === activeIndex ? '' : undefined}
              data-slot="transfer-list-item"
              onClick={() => {
                setActive(item.value)
                if (!item.disabled && !disabled) onCheck([item.value], !isChecked)
              }}
              onDoubleClick={() => move(item)}
              className="flex h-8 pointer-coarse:h-11 cursor-default select-none items-center gap-2 rounded-md px-2 text-sm data-[active]:bg-accent data-[active]:text-accent-foreground aria-disabled:opacity-50"
            >
              <span
                aria-hidden
                data-checked={isChecked ? '' : undefined}
                className="flex size-4 shrink-0 items-center justify-center rounded-[5px] border border-input shadow-xs data-[checked]:border-primary data-[checked]:bg-primary data-[checked]:text-primary-foreground"
              >
                {isChecked && <CheckIcon className="size-3.5" />}
              </span>
              <span className="truncate">{item.label}</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

/* -------------------------------------------------------------------------------------------------
 * TransferList
 * -----------------------------------------------------------------------------------------------*/

/**
 * Two lists side by side, what is available and what is chosen. Check items and move them
 * across with the buttons, or move one with a double click or Enter. Each list has its own
 * search, and "move all" moves only what the search left showing.
 */
function TransferList({
  items,
  value: valueProp,
  defaultValue,
  onValueChange,
  name,
  disabled,
  labels: labelsProp,
  className,
}: TransferListProps) {
  const labels = useLabels('transfer-list', defaultTransferListLabels, labelsProp)
  const [valueState, setValueState] = React.useState<string[]>(defaultValue ?? [])
  const chosenSet = new Set(valueProp ?? valueState)
  const left = items.filter((i) => !chosenSet.has(i.value))
  const right = items.filter((i) => chosenSet.has(i.value))
  const [checked, setChecked] = React.useState<Set<string>>(() => new Set())
  const [announcement, setAnnouncement] = React.useState('')
  const [queries, setQueries] = React.useState<[string, string]>(['', ''])

  const check = (values: string[], on: boolean) => {
    const next = new Set(checked)
    for (const v of values) {
      if (on) next.add(v)
      else next.delete(v)
    }
    setChecked(next)
  }

  const move = (values: string[], toChosen: boolean) => {
    const moving = values.filter((v) => items.some((i) => i.value === v && !i.disabled))
    if (!moving.length || disabled) return
    const set = new Set(chosenSet)
    for (const v of moving) {
      if (toChosen) set.add(v)
      else set.delete(v)
    }
    const next = items.filter((i) => set.has(i.value)).map((i) => i.value)
    if (valueProp === undefined) setValueState(next)
    onValueChange?.(next)
    setChecked(new Set([...checked].filter((v) => !moving.includes(v))))
    setAnnouncement(labels.moved(moving.length, toChosen ? labels.chosen : labels.available))
  }

  const movable = (list: TransferListItem[]) => list.filter((i) => !i.disabled).map((i) => i.value)
  const checkedIn = (list: TransferListItem[]) => movable(list).filter((v) => checked.has(v))

  // "Move all" moves what the search left showing.
  const buttons: [string, React.ReactNode, string[], boolean][] = [
    [labels.moveAllRight, <ChevronsRightIcon key="a" />, movable(search(left, queries[0])), true],
    [labels.moveSelectedRight, <ChevronRightIcon key="s" />, checkedIn(left), true],
    [labels.moveSelectedLeft, <ChevronLeftIcon key="s" />, checkedIn(right), false],
    [labels.moveAllLeft, <ChevronsLeftIcon key="a" />, movable(search(right, queries[1])), false],
  ]
  const pane = (side: 0 | 1) => ({
    query: queries[side],
    onQueryChange: (q: string) => setQueries(side ? [queries[0], q] : [q, queries[1]]),
    checked,
    onCheck: check,
    disabled,
    labels,
  })

  return (
    <div
      data-slot="transfer-list"
      className={cn(
        'flex w-full flex-col items-stretch gap-3 sm:flex-row sm:items-center',
        className,
      )}
    >
      <TransferPane
        title={labels.available}
        items={left}
        onMove={(v) => move(v, true)}
        {...pane(0)}
      />
      <div data-slot="transfer-list-actions" className="flex justify-center gap-2 sm:flex-col">
        {buttons.map(([label, icon, values, toChosen]) => (
          <Button
            key={label}
            type="button"
            variant="outline"
            size="icon"
            aria-label={label}
            title={label}
            disabled={disabled || values.length === 0}
            onClick={() => move(values, toChosen)}
            // On a narrow screen the lists stack, so the arrows point down and up.
            className="max-sm:rotate-90"
          >
            {icon}
          </Button>
        ))}
      </div>
      <TransferPane
        title={labels.chosen}
        items={right}
        onMove={(v) => move(v, false)}
        {...pane(1)}
      />
      {name && right.map((i) => <input key={i.value} type="hidden" name={name} value={i.value} />)}
      <span role="status" className="sr-only">
        {announcement}
      </span>
    </div>
  )
}

export { TransferList }
