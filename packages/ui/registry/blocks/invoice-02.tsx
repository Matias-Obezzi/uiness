'use client'

import { BellRingIcon, XIcon } from 'lucide-react'
import * as React from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { cn } from '@/lib/utils'

export type InvoiceListStatus = 'draft' | 'sent' | 'overdue' | 'paid'

export interface InvoiceListItem {
  id: string
  number: string
  client: string
  /** `YYYY-MM-DD`. */
  due: string
  /** Minor units, so 120000 is $1,200.00. */
  amount: number
  /** Overdue is worked out from `due`, so a sent invoice past its date shows as overdue. */
  status: 'draft' | 'sent' | 'paid'
}

export type AgingBucket = 'current' | 'days30' | 'days60' | 'days90' | 'older'

export interface Invoice02Labels {
  title: string
  /** `{amount}` and `{count}` are replaced. */
  summary: string
  outstanding: string
  overdue: string
  paid: string
  aging: string
  buckets: Record<AgingBucket, string>
  tabs: string
  all: string
  statuses: Record<InvoiceListStatus, string>
  selectAll: string
  /** `{number}` is replaced. */
  select: string
  number: string
  client: string
  due: string
  amount: string
  status: string
  empty: string
  /** `{count}` is replaced. */
  selected: string
  clear: string
  remind: string
  /** `{count}` is replaced. */
  reminded: string
  remindedBadge: string
  remindError: string
}

export interface Invoice02Props extends React.ComponentProps<'section'> {
  /** Defaults to a few invoices around today. */
  invoices?: InvoiceListItem[]
  /** `YYYY-MM-DD` that decides what is overdue. Default today. */
  today?: string
  /** ISO 4217 code. Default USD. */
  currency?: string
  /** For the money and the dates. Default en-US. */
  locale?: string
  /** Sends the reminders. A rejected promise shows an error and keeps the selection. */
  onRemind?: (invoices: InvoiceListItem[]) => unknown
  labels?: Partial<Invoice02Labels>
}

const defaultLabels: Invoice02Labels = {
  title: 'Invoices',
  summary: '{amount} outstanding across {count} invoices',
  outstanding: 'Outstanding',
  overdue: 'Overdue',
  paid: 'Paid',
  aging: 'Receivables aging',
  buckets: {
    current: 'Not yet due',
    days30: '1–30 days',
    days60: '31–60 days',
    days90: '61–90 days',
    older: 'Over 90 days',
  },
  tabs: 'Filter by status',
  all: 'All',
  statuses: { draft: 'Draft', sent: 'Sent', overdue: 'Overdue', paid: 'Paid' },
  selectAll: 'Select all that can be reminded',
  select: 'Select {number}',
  number: 'Number',
  client: 'Client',
  due: 'Due',
  amount: 'Amount',
  status: 'Status',
  empty: 'No invoices here.',
  selected: '{count} selected',
  clear: 'Clear selection',
  remind: 'Send reminders',
  reminded: 'Reminders sent: {count}.',
  remindedBadge: 'Reminded',
  remindError: 'The reminders did not go out. Try again in a moment.',
}

const DAY = 86_400_000

/** Whole days from `from` to `to`, both `YYYY-MM-DD`, read in UTC so a calendar day stays a day. */
export function daysBetween(from: string, to: string) {
  return Math.round((Date.parse(to) - Date.parse(from)) / DAY)
}

const isoDay = (date: Date) => date.toISOString().slice(0, 10)

export function invoiceListStatus(invoice: InvoiceListItem, today: string): InvoiceListStatus {
  if (invoice.status !== 'sent') return invoice.status
  return daysBetween(invoice.due, today) > 0 ? 'overdue' : 'sent'
}

const bucketOrder: AgingBucket[] = ['current', 'days30', 'days60', 'days90', 'older']

/** What is owed on sent invoices, by how late it is. Drafts and paid invoices owe nothing yet. */
export function agingBuckets(invoices: InvoiceListItem[], today: string) {
  const totals: Record<AgingBucket, number> = {
    current: 0,
    days30: 0,
    days60: 0,
    days90: 0,
    older: 0,
  }
  for (const invoice of invoices) {
    if (invoice.status !== 'sent') continue
    const late = daysBetween(invoice.due, today)
    const bucket: AgingBucket =
      late <= 0
        ? 'current'
        : late <= 30
          ? 'days30'
          : late <= 60
            ? 'days60'
            : late <= 90
              ? 'days90'
              : 'older'
    totals[bucket] += invoice.amount
  }
  return totals
}

function demoInvoices(today: string): InvoiceListItem[] {
  const day = (offset: number) => isoDay(new Date(Date.parse(today) + offset * DAY))
  return [
    {
      id: '2046',
      number: 'INV-2046',
      client: 'Lumen Health',
      due: day(30),
      amount: 64000,
      status: 'draft',
    },
    {
      id: '2045',
      number: 'INV-2045',
      client: 'Acme Corporation',
      due: day(12),
      amount: 752720,
      status: 'sent',
    },
    {
      id: '2044',
      number: 'INV-2044',
      client: 'Globex',
      due: day(-9),
      amount: 218000,
      status: 'sent',
    },
    {
      id: '2043',
      number: 'INV-2043',
      client: 'Initech',
      due: day(-41),
      amount: 96550,
      status: 'sent',
    },
    {
      id: '2042',
      number: 'INV-2042',
      client: 'Umbrella Labs',
      due: day(-3),
      amount: 410000,
      status: 'paid',
    },
    {
      id: '2041',
      number: 'INV-2041',
      client: 'Hooli',
      due: day(-74),
      amount: 128000,
      status: 'sent',
    },
    {
      id: '2040',
      number: 'INV-2040',
      client: 'Stark Industries',
      due: day(-120),
      amount: 45000,
      status: 'sent',
    },
    {
      id: '2039',
      number: 'INV-2039',
      client: 'Wayne Enterprises',
      due: day(-30),
      amount: 312500,
      status: 'paid',
    },
  ]
}

const statusClass: Record<InvoiceListStatus, string> = {
  draft: 'border-border bg-muted text-muted-foreground',
  sent: 'border-chart-1/30 bg-chart-1/10 text-chart-1',
  paid: 'border-chart-2/30 bg-chart-2/10 text-chart-2',
  overdue: 'border-destructive/30 bg-destructive/10 text-destructive',
}

/** From calm to alarming as the money gets older. */
const bucketClass: Record<AgingBucket, string> = {
  current: 'bg-chart-2',
  days30: 'bg-destructive/35',
  days60: 'bg-destructive/55',
  days90: 'bg-destructive/75',
  older: 'bg-destructive',
}

const fill = (template: string, values: Record<string, string | number>) =>
  template.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ''))

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/**
 * Every invoice at a glance: what is outstanding, overdue and paid, an aging bar that shows how
 * late the money is, and a table filtered by status tabs. Overdue is worked out from the due
 * date, so it is never stale. Tick the sent and overdue ones and send them all a reminder at once.
 */
function Invoice02({
  invoices: invoicesProp,
  today: todayProp,
  currency = 'USD',
  locale = 'en-US',
  onRemind = () => wait(900),
  labels: labelsProp,
  className,
  ...props
}: Invoice02Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const id = React.useId()
  const [today] = React.useState(() => todayProp ?? isoDay(new Date()))
  const invoices = React.useMemo(() => invoicesProp ?? demoInvoices(today), [invoicesProp, today])
  const [tab, setTab] = React.useState<'all' | InvoiceListStatus>('all')
  const [selected, setSelected] = React.useState<ReadonlySet<string>>(() => new Set())
  const [reminded, setReminded] = React.useState<ReadonlySet<string>>(() => new Set())
  const [sending, setSending] = React.useState(false)
  const [result, setResult] = React.useState<'idle' | 'sent' | 'error'>('idle')
  const [sentCount, setSentCount] = React.useState(0)

  const money = React.useMemo(() => {
    const format = new Intl.NumberFormat(locale, { style: 'currency', currency })
    const scale = 10 ** (format.resolvedOptions().maximumFractionDigits ?? 2)
    return (minor: number) => format.format(minor / scale)
  }, [locale, currency])
  const date = React.useMemo(
    () => new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'UTC' }),
    [locale],
  )
  const relative = React.useMemo(
    () => new Intl.RelativeTimeFormat(locale, { numeric: 'auto' }),
    [locale],
  )

  const rows = invoices.map((invoice) => ({ invoice, status: invoiceListStatus(invoice, today) }))
  const sum = (status: InvoiceListStatus[]) =>
    rows.filter((r) => status.includes(r.status)).reduce((s, r) => s + r.invoice.amount, 0)
  const outstanding = sum(['sent', 'overdue'])
  const owing = rows.filter((r) => r.status === 'sent' || r.status === 'overdue')
  const aging = agingBuckets(invoices, today)

  const visible = tab === 'all' ? rows : rows.filter((r) => r.status === tab)
  const remindable = visible.filter((r) => r.status === 'sent' || r.status === 'overdue')
  const allChecked = remindable.length > 0 && remindable.every((r) => selected.has(r.invoice.id))
  const someChecked = remindable.some((r) => selected.has(r.invoice.id))

  const toggle = (invoiceId: string, on: boolean) =>
    setSelected((prev) => {
      const next = new Set(prev)
      if (on) next.add(invoiceId)
      else next.delete(invoiceId)
      return next
    })

  const remind = async () => {
    const chosen = invoices.filter((i) => selected.has(i.id))
    if (!chosen.length || sending) return
    setSending(true)
    setResult('idle')
    try {
      await onRemind(chosen)
      setReminded((prev) => new Set([...prev, ...chosen.map((i) => i.id)]))
      setSentCount(chosen.length)
      setSelected(new Set())
      setResult('sent')
    } catch {
      setResult('error')
    } finally {
      setSending(false)
    }
  }

  const tabs: ('all' | InvoiceListStatus)[] = ['all', 'draft', 'sent', 'overdue', 'paid']
  const count = (t: 'all' | InvoiceListStatus) =>
    t === 'all' ? rows.length : rows.filter((r) => r.status === t).length

  const stat = (label: string, value: number, tone?: string) => (
    <div className="min-w-0 rounded-xl border bg-card p-4">
      <dt className="text-muted-foreground text-sm">{label}</dt>
      <dd className={cn('mt-1 truncate font-semibold text-2xl tabular-nums tracking-tight', tone)}>
        {money(value)}
      </dd>
    </div>
  )

  return (
    <section
      data-slot="block-invoice-02"
      aria-labelledby={`${id}-title`}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto max-w-6xl px-4 py-10 @xl:px-6">
        <header className="mb-6">
          <h2 id={`${id}-title`} className="font-semibold text-2xl tracking-tight">
            {labels.title}
          </h2>
          <p className="mt-1 text-muted-foreground text-sm">
            {fill(labels.summary, { amount: money(outstanding), count: owing.length })}
          </p>
        </header>

        <div className="grid gap-4 @4xl:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
          <dl className="grid grid-cols-1 gap-3 @md:grid-cols-3 @4xl:grid-cols-1">
            {stat(labels.outstanding, outstanding)}
            {stat(labels.overdue, sum(['overdue']), 'text-destructive')}
            {stat(labels.paid, sum(['paid']), 'text-chart-2')}
          </dl>

          <div className="rounded-xl border bg-card p-4 @xl:p-5">
            <h3 id={`${id}-aging`} className="font-medium text-sm">
              {labels.aging}
            </h3>
            {/* The bar is a picture of the list under it, which carries the figures. */}
            <div
              aria-hidden="true"
              className="mt-4 flex h-3 gap-0.5 overflow-hidden rounded-full bg-muted"
            >
              {outstanding > 0 &&
                bucketOrder.map((bucket) =>
                  aging[bucket] > 0 ? (
                    <span
                      key={bucket}
                      className={cn(
                        'h-full transition-[flex-grow] duration-(--duration-slow,300ms) motion-reduce:transition-none',
                        bucketClass[bucket],
                      )}
                      style={{ flexGrow: aging[bucket] }}
                    />
                  ) : null,
                )}
            </div>
            <ul
              aria-labelledby={`${id}-aging`}
              className="mt-4 grid gap-x-6 gap-y-2 @md:grid-cols-2"
            >
              {bucketOrder.map((bucket) => (
                <li key={bucket} className="flex items-center gap-2 text-sm">
                  <span
                    aria-hidden="true"
                    className={cn('size-2.5 shrink-0 rounded-full', bucketClass[bucket])}
                  />
                  <span className="text-muted-foreground">{labels.buckets[bucket]}</span>
                  <span className="ms-auto font-medium tabular-nums">{money(aging[bucket])}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <Tabs value={tab} onValueChange={(value) => setTab(value as typeof tab)} className="mt-8">
          <div className="overflow-x-auto pb-1">
            <TabsList aria-label={labels.tabs}>
              {tabs.map((t) => (
                <TabsTrigger key={t} value={t} className="px-3">
                  {t === 'all' ? labels.all : labels.statuses[t]}
                  <span className="text-muted-foreground text-xs tabular-nums">{count(t)}</span>
                </TabsTrigger>
              ))}
            </TabsList>
          </div>
          <TabsContent value={tab}>
            <Table className="text-sm">
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="w-10">
                    <Checkbox
                      aria-label={labels.selectAll}
                      disabled={remindable.length === 0}
                      checked={allChecked ? true : someChecked ? 'indeterminate' : false}
                      onCheckedChange={(on) => {
                        for (const r of remindable) toggle(r.invoice.id, on === true)
                      }}
                    />
                  </TableHead>
                  <TableHead>{labels.number}</TableHead>
                  <TableHead className="w-full">{labels.client}</TableHead>
                  <TableHead>{labels.due}</TableHead>
                  <TableHead className="text-right">{labels.amount}</TableHead>
                  <TableHead>{labels.status}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visible.length === 0 && (
                  <TableRow className="hover:bg-transparent">
                    <TableCell colSpan={6} className="py-10 text-center text-muted-foreground">
                      {labels.empty}
                    </TableCell>
                  </TableRow>
                )}
                {visible.map(({ invoice, status }) => {
                  const late = daysBetween(invoice.due, today)
                  const canRemind = status === 'sent' || status === 'overdue'
                  const checked = selected.has(invoice.id)
                  return (
                    <TableRow key={invoice.id} data-state={checked ? 'selected' : undefined}>
                      <TableCell>
                        <Checkbox
                          aria-label={fill(labels.select, { number: invoice.number })}
                          disabled={!canRemind}
                          checked={checked}
                          onCheckedChange={(on) => toggle(invoice.id, on === true)}
                        />
                      </TableCell>
                      <TableCell className="font-mono text-xs">{invoice.number}</TableCell>
                      <TableCell className="font-medium">{invoice.client}</TableCell>
                      <TableCell className="tabular-nums">
                        <div>{date.format(new Date(invoice.due))}</div>
                        {canRemind && (
                          <div
                            className={cn(
                              'text-xs',
                              late > 0 ? 'text-destructive' : 'text-muted-foreground',
                            )}
                          >
                            {relative.format(-late, 'day')}
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="text-right font-medium tabular-nums">
                        {money(invoice.amount)}
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge variant="outline" className={statusClass[status]}>
                            {labels.statuses[status]}
                          </Badge>
                          {reminded.has(invoice.id) && (
                            <Badge variant="outline" className="gap-1 text-muted-foreground">
                              <BellRingIcon aria-hidden="true" />
                              {labels.remindedBadge}
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </TabsContent>
        </Tabs>

        <div
          className={cn(
            'sticky bottom-4 mt-4 flex flex-wrap items-center gap-3 rounded-xl border bg-popover p-3 text-popover-foreground shadow-lg',
            selected.size === 0 && 'hidden',
          )}
        >
          <span className="ps-1 font-medium text-sm tabular-nums">
            {fill(labels.selected, { count: selected.size })}
          </span>
          <Button
            variant="ghost"
            size="icon"
            aria-label={labels.clear}
            onClick={() => setSelected(new Set())}
          >
            <XIcon />
          </Button>
          <Button className="ms-auto" loading={sending} onClick={remind}>
            <BellRingIcon />
            {labels.remind}
          </Button>
        </div>
        <p role="status" className="mt-3 text-sm">
          {result === 'sent' && fill(labels.reminded, { count: sentCount })}
        </p>
        {result === 'error' && (
          <p role="alert" className="text-destructive text-sm">
            {labels.remindError}
          </p>
        )}
      </div>
    </section>
  )
}

export { Invoice02 }
