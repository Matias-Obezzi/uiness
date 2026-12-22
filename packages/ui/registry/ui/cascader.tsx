'use client'

import { CheckIcon, ChevronRightIcon, ChevronsUpDownIcon, SearchIcon } from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { useLabels } from '@/lib/labels'
import { cn } from '@/lib/utils'

export interface CascaderOption {
  value: string
  label: string
  /** The next level. An option without children is a final choice. */
  children?: CascaderOption[]
  disabled?: boolean
}

export interface CascaderLabels {
  /** Shown in the trigger when nothing is picked. */
  placeholder: string
  /** Placeholder of the search field. */
  search: string
  /** Shown when nothing matches the search. */
  empty: string
}

export const defaultCascaderLabels: CascaderLabels = {
  placeholder: 'Select…',
  search: 'Search…',
  empty: 'No results.',
}

export interface CascaderProps {
  options: CascaderOption[]
  /** The picked path, one value per level, like `['es', 'ct', 'bcn']`. Controlled. */
  value?: string[]
  /** The path to start with when uncontrolled. */
  defaultValue?: string[]
  /** Called with the picked path and the options along it. */
  onValueChange?: (value: string[], options: CascaderOption[]) => void
  /** Posts the last value of the path with a form. */
  name?: string
  disabled?: boolean
  /** Words to use instead of the English ones. A `LabelsProvider` sets them for the whole app. */
  labels?: Partial<CascaderLabels>
  /** Classes for the trigger button. */
  className?: string
  /** Classes for the popover panel. */
  contentClassName?: string
  align?: 'start' | 'center' | 'end'
  id?: string
  'aria-label'?: string
  'aria-labelledby'?: string
}

const SEPARATOR = ' / '

/** The options along a path of values, stopping where a value is not found. */
function walk(options: CascaderOption[], path: string[]) {
  const out: CascaderOption[] = []
  let level: CascaderOption[] | undefined = options
  for (const value of path) {
    const option: CascaderOption | undefined = level?.find((o) => o.value === value)
    if (!option) break
    out.push(option)
    level = option.children
  }
  return out
}

/** Every path that ends in a final choice, for the search. */
function leaves(options: CascaderOption[], trail: CascaderOption[] = []): CascaderOption[][] {
  return options.flatMap((o) => {
    if (o.disabled) return []
    const path = [...trail, o]
    return o.children?.length ? leaves(o.children, path) : [path]
  })
}

const enabledIn = (list: CascaderOption[]) => list.filter((o) => !o.disabled)

/**
 * Pick a value from nested options, like country, region and city. Each level opens in its own
 * column as you hover or arrow into it, the search finds any final choice and shows its whole
 * path, and the trigger shows the path you picked.
 */
function Cascader({
  options,
  value: valueProp,
  defaultValue,
  onValueChange,
  name,
  disabled,
  labels: labelsProp,
  className,
  contentClassName,
  align = 'start',
  id,
  ...aria
}: CascaderProps) {
  const labels = useLabels('cascader', defaultCascaderLabels, labelsProp)
  const listId = React.useId()
  const [valueState, setValueState] = React.useState<string[]>(defaultValue ?? [])
  const selected = walk(options, valueProp ?? valueState)
  const [open, setOpen] = React.useState(false)
  const [query, setQuery] = React.useState('')
  // The lit option of each open column, and which column the arrow keys are in.
  const [active, setActive] = React.useState<string[]>([])
  const [column, setColumn] = React.useState(0)
  const [result, setResult] = React.useState(0)

  const activePath = walk(options, active)
  const columns: CascaderOption[][] = [options]
  for (const option of activePath) if (option.children?.length) columns.push(option.children)

  const q = query.trim().toLowerCase()
  const results = React.useMemo(
    () =>
      q
        ? leaves(options).filter((path) => path.some((o) => o.label.toLowerCase().includes(q)))
        : [],
    [options, q],
  )

  const optionId = (col: number, index: number) => `${listId}-${col}-${index}`
  const activeId = q
    ? results[result]
      ? `${listId}-r-${result}`
      : undefined
    : (() => {
        const index = columns[column]?.findIndex((o) => o.value === active[column]) ?? -1
        return index >= 0 ? optionId(column, index) : undefined
      })()

  React.useEffect(() => {
    if (activeId) document.getElementById(activeId)?.scrollIntoView?.({ block: 'nearest' })
  })

  const handleOpenChange = (next: boolean) => {
    setOpen(next)
    if (!next) return
    // Reopen on the picked path, with the arrow keys in its last column.
    const path = selected.map((o) => o.value)
    setActive(path)
    setColumn(Math.max(0, path.length - 1))
    setQuery('')
    setResult(0)
  }

  const pick = (path: CascaderOption[]) => {
    const values = path.map((o) => o.value)
    if (valueProp === undefined) setValueState(values)
    onValueChange?.(values, path)
    setOpen(false)
  }

  /** Light an option in column `col`, which opens its children in the next column. */
  const light = (col: number, option: CascaderOption) => {
    setActive([...active.slice(0, col), option.value])
    setColumn(col)
  }

  /** Enter an option: open its children and step into them, or pick it when it is final. */
  const enter = (col: number, option: CascaderOption) => {
    if (option.disabled) return
    const first = option.children && enabledIn(option.children)[0]
    if (option.children?.length) {
      if (!first) return
      setActive([...active.slice(0, col), option.value, first.value])
      setColumn(col + 1)
    } else pick([...activePath.slice(0, col), option])
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (q) {
      const step = (to: number) => {
        e.preventDefault()
        setResult(Math.max(0, Math.min(results.length - 1, to)))
      }
      if (e.key === 'ArrowDown') step(result + 1)
      else if (e.key === 'ArrowUp') step(result - 1)
      else if (e.key === 'Enter' && results[result]) {
        e.preventDefault()
        pick(results[result])
      }
      return
    }
    const list = enabledIn(columns[column] ?? [])
    const current = list.findIndex((o) => o.value === active[column])
    const go = (index: number) => {
      const option = list[Math.max(0, Math.min(list.length - 1, index))]
      e.preventDefault()
      if (option) light(column, option)
    }
    const option = list[current]
    if (e.key === 'ArrowDown') go(current + 1)
    else if (e.key === 'ArrowUp') go(current < 0 ? list.length - 1 : current - 1)
    else if (e.key === 'Home') go(0)
    else if (e.key === 'End') go(list.length - 1)
    else if ((e.key === 'ArrowRight' || e.key === 'Enter') && option) {
      e.preventDefault()
      if (e.key === 'Enter' || option.children?.length) enter(column, option)
    } else if (e.key === 'ArrowLeft' && column > 0) {
      e.preventDefault()
      setActive(active.slice(0, column))
      setColumn(column - 1)
    }
  }

  const triggerLabel = selected.length
    ? selected.map((o) => o.label).join(SEPARATOR)
    : labels.placeholder

  const row = (
    key: string,
    rowId: string,
    content: React.ReactNode,
    opts: {
      lit: boolean
      checked: boolean
      disabled?: boolean
      branch?: boolean
      onHover?: () => void
      onClick: () => void
    },
  ) => (
    // biome-ignore lint/a11y/useKeyWithClickEvents lint/a11y/useFocusableInteractive: focus stays in the search field, which handles the keys and points at the lit option
    <div
      key={key}
      id={rowId}
      role="option"
      aria-selected={opts.checked}
      aria-disabled={opts.disabled || undefined}
      data-active={opts.lit ? '' : undefined}
      data-slot="cascader-option"
      onPointerMove={opts.disabled ? undefined : opts.onHover}
      onClick={opts.disabled ? undefined : opts.onClick}
      className="flex h-8 pointer-coarse:h-11 cursor-default select-none items-center gap-2 rounded-md px-2 text-sm data-[active]:bg-accent data-[active]:text-accent-foreground aria-disabled:opacity-50"
    >
      <span className="min-w-0 flex-1 truncate">{content}</span>
      {opts.branch ? (
        <ChevronRightIcon className="size-4 shrink-0 opacity-60" />
      ) : (
        <CheckIcon className={cn('size-4 shrink-0', !opts.checked && 'opacity-0')} />
      )}
    </div>
  )

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      {name && <input type="hidden" name={name} value={selected.at(-1)?.value ?? ''} />}
      <PopoverTrigger asChild>
        <Button
          id={id}
          variant="outline"
          role="combobox"
          aria-expanded={open}
          // A combobox does not take its name from its content. With an `id`, a <label> names it.
          aria-label={
            aria['aria-label'] ?? (aria['aria-labelledby'] || id ? undefined : labels.placeholder)
          }
          // The path is read out after the name, since the content is not.
          aria-describedby={selected.length ? `${listId}-value` : undefined}
          aria-labelledby={aria['aria-labelledby']}
          disabled={disabled}
          data-slot="cascader-trigger"
          data-placeholder={selected.length ? undefined : ''}
          className={cn(
            'w-72 justify-between font-normal data-[placeholder]:text-muted-foreground',
            className,
          )}
        >
          <span id={`${listId}-value`} className="truncate">
            {triggerLabel}
          </span>
          <ChevronsUpDownIcon className="opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align={align}
        data-slot="cascader-content"
        className={cn('w-auto max-w-[calc(100vw-2rem)] p-0', contentClassName)}
      >
        <div className="flex items-center gap-2 border-b px-3">
          <SearchIcon className="size-4 shrink-0 opacity-50" />
          <input
            role="combobox"
            aria-expanded
            aria-autocomplete="list"
            aria-controls={q ? `${listId}-r` : `${listId}-${column}`}
            aria-activedescendant={activeId}
            aria-label={labels.search}
            placeholder={labels.search}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setResult(0)
            }}
            onKeyDown={handleKeyDown}
            data-slot="cascader-search"
            className="h-10 pointer-coarse:h-11 w-full min-w-40 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
        </div>
        {q ? (
          <div
            id={`${listId}-r`}
            role="listbox"
            aria-label={labels.search}
            className="max-h-64 w-80 max-w-full overflow-y-auto p-1"
          >
            {results.length === 0 && (
              <p className="py-6 text-center text-muted-foreground text-sm">{labels.empty}</p>
            )}
            {results.map((path, index) => {
              const values = path.map((o) => o.value).join('\u0000')
              return row(values, `${listId}-r-${index}`, path.map((o) => o.label).join(SEPARATOR), {
                lit: index === result,
                checked: values === selected.map((o) => o.value).join('\u0000'),
                onHover: () => setResult(index),
                onClick: () => pick(path),
              })
            })}
          </div>
        ) : (
          <div className="flex max-h-64 overflow-x-auto">
            {columns.map((list, col) => (
              <div
                // Columns are a fixed stack by depth, so the index is the identity.
                // biome-ignore lint/suspicious/noArrayIndexKey: see above.
                key={col}
                id={`${listId}-${col}`}
                role="listbox"
                aria-label={activePath[col - 1]?.label ?? labels.placeholder}
                data-slot="cascader-column"
                className="w-44 shrink-0 overflow-y-auto border-r p-1 last:border-r-0"
              >
                {list.map((option, index) =>
                  row(option.value, optionId(col, index), option.label, {
                    lit: active[col] === option.value,
                    checked:
                      selected[col]?.value === option.value &&
                      activePath.slice(0, col).every((o, i) => o.value === selected[i]?.value),
                    disabled: option.disabled,
                    branch: !!option.children?.length,
                    onHover: () => {
                      if (active[col] !== option.value || column !== col) light(col, option)
                    },
                    onClick: () =>
                      option.children?.length ? light(col, option) : enter(col, option),
                  }),
                )}
              </div>
            ))}
          </div>
        )}
      </PopoverContent>
    </Popover>
  )
}

export { Cascader }
