'use client'

import { SquareFunctionIcon } from 'lucide-react'
import * as React from 'react'
import { useLabels } from '@/lib/labels'
import { cn } from '@/lib/utils'

/* -------------------------------------------------------------------------------------------------
 * Formulas. Plain functions, so the evaluator is easy to test on its own.
 * -----------------------------------------------------------------------------------------------*/

/** What a cell works out to: a number, text, or an error code like `#DIV/0!`. */
export type CellValue = number | string | { error: string }

/** Column letters from an index: 0 is A, 25 is Z, 26 is AA. */
export function columnName(index: number): string {
  let name = ''
  for (let n = index + 1; n > 0; n = Math.floor((n - 1) / 26)) {
    name = String.fromCharCode(65 + ((n - 1) % 26)) + name
  }
  return name
}

/** `"B3"` to `[2, 1]`, row then column, both from 0. `null` when it is not a reference. */
export function parseRef(ref: string): [number, number] | null {
  const m = /^([A-Z]+)([1-9]\d*)$/i.exec(ref)
  if (!m?.[1] || !m[2]) return null
  let col = 0
  for (const ch of m[1].toUpperCase()) col = col * 26 + ch.charCodeAt(0) - 64
  return [Number(m[2]) - 1, col - 1]
}

class SheetError extends Error {}

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0)
const average = (xs: number[]) => {
  if (!xs.length) throw new SheetError('#DIV/0!')
  return sum(xs) / xs.length
}
const FUNCTIONS: Record<string, (xs: number[]) => number> = {
  SUM: sum,
  AVG: average,
  AVERAGE: average,
  MIN: (xs) => (xs.length ? xs.reduce((a, b) => Math.min(a, b)) : 0),
  MAX: (xs) => (xs.length ? xs.reduce((a, b) => Math.max(a, b)) : 0),
}

const NUMBER = /^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i

/** A typed value as a number when it reads as one, else the text as typed. */
function literal(raw: string): CellValue {
  const t = raw.trim()
  return NUMBER.test(t) ? Number(t) : raw
}

/**
 * Works out one formula, without its `=`: numbers, cell references, `+ - * /`, parentheses and
 * `SUM`, `AVG`, `MIN`, `MAX` over ranges like `A1:B3`. `read` gives the value of another cell.
 */
function evaluateFormula(src: string, read: (row: number, col: number) => CellValue): number {
  const tokens = src.match(/\d*\.?\d+|[A-Z]+\d+(?::[A-Z]+\d+)?|[A-Z]+|\S/gi) ?? []
  let i = 0
  const fail = (): never => {
    throw new SheetError('#ERROR!')
  }
  const num = (v: CellValue): number => {
    if (typeof v === 'number') return v
    if (typeof v === 'object') throw new SheetError(v.error)
    if (v === '') return 0
    throw new SheetError('#VALUE!')
  }
  // The numbers of a range or a single cell given to a function; text and blanks are skipped.
  const collect = (token: string, out: number[]) => {
    const [a, b = a] = token.split(':').map(parseRef)
    if (!a || !b) fail()
    const [r1, c1] = a as [number, number]
    const [r2, c2] = b as [number, number]
    for (let r = Math.min(r1, r2); r <= Math.max(r1, r2); r++) {
      for (let c = Math.min(c1, c2); c <= Math.max(c1, c2); c++) {
        const v = read(r, c)
        if (typeof v === 'object') throw new SheetError(v.error)
        if (typeof v === 'number') out.push(v)
      }
    }
  }

  const factor = (): number => {
    const t = tokens[i++] ?? fail()
    if (t === '-') return -factor()
    if (t === '+') return factor()
    if (t === '(') {
      const v = expr()
      if (tokens[i++] !== ')') fail()
      return v
    }
    if (/^[\d.]/.test(t)) return Number(t)
    const ref = parseRef(t)
    if (ref) return num(read(...ref))
    if (!/^[A-Z]+$/i.test(t) || tokens[i++] !== '(') fail()
    const fn = FUNCTIONS[t.toUpperCase()]
    if (!fn) throw new SheetError('#NAME?')
    const values: number[] = []
    while (tokens[i] !== ')') {
      const arg = tokens[i] ?? fail()
      if (/^[A-Z]+\d+/i.test(arg) && (tokens[i + 1] === ',' || tokens[i + 1] === ')')) {
        collect(arg, values)
        i++
      } else values.push(expr())
      if (tokens[i] === ',') i++
      else if (tokens[i] !== ')') fail()
    }
    i++
    return fn(values)
  }
  const term = (): number => {
    let v = factor()
    while (tokens[i] === '*' || tokens[i] === '/') {
      const op = tokens[i++]
      const rhs = factor()
      if (op === '/' && rhs === 0) throw new SheetError('#DIV/0!')
      v = op === '*' ? v * rhs : v / rhs
    }
    return v
  }
  const expr = (): number => {
    let v = term()
    while (tokens[i] === '+' || tokens[i] === '-') v = tokens[i++] === '+' ? v + term() : v - term()
    return v
  }

  const value = expr()
  if (i < tokens.length) fail()
  return value
}

/**
 * The value of every cell of `data`. Cells that start with `=` are formulas. A formula that
 * refers back to itself, directly or through others, comes out as `#CYCLE!` instead of looping.
 */
export function evaluateSheet(data: readonly (readonly string[])[]): CellValue[][] {
  const done = new Map<string, CellValue>()
  const visiting = new Set<string>()
  // shortcut: recursion follows a chain of references, so tens of thousands chained could overflow the stack; go iterative if sheets get that deep.
  const read = (row: number, col: number): CellValue => {
    const raw = data[row]?.[col] ?? ''
    if (!raw.startsWith('=')) return literal(raw)
    const key = `${row},${col}`
    const known = done.get(key)
    if (known !== undefined) return known
    if (visiting.has(key)) throw new SheetError('#CYCLE!')
    visiting.add(key)
    let value: CellValue
    try {
      value = evaluateFormula(raw.slice(1), read)
    } catch (error) {
      if (!(error instanceof SheetError)) throw error
      value = { error: error.message }
    }
    visiting.delete(key)
    done.set(key, value)
    return value
  }
  return data.map((row, r) => row.map((_, c) => read(r, c)))
}

/** A value as the cell shows it. Rounds away float noise, so 0.1 + 0.2 shows 0.3. */
export function formatValue(value: CellValue | undefined): string {
  if (value === undefined) return ''
  if (typeof value === 'object') return value.error
  if (typeof value === 'number') return String(Number(value.toPrecision(12)))
  return value
}

/* -------------------------------------------------------------------------------------------------
 * Clipboard. Tab separated, quoted where needed, the way Excel and Google Sheets read and write it.
 * -----------------------------------------------------------------------------------------------*/

export function toTSV(rows: readonly (readonly string[])[]): string {
  return rows
    .map((row) =>
      row.map((s) => (/[\t\n\r"]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s)).join('\t'),
    )
    .join('\n')
}

export function parseTSV(text: string): string[][] {
  const rows: string[][] = [[]]
  let cell = ''
  let quoted = false
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    const row = rows[rows.length - 1] as string[]
    if (quoted) {
      if (ch !== '"') cell += ch
      else if (text[i + 1] === '"') {
        cell += '"'
        i++
      } else quoted = false
    } else if (ch === '"' && cell === '') quoted = true
    else if (ch === '\t') {
      row.push(cell)
      cell = ''
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++
      row.push(cell)
      cell = ''
      rows.push([])
    } else cell += ch
  }
  ;(rows[rows.length - 1] as string[]).push(cell)
  // The newline Excel and Sheets put after the last row is not an empty row.
  const last = rows[rows.length - 1]
  if (rows.length > 1 && last?.length === 1 && last[0] === '') rows.pop()
  return rows
}

/* -------------------------------------------------------------------------------------------------
 * Spreadsheet
 * -----------------------------------------------------------------------------------------------*/

export interface SpreadsheetLabels {
  /** Accessible name of the grid. */
  sheet: string
  /** Accessible name of the formula bar. */
  formula: string
  /** Accessible name of the box that shows the selected cell, like "B2". */
  selection: string
  resizeColumn: (column: string) => string
}

export const defaultSpreadsheetLabels: SpreadsheetLabels = {
  sheet: 'Spreadsheet',
  formula: 'Formula',
  selection: 'Selected cells',
  resizeColumn: (column: string) => `Resize column ${column}`,
}

export interface SpreadsheetProps
  extends Omit<React.ComponentProps<'div'>, 'defaultValue' | 'onChange'> {
  /** The cells as typed, by row then column. Formulas start with `=`. */
  value?: string[][]
  defaultValue?: string[][]
  /** Called with every cell after each change. */
  onChange?: (data: string[][]) => void
  /** Rows shown at least. The grid grows to fit the data. Default 20. */
  rows?: number
  /** Columns shown at least. Default 8. */
  columns?: number
  /** Words to use instead of the English ones. A `LabelsProvider` sets them for the whole app. */
  labels?: Partial<SpreadsheetLabels>
}

type Cell = [number, number]
interface Edit {
  row: number
  col: number
  draft: string
  /** Typed in the cell itself, or in the formula bar. */
  inCell: boolean
}

const WIDTH = 96
const MIN_WIDTH = 40

/**
 * An editable grid of cells with formulas. Select with a click, a drag or Shift and the arrows;
 * type to replace a cell, Enter or F2 to edit it. Copy and paste go as tab-separated text, so
 * ranges move to and from Excel and Google Sheets.
 */
function Spreadsheet({
  value: valueProp,
  defaultValue = [],
  onChange,
  rows = 20,
  columns = 8,
  labels: labelsProp,
  className,
  ...props
}: SpreadsheetProps) {
  const labels = useLabels('spreadsheet', defaultSpreadsheetLabels, labelsProp)
  const [uncontrolled, setUncontrolled] = React.useState(defaultValue)
  const data = valueProp ?? uncontrolled
  const values = React.useMemo(() => evaluateSheet(data), [data])
  const rowCount = Math.max(rows, data.length)
  const colCount = Math.max(columns, ...data.map((r) => r.length))

  const [active, setActive] = React.useState<Cell>([0, 0])
  const [end, setEnd] = React.useState<Cell>([0, 0])
  const [edit, setEditState] = React.useState<Edit | null>(null)
  const [widths, setWidths] = React.useState<number[]>([])
  // The edit as handlers see it right now; blur can fire after Enter already committed.
  const editRef = React.useRef<Edit | null>(null)
  const dragging = React.useRef(false)
  const resizing = React.useRef<{ x: number; width: number } | null>(null)
  const gridRef = React.useRef<HTMLTableElement>(null)
  const nameId = React.useId()

  React.useEffect(() => {
    const stop = () => {
      dragging.current = false
    }
    window.addEventListener('pointerup', stop)
    return () => window.removeEventListener('pointerup', stop)
  }, [])

  const top = Math.min(active[0], end[0])
  const bottom = Math.max(active[0], end[0])
  const left = Math.min(active[1], end[1])
  const right = Math.max(active[1], end[1])
  const name = (r: number, c: number) => `${columnName(c)}${r + 1}`
  const raw = (r: number, c: number) => data[r]?.[c] ?? ''
  const widthOf = (c: number) => widths[c] ?? WIDTH

  const setEdit = (next: Edit | null) => {
    editRef.current = next
    setEditState(next)
  }

  const write = (edits: [number, number, string][]) => {
    const next = data.map((row) => [...row])
    for (const [r, c, v] of edits) {
      // Clearing a cell that was never written leaves the data as small as it was.
      if (v === '' && next[r]?.[c] === undefined) continue
      while (next.length <= r) next.push([])
      const row = next[r] as string[]
      while (row.length < c) row.push('')
      row[c] = v
    }
    if (valueProp === undefined) setUncontrolled(next)
    onChange?.(next)
  }

  const commit = () => {
    const e = editRef.current
    if (!e) return
    setEdit(null)
    if (e.draft !== raw(e.row, e.col)) write([[e.row, e.col, e.draft]])
  }

  const cellAt = (r: number, c: number) =>
    gridRef.current?.querySelector<HTMLElement>(`[data-row="${r}"][data-col="${c}"]`)

  const select = (r: number, c: number, extend = false) => {
    const cell: Cell = [
      Math.min(Math.max(0, r), rowCount - 1),
      Math.min(Math.max(0, c), colCount - 1),
    ]
    setEnd(cell)
    if (extend) {
      cellAt(...cell)?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
      return
    }
    setActive(cell)
    cellAt(...cell)?.focus()
  }

  const startEdit = (draft = raw(...active)) =>
    setEdit({ row: active[0], col: active[1], draft, inCell: true })

  const clear = () => {
    const edits: [number, number, string][] = []
    for (let r = top; r <= bottom; r++) for (let c = left; c <= right; c++) edits.push([r, c, ''])
    write(edits)
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTableElement>) => {
    // Keys typed into the editor or a resize handle stay there.
    if ((e.target as HTMLElement).dataset.slot !== 'spreadsheet-cell') return
    const mod = e.ctrlKey || e.metaKey
    const [r, c] = e.shiftKey ? end : active
    const moves: Record<string, Cell> = {
      ArrowUp: [mod ? 0 : r - 1, c],
      ArrowDown: [mod ? rowCount - 1 : r + 1, c],
      ArrowLeft: [r, mod ? 0 : c - 1],
      ArrowRight: [r, mod ? colCount - 1 : c + 1],
      Home: [mod ? 0 : r, 0],
      End: [mod ? rowCount - 1 : r, colCount - 1],
    }
    const move = moves[e.key]
    if (move) {
      e.preventDefault()
      select(...move, e.shiftKey)
    } else if (e.key === 'Tab') {
      const next = active[1] + (e.shiftKey ? -1 : 1)
      // At either edge Tab leaves the grid, so it is never a trap.
      if (next < 0 || next >= colCount) return
      e.preventDefault()
      select(active[0], next)
    } else if (e.key === 'Enter' || e.key === 'F2') {
      e.preventDefault()
      startEdit()
    } else if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault()
      clear()
    } else if (e.key === 'Escape') {
      setEnd(active)
    } else if (mod && e.key.toLowerCase() === 'a') {
      e.preventDefault()
      setActive([0, 0])
      setEnd([rowCount - 1, colCount - 1])
    } else if (e.key.length === 1 && !mod && !e.altKey) {
      // shortcut: the first key starts the edit itself, so IME composition begins in the editor only from the second key.
      e.preventDefault()
      startEdit(e.key)
    }
  }

  const handleEditorKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault()
      setEdit(null)
      cellAt(...active)?.focus()
    } else if (e.key === 'Enter' || e.key === 'Tab') {
      e.preventDefault()
      commit()
      const by = e.shiftKey ? -1 : 1
      if (e.key === 'Enter') select(active[0] + by, active[1])
      else select(active[0], active[1] + by)
    }
  }

  const copyRange = () => {
    const out: string[][] = []
    for (let r = top; r <= bottom; r++) {
      const row: string[] = []
      for (let c = left; c <= right; c++) row.push(formatValue(values[r]?.[c]))
      out.push(row)
    }
    return toTSV(out)
  }

  const fromGrid = (e: React.SyntheticEvent) =>
    (e.target as HTMLElement).dataset.slot === 'spreadsheet-cell'

  const handlePaste = (e: React.ClipboardEvent<HTMLTableElement>) => {
    if (!fromGrid(e)) return
    e.preventDefault()
    const pasted = parseTSV(e.clipboardData.getData('text/plain'))
    const edits: [number, number, string][] = []
    const single = pasted.length === 1 && pasted[0]?.length === 1
    if (single) {
      // One value pasted over a range fills the range, as in Excel.
      for (let r = top; r <= bottom; r++)
        for (let c = left; c <= right; c++) edits.push([r, c, pasted[0]?.[0] ?? ''])
    } else {
      pasted.forEach((row, dr) => {
        row.forEach((v, dc) => {
          edits.push([top + dr, left + dc, v])
        })
      })
      setActive([top, left])
      setEnd([top + pasted.length - 1, left + Math.max(...pasted.map((r) => r.length)) - 1])
    }
    write(edits)
  }

  const resize = (c: number, width: number) =>
    setWidths((w) => {
      const next = [...w]
      next[c] = Math.max(MIN_WIDTH, Math.round(width))
      return next
    })

  const selection =
    top === bottom && left === right ? name(...active) : `${name(top, left)}:${name(bottom, right)}`
  const barValue = edit ? edit.draft : raw(...active)

  return (
    <div
      data-slot="spreadsheet"
      className={cn('flex min-h-0 flex-col overflow-hidden rounded-lg border text-sm', className)}
      {...props}
    >
      <div data-slot="spreadsheet-formula-bar" className="flex items-center gap-2 border-b p-1.5">
        <output
          id={nameId}
          aria-label={labels.selection}
          className="w-20 shrink-0 truncate rounded-md border px-2 py-1 text-center font-mono text-xs"
        >
          {selection}
        </output>
        <SquareFunctionIcon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
        <input
          data-slot="spreadsheet-formula"
          aria-label={labels.formula}
          aria-describedby={nameId}
          value={barValue}
          spellCheck={false}
          autoComplete="off"
          onChange={(e) =>
            setEdit({ row: active[0], col: active[1], draft: e.target.value, inCell: false })
          }
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key !== 'Enter' && e.key !== 'Escape') return
            e.preventDefault()
            if (e.key === 'Enter') commit()
            else setEdit(null)
            cellAt(...active)?.focus()
          }}
          className="h-8 pointer-coarse:h-11 min-w-0 flex-1 rounded-md bg-transparent px-2 font-mono text-xs outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
        />
      </div>
      <div className="min-h-0 flex-1 overflow-auto overscroll-contain">
        <table
          ref={gridRef}
          // biome-ignore lint/a11y/noNoninteractiveElementToInteractiveRole: the ARIA grid pattern on a table, like the calendar
          role="grid"
          aria-label={labels.sheet}
          aria-multiselectable
          onKeyDown={handleKeyDown}
          onCopy={(e) => {
            if (!fromGrid(e)) return
            e.preventDefault()
            e.clipboardData.setData('text/plain', copyRange())
          }}
          onCut={(e) => {
            if (!fromGrid(e)) return
            e.preventDefault()
            e.clipboardData.setData('text/plain', copyRange())
            clear()
          }}
          onPaste={handlePaste}
          className="table-fixed select-none border-separate border-spacing-0"
          style={{
            width:
              40 +
              Array.from({ length: colCount }, (_, c) => widthOf(c)).reduce((a, b) => a + b, 0),
          }}
        >
          <colgroup>
            <col style={{ width: 40 }} />
            {Array.from({ length: colCount }, (_, c) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: columns are positions
              <col key={c} style={{ width: widthOf(c) }} />
            ))}
          </colgroup>
          <thead>
            <tr>
              <td className="sticky top-0 left-0 z-20 border-r border-b bg-muted" />
              {Array.from({ length: colCount }, (_, c) => (
                <th
                  // biome-ignore lint/suspicious/noArrayIndexKey: columns are positions
                  key={c}
                  scope="col"
                  className={cn(
                    'sticky top-0 z-10 h-7 border-r border-b bg-muted font-medium text-muted-foreground text-xs',
                    c >= left && c <= right && 'bg-accent text-accent-foreground',
                  )}
                >
                  {columnName(c)}
                  {/* biome-ignore lint/a11y/useSemanticElements: an hr cannot be dragged or focused */}
                  <div
                    role="separator"
                    aria-orientation="vertical"
                    aria-label={labels.resizeColumn(columnName(c))}
                    aria-valuenow={widthOf(c)}
                    aria-valuemin={MIN_WIDTH}
                    // Only the selected column's handle is a tab stop, so the grid stays one stop.
                    tabIndex={c === active[1] ? 0 : -1}
                    onPointerDown={(e) => {
                      e.preventDefault()
                      e.currentTarget.setPointerCapture(e.pointerId)
                      resizing.current = { x: e.clientX, width: widthOf(c) }
                    }}
                    onPointerMove={(e) => {
                      const start = resizing.current
                      if (start && e.currentTarget.hasPointerCapture(e.pointerId))
                        resize(c, start.width + e.clientX - start.x)
                    }}
                    onPointerUp={() => {
                      resizing.current = null
                    }}
                    onKeyDown={(e) => {
                      const by = e.shiftKey ? 32 : 8
                      if (e.key === 'ArrowLeft') resize(c, widthOf(c) - by)
                      else if (e.key === 'ArrowRight') resize(c, widthOf(c) + by)
                      else return
                      e.preventDefault()
                    }}
                    className="pointer-coarse:after:absolute absolute inset-y-0 -right-1 z-10 w-2 cursor-col-resize touch-none outline-none pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))] hover:bg-ring/50 focus-visible:bg-ring"
                  />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: rowCount }, (_, r) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: rows are positions
              <tr key={r}>
                <th
                  scope="row"
                  className={cn(
                    'sticky left-0 z-10 border-r border-b bg-muted font-medium text-muted-foreground text-xs tabular-nums',
                    r >= top && r <= bottom && 'bg-accent text-accent-foreground',
                  )}
                >
                  {r + 1}
                </th>
                {Array.from({ length: colCount }, (_, c) => {
                  const value = values[r]?.[c]
                  const isActive = r === active[0] && c === active[1]
                  const editing = edit?.inCell && edit.row === r && edit.col === c
                  return (
                    <td
                      // biome-ignore lint/suspicious/noArrayIndexKey: cells are positions
                      key={c}
                      // biome-ignore lint/a11y/noNoninteractiveElementToInteractiveRole: said outright, as some tools miss the implicit gridcell
                      role="gridcell"
                      data-slot="spreadsheet-cell"
                      data-row={r}
                      data-col={c}
                      data-active={isActive || undefined}
                      aria-selected={r >= top && r <= bottom && c >= left && c <= right}
                      tabIndex={isActive ? 0 : -1}
                      onPointerDown={(e) => {
                        if (e.button !== 0 || editing) return
                        commit()
                        if (e.shiftKey) setEnd([r, c])
                        else {
                          setActive([r, c])
                          setEnd([r, c])
                          dragging.current = true
                        }
                      }}
                      onPointerEnter={() => {
                        // shortcut: drag selects with a mouse or pen; on touch a drag scrolls the grid instead.
                        if (dragging.current) setEnd([r, c])
                      }}
                      onDoubleClick={() => startEdit()}
                      className={cn(
                        'h-8 max-w-0 truncate border-r border-b px-2 outline-none',
                        'aria-selected:bg-primary/10 data-active:shadow-[inset_0_0_0_2px_var(--color-primary)]',
                        typeof value === 'number' && 'text-right tabular-nums',
                        typeof value === 'object' && 'text-destructive',
                        editing && 'p-0',
                      )}
                    >
                      {editing ? (
                        <input
                          ref={focusEnd}
                          data-slot="spreadsheet-editor"
                          aria-label={name(r, c)}
                          value={edit.draft}
                          spellCheck={false}
                          autoComplete="off"
                          onChange={(e) => setEdit({ ...edit, draft: e.target.value })}
                          onKeyDown={handleEditorKeyDown}
                          onBlur={commit}
                          className="size-full bg-background px-2 font-mono text-xs outline-none"
                        />
                      ) : (
                        formatValue(value)
                      )}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

/** Focus the editor with the caret after what is already typed. Stable, so it runs once per edit. */
function focusEnd(node: HTMLInputElement | null) {
  if (!node) return
  node.focus()
  node.setSelectionRange(node.value.length, node.value.length)
}

export { Spreadsheet }
