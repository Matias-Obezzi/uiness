'use client'

import {
  ArrowDownIcon,
  ArrowUpIcon,
  CheckIcon,
  DownloadIcon,
  PencilIcon,
  PlusIcon,
  Trash2Icon,
} from 'lucide-react'
import * as React from 'react'
import { flushSync } from 'react-dom'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { MoneyInput } from '@/components/ui/money-input'
import { NativeSelect } from '@/components/ui/native-select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'

export type InvoiceStatus = 'draft' | 'sent' | 'paid' | 'overdue'

export interface InvoiceParty {
  name: string
  /** Address, email, tax number: one per line. */
  details: string
}

export interface InvoiceLine {
  id: string
  description: string
  /** May have decimals, like 42.5 hours. */
  quantity: number
  /** Unit price in minor units, so 9500 is $95.00. */
  price: number
}

export interface InvoiceValue {
  number: string
  status: InvoiceStatus
  /** `YYYY-MM-DD`. */
  issued: string
  /** `YYYY-MM-DD`. */
  due: string
  from: InvoiceParty
  to: InvoiceParty
  lines: InvoiceLine[]
  /** Percent off the subtotal. */
  discountRate: number
  /** Percent charged on the subtotal after the discount. */
  taxRate: number
  notes: string
}

export interface InvoiceTotals {
  subtotal: number
  discount: number
  tax: number
  total: number
}

export interface Invoice01Labels {
  invoice: string
  number: string
  status: string
  statuses: Record<InvoiceStatus, string>
  issued: string
  due: string
  from: string
  billTo: string
  name: string
  details: string
  description: string
  quantity: string
  price: string
  amount: string
  actions: string
  newLine: string
  addLine: string
  /** `{item}` is replaced. */
  moveUp: string
  /** `{item}` is replaced. */
  moveDown: string
  /** `{item}` is replaced. */
  remove: string
  subtotal: string
  discount: string
  tax: string
  /** Shown next to a rate field. */
  percent: string
  total: string
  notes: string
  edit: string
  done: string
  download: string
}

export interface Invoice01Props
  extends Omit<React.ComponentProps<'section'>, 'defaultValue' | 'onChange'> {
  defaultValue?: Partial<InvoiceValue>
  /** Every edit, with the whole invoice. */
  onChange?: (value: InvoiceValue) => void
  /** ISO 4217 code. Default USD. */
  currency?: string
  /** For the money and the dates. Default en-US. */
  locale?: string
  /** Open in the editor rather than the view. */
  defaultEditing?: boolean
  labels?: Partial<Invoice01Labels>
}

const defaultLabels: Invoice01Labels = {
  invoice: 'Invoice',
  number: 'Number',
  status: 'Status',
  statuses: { draft: 'Draft', sent: 'Sent', paid: 'Paid', overdue: 'Overdue' },
  issued: 'Issued',
  due: 'Due',
  from: 'From',
  billTo: 'Bill to',
  name: 'Name',
  details: 'Address and details',
  description: 'Description',
  quantity: 'Qty',
  price: 'Price',
  amount: 'Amount',
  actions: 'Actions',
  newLine: 'New item',
  addLine: 'Add line',
  moveUp: 'Move {item} up',
  moveDown: 'Move {item} down',
  remove: 'Remove {item}',
  subtotal: 'Subtotal',
  discount: 'Discount',
  tax: 'Tax',
  percent: '%',
  total: 'Total due',
  notes: 'Notes',
  edit: 'Edit',
  done: 'Done',
  download: 'Download PDF',
}

const defaultInvoice: InvoiceValue = {
  number: 'INV-2041',
  status: 'sent',
  issued: '2026-12-01',
  due: '2026-12-31',
  from: {
    name: 'Northwind Studio',
    details: '18 Harbour Road\nLisbon 1200-195, Portugal\nhello@northwind.studio',
  },
  to: {
    name: 'Acme Corporation',
    details: 'Attn. Dana Ruiz\n75 Spring Street\nNew York, NY 10012',
  },
  lines: [
    { id: 'workshop', description: 'Brand workshop, two days', quantity: 1, price: 180000 },
    { id: 'system', description: 'Design system, hours', quantity: 42.5, price: 9500 },
    { id: 'icons', description: 'Illustration set', quantity: 6, price: 24000 },
  ],
  discountRate: 5,
  taxRate: 8.875,
  notes: 'Payment within 30 days by bank transfer. Thank you for your business.',
}

/** Minor units for `quantity × price`, rounded half up. The quantity is scaled to an integer so 0.29 × 50 is 14.5, then 15, and never 14.4999…, then 14. */
export function lineAmount({ quantity, price }: Pick<InvoiceLine, 'quantity' | 'price'>) {
  return Math.round((Math.round(quantity * 1000) * price) / 1000)
}

/** `rate` percent of an integer amount, rounded half up, with the rate scaled the same way. */
export function percentOf(amount: number, rate: number) {
  return Math.round((amount * Math.round(rate * 1000)) / 100000)
}

/** Each line rounds to a whole minor unit first, so the amounts on the page add up to the subtotal. */
export function invoiceTotals(
  lines: InvoiceLine[],
  discountRate: number,
  taxRate: number,
): InvoiceTotals {
  const subtotal = lines.reduce((sum, line) => sum + lineAmount(line), 0)
  const discount = percentOf(subtotal, discountRate)
  const tax = percentOf(subtotal - discount, taxRate)
  return { subtotal, discount, tax, total: subtotal - discount + tax }
}

const statusClass: Record<InvoiceStatus, string> = {
  draft: 'border-border bg-muted text-muted-foreground',
  sent: 'border-chart-1/30 bg-chart-1/10 text-chart-1',
  paid: 'border-chart-2/30 bg-chart-2/10 text-chart-2',
  overdue: 'border-destructive/30 bg-destructive/10 text-destructive',
}

const fill = (template: string, values: Record<string, string>) =>
  template.replace(/\{(\w+)\}/g, (_, key: string) => values[key] ?? '')

/** A number from a field, never below zero. */
const amountOf = (text: string) => Math.max(0, Number(text) || 0)

/**
 * Printing shows the invoice alone on an A4 page: everything else on the page is hidden, and the
 * containers around the invoice let go of their width, padding and scrolling so it fills the sheet.
 */
const printCss = (root: string) => `@page { size: A4; margin: 14mm; }
@media print {
  body :not(:has(${root}), ${root}, ${root} *) { display: none !important; }
  :has(${root}) { display: block !important; overflow: visible !important; height: auto !important; max-height: none !important; width: auto !important; max-width: none !important; margin: 0 !important; padding: 0 !important; border: 0 !important; box-shadow: none !important; transform: none !important; }
}`

/**
 * An invoice you can read, edit and print. The view shows the two parties, the status, the lines
 * with their amounts and the totals; the editor turns every part into a field, with lines you can
 * add, remove and move. Money stays in integer minor units and each line rounds once, so the page
 * always adds up. Printing, or Download PDF, lays it out alone on a clean A4 page.
 */
function Invoice01({
  defaultValue,
  onChange,
  currency = 'USD',
  locale = 'en-US',
  defaultEditing = false,
  labels: labelsProp,
  className,
  ...props
}: Invoice01Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const id = React.useId()
  const root = `[data-invoice="${id}"]`
  const [value, setValue] = React.useState<InvoiceValue>(() => ({
    ...defaultInvoice,
    ...defaultValue,
  }))
  const [editing, setEditing] = React.useState(defaultEditing)
  const nextId = React.useRef(0)
  const focusAfterMove = React.useRef<string | null>(null)

  const money = React.useMemo(() => {
    const format = new Intl.NumberFormat(locale, { style: 'currency', currency })
    const scale = 10 ** (format.resolvedOptions().maximumFractionDigits ?? 2)
    return (minor: number) => format.format(minor / scale)
  }, [locale, currency])
  const date = React.useMemo(() => {
    // The dates are calendar days, so they are read and written in UTC to stay on the same day.
    const format = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'UTC' })
    return (iso: string) => {
      const d = new Date(iso)
      return Number.isNaN(d.getTime()) ? iso : format.format(d)
    }
  }, [locale])
  const number = React.useMemo(() => new Intl.NumberFormat(locale), [locale])

  const totals = invoiceTotals(value.lines, value.discountRate, value.taxRate)

  const update = (patch: Partial<InvoiceValue>) => {
    const next = { ...value, ...patch }
    setValue(next)
    onChange?.(next)
  }
  const updateLine = (lineId: string, patch: Partial<InvoiceLine>) =>
    update({ lines: value.lines.map((l) => (l.id === lineId ? { ...l, ...patch } : l)) })
  const addLine = () => {
    nextId.current += 1
    const lineId = `new-${nextId.current}`
    update({ lines: [...value.lines, { id: lineId, description: '', quantity: 1, price: 0 }] })
    focusAfterMove.current = `${id}-${lineId}-description`
  }
  const removeLine = (index: number) => {
    const lines = value.lines.filter((_, i) => i !== index)
    update({ lines })
    const neighbour = lines[Math.min(index, lines.length - 1)]
    focusAfterMove.current = neighbour ? `${id}-${neighbour.id}-remove` : `${id}-add`
  }
  const moveLine = (index: number, by: -1 | 1) => {
    const lines = [...value.lines]
    const [line] = lines.splice(index, 1)
    if (!line) return
    lines.splice(index + by, 0, line)
    update({ lines })
    // Keep focus on the arrow that was pressed, or the other one once the row reaches an end.
    const to = index + by
    const end = by === -1 ? to === 0 : to === lines.length - 1
    focusAfterMove.current = `${id}-${line.id}-${(by === -1) !== end ? 'up' : 'down'}`
  }

  React.useEffect(() => {
    if (!focusAfterMove.current) return
    document.getElementById(focusAfterMove.current)?.focus()
    focusAfterMove.current = null
  })

  // Ctrl+P while editing would print the fields; switch to the view before the page is laid out.
  React.useEffect(() => {
    const toView = () => flushSync(() => setEditing(false))
    window.addEventListener('beforeprint', toView)
    return () => window.removeEventListener('beforeprint', toView)
  }, [])

  const party = (key: 'from' | 'to', heading: string) => (
    <div className="min-w-0">
      <h3 className="mb-2 text-muted-foreground text-xs uppercase tracking-wider print:text-black">
        {heading}
      </h3>
      {editing ? (
        <div className="grid gap-2">
          <Label htmlFor={`${id}-${key}-name`} className="sr-only">
            {`${heading}: ${labels.name}`}
          </Label>
          <Input
            id={`${id}-${key}-name`}
            value={value[key].name}
            onChange={(e) => update({ [key]: { ...value[key], name: e.currentTarget.value } })}
            className="font-medium"
          />
          <Label htmlFor={`${id}-${key}-details`} className="sr-only">
            {`${heading}: ${labels.details}`}
          </Label>
          <Textarea
            id={`${id}-${key}-details`}
            rows={3}
            value={value[key].details}
            onChange={(e) => update({ [key]: { ...value[key], details: e.currentTarget.value } })}
          />
        </div>
      ) : (
        <>
          <p className="font-medium">{value[key].name}</p>
          <p className="whitespace-pre-line text-muted-foreground text-sm print:text-black">
            {value[key].details}
          </p>
        </>
      )}
    </div>
  )

  const rate = (key: 'discountRate' | 'taxRate', label: string) =>
    editing ? (
      <span className="inline-flex items-center gap-1.5">
        {label}
        <Input
          type="number"
          inputMode="decimal"
          min={0}
          step="any"
          aria-label={`${label} ${labels.percent}`}
          value={value[key]}
          onChange={(e) => update({ [key]: amountOf(e.currentTarget.value) })}
          className="h-8 w-20 text-right text-foreground tabular-nums"
        />
        <span aria-hidden="true">{labels.percent}</span>
      </span>
    ) : (
      `${label} (${number.format(value[key])}${labels.percent})`
    )

  const row = 'flex items-center justify-between gap-6 py-1.5'

  return (
    <section
      data-slot="block-invoice-01"
      data-invoice={id}
      aria-labelledby={`${id}-title`}
      className={cn('@container w-full print:text-black', className)}
      {...props}
    >
      <style>{printCss(root)}</style>
      <div className="mx-auto max-w-4xl px-6 py-10 print:max-w-none print:p-0">
        <div className="mb-4 flex flex-wrap items-center justify-end gap-2 print:hidden">
          <Button variant="outline" onClick={() => setEditing((e) => !e)}>
            {editing ? <CheckIcon /> : <PencilIcon />}
            {editing ? labels.done : labels.edit}
          </Button>
          <Button onClick={() => window.print()}>
            <DownloadIcon />
            {labels.download}
          </Button>
        </div>

        <article className="rounded-2xl border bg-card p-6 text-card-foreground shadow-sm @2xl:p-10 print:rounded-none print:border-0 print:bg-transparent print:p-0 print:text-black print:shadow-none">
          <header className="flex flex-wrap items-start justify-between gap-6">
            <div>
              <h2 id={`${id}-title`} className="font-semibold text-3xl tracking-tight">
                {labels.invoice}
              </h2>
              {editing ? (
                <div className="mt-3 grid grid-cols-[auto_minmax(0,12rem)] items-center gap-x-3 gap-y-2 text-sm">
                  <Label htmlFor={`${id}-number`}>{labels.number}</Label>
                  <Input
                    id={`${id}-number`}
                    value={value.number}
                    onChange={(e) => update({ number: e.currentTarget.value })}
                    className="h-8 font-mono"
                  />
                  <Label htmlFor={`${id}-status`}>{labels.status}</Label>
                  <NativeSelect
                    id={`${id}-status`}
                    size="sm"
                    value={value.status}
                    onChange={(e) => update({ status: e.currentTarget.value as InvoiceStatus })}
                  >
                    {(Object.keys(labels.statuses) as InvoiceStatus[]).map((s) => (
                      <option key={s} value={s}>
                        {labels.statuses[s]}
                      </option>
                    ))}
                  </NativeSelect>
                </div>
              ) : (
                <div className="mt-2 flex items-center gap-3">
                  <span className="font-mono text-muted-foreground text-sm print:text-black">
                    {value.number}
                  </span>
                  <Badge
                    variant="outline"
                    className={cn(statusClass[value.status], 'print:border-black print:text-black')}
                  >
                    <span className="sr-only">{labels.status}: </span>
                    {labels.statuses[value.status]}
                  </Badge>
                </div>
              )}
            </div>
            <dl className="grid grid-cols-[auto_auto] items-center gap-x-4 gap-y-1 text-sm">
              <dt className="text-muted-foreground print:text-black">
                {editing ? <Label htmlFor={`${id}-issued`}>{labels.issued}</Label> : labels.issued}
              </dt>
              <dd className="text-right tabular-nums">
                {editing ? (
                  <Input
                    id={`${id}-issued`}
                    type="date"
                    value={value.issued}
                    onChange={(e) => update({ issued: e.currentTarget.value })}
                    className="h-8"
                  />
                ) : (
                  date(value.issued)
                )}
              </dd>
              <dt className="text-muted-foreground print:text-black">
                {editing ? <Label htmlFor={`${id}-due`}>{labels.due}</Label> : labels.due}
              </dt>
              <dd className="text-right tabular-nums">
                {editing ? (
                  <Input
                    id={`${id}-due`}
                    type="date"
                    value={value.due}
                    onChange={(e) => update({ due: e.currentTarget.value })}
                    className="h-8"
                  />
                ) : (
                  date(value.due)
                )}
              </dd>
            </dl>
          </header>

          <div className="mt-10 grid gap-8 @xl:grid-cols-2">
            {party('from', labels.from)}
            {party('to', labels.billTo)}
          </div>

          <Table
            containerClassName="mt-10 print:overflow-visible print:rounded-none print:border-x-0"
            className="text-sm"
          >
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="w-full">{labels.description}</TableHead>
                <TableHead className="text-right">{labels.quantity}</TableHead>
                <TableHead className="text-right">{labels.price}</TableHead>
                <TableHead className="text-right">{labels.amount}</TableHead>
                {editing && (
                  <TableHead>
                    <span className="sr-only">{labels.actions}</span>
                  </TableHead>
                )}
              </TableRow>
            </TableHeader>
            <TableBody>
              {value.lines.map((line, index) => {
                const item = line.description || labels.newLine
                return (
                  <TableRow key={line.id} className="break-inside-avoid hover:bg-transparent">
                    <TableCell className="whitespace-normal">
                      {editing ? (
                        <Input
                          id={`${id}-${line.id}-description`}
                          aria-label={labels.description}
                          placeholder={labels.newLine}
                          value={line.description}
                          onChange={(e) =>
                            updateLine(line.id, { description: e.currentTarget.value })
                          }
                          className="min-w-40"
                        />
                      ) : (
                        line.description
                      )}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {editing ? (
                        <Input
                          type="number"
                          inputMode="decimal"
                          min={0}
                          step="any"
                          aria-label={`${labels.quantity}, ${item}`}
                          value={line.quantity}
                          onChange={(e) =>
                            updateLine(line.id, { quantity: amountOf(e.currentTarget.value) })
                          }
                          className="w-20 text-right tabular-nums"
                        />
                      ) : (
                        number.format(line.quantity)
                      )}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {editing ? (
                        <MoneyInput
                          aria-label={`${labels.price}, ${item}`}
                          currency={currency}
                          locale={locale}
                          value={line.price}
                          onValueChange={(price) => updateLine(line.id, { price: price ?? 0 })}
                          className="w-32"
                          inputClassName="text-right"
                        />
                      ) : (
                        money(line.price)
                      )}
                    </TableCell>
                    <TableCell className="text-right font-medium tabular-nums">
                      {money(lineAmount(line))}
                    </TableCell>
                    {editing && (
                      <TableCell>
                        <div className="flex gap-1">
                          <Button
                            id={`${id}-${line.id}-up`}
                            variant="ghost"
                            size="icon"
                            aria-label={fill(labels.moveUp, { item })}
                            disabled={index === 0}
                            onClick={() => moveLine(index, -1)}
                          >
                            <ArrowUpIcon />
                          </Button>
                          <Button
                            id={`${id}-${line.id}-down`}
                            variant="ghost"
                            size="icon"
                            aria-label={fill(labels.moveDown, { item })}
                            disabled={index === value.lines.length - 1}
                            onClick={() => moveLine(index, 1)}
                          >
                            <ArrowDownIcon />
                          </Button>
                          <Button
                            id={`${id}-${line.id}-remove`}
                            variant="ghost"
                            size="icon"
                            aria-label={fill(labels.remove, { item })}
                            onClick={() => removeLine(index)}
                            className="text-muted-foreground hover:text-destructive"
                          >
                            <Trash2Icon />
                          </Button>
                        </div>
                      </TableCell>
                    )}
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
          {editing && (
            <Button id={`${id}-add`} variant="outline" className="mt-3" onClick={addLine}>
              <PlusIcon />
              {labels.addLine}
            </Button>
          )}

          <div className="mt-8 flex flex-col gap-8 @2xl:flex-row @2xl:items-start @2xl:justify-between print:flex-row print:items-start print:justify-between">
            <div className="min-w-0 flex-1 @2xl:max-w-sm">
              {editing ? (
                <>
                  <Label htmlFor={`${id}-notes`} className="mb-2">
                    {labels.notes}
                  </Label>
                  <Textarea
                    id={`${id}-notes`}
                    rows={3}
                    value={value.notes}
                    onChange={(e) => update({ notes: e.currentTarget.value })}
                  />
                </>
              ) : (
                value.notes && (
                  <>
                    <h3 className="mb-2 text-muted-foreground text-xs uppercase tracking-wider print:text-black">
                      {labels.notes}
                    </h3>
                    <p className="whitespace-pre-line text-muted-foreground text-sm print:text-black">
                      {value.notes}
                    </p>
                  </>
                )
              )}
            </div>
            <dl className="w-full text-sm @2xl:w-80 print:w-80">
              <div className={row}>
                <dt className="text-muted-foreground print:text-black">{labels.subtotal}</dt>
                <dd className="tabular-nums">{money(totals.subtotal)}</dd>
              </div>
              {(editing || value.discountRate > 0) && (
                <div className={row}>
                  <dt className="text-muted-foreground print:text-black">
                    {rate('discountRate', labels.discount)}
                  </dt>
                  <dd className="tabular-nums">−{money(totals.discount)}</dd>
                </div>
              )}
              {(editing || value.taxRate > 0) && (
                <div className={row}>
                  <dt className="text-muted-foreground print:text-black">
                    {rate('taxRate', labels.tax)}
                  </dt>
                  <dd className="tabular-nums">{money(totals.tax)}</dd>
                </div>
              )}
              <div
                className={cn(row, 'mt-2 border-t pt-3 font-semibold text-base print:border-black')}
              >
                <dt>{labels.total}</dt>
                <dd className="tabular-nums">{money(totals.total)}</dd>
              </div>
            </dl>
          </div>
        </article>
      </div>
    </section>
  )
}

export { Invoice01 }
