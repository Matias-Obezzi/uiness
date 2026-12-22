'use client'

import { CalendarIcon, CheckIcon, DownloadIcon } from 'lucide-react'
import * as React from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { CreditCard } from '@/components/ui/credit-card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { UsageMeter, type UsageMeterSegment } from '@/components/ui/usage-meter'
import { cn } from '@/lib/utils'

export interface BillingPlan {
  name: string
  /** Already formatted, such as "$24". */
  price: string
  /** What the price is per, such as "per seat / month". */
  interval: string
  /** Already formatted, such as "January 14, 2027". */
  renewsOn: string
  /** Days in the billing period, and how many of them have gone by. */
  periodDays: number
  daysUsed: number
  features?: string[]
}

export interface BillingUsage {
  id: string
  label: string
  segments: UsageMeterSegment[]
  limit: number
  /** Appended to every amount, such as " GB". */
  unit?: string
}

export interface BillingCard {
  /** The full number or only its last digits: only the last four are shown. */
  number: string
  name: string
  /** `MM/YY`. */
  expiry: string
}

export interface BillingInvoice {
  id: string
  /** Already formatted. */
  date: string
  amount: string
  status: 'paid' | 'due' | 'failed'
}

export interface Settings04Labels {
  description: string
  currentPlan: string
  renews: (date: string) => string
  period: (used: number, total: number) => string
  changePlan: string
  usage: string
  usageDescription: string
  payment: string
  updatePayment: string
  invoices: string
  date: string
  amount: string
  status: string
  paid: string
  due: string
  failed: string
  actions: string
  download: (date: string) => string
}

export interface Settings04Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  title?: React.ReactNode
  plan?: BillingPlan
  usage?: BillingUsage[]
  /** The card on file. `null` hides the payment method. */
  card?: BillingCard | null
  invoices?: BillingInvoice[]
  onChangePlan?: () => void
  onUpdatePayment?: () => void
  /** Called with the invoice id. Return a promise to keep its button busy until it settles. */
  onDownloadInvoice?: (id: string) => unknown
  labels?: Partial<Settings04Labels>
}

const defaultLabels: Settings04Labels = {
  description: 'Your plan, what you have used this period, and every invoice.',
  currentPlan: 'Current plan',
  renews: (date) => `Renews on ${date}`,
  period: (used, total) => `Day ${used} of ${total}`,
  changePlan: 'Change plan',
  usage: 'Usage',
  usageDescription: 'Resets when the plan renews.',
  payment: 'Payment method',
  updatePayment: 'Update card',
  invoices: 'Invoices',
  date: 'Date',
  amount: 'Amount',
  status: 'Status',
  paid: 'Paid',
  due: 'Due',
  failed: 'Failed',
  actions: 'Actions',
  download: (date) => `Download the invoice of ${date}`,
}

const defaultPlan: BillingPlan = {
  name: 'Pro',
  price: '$24',
  interval: 'per seat / month',
  renewsOn: 'January 14, 2027',
  periodDays: 31,
  daysUsed: 22,
  features: ['Unlimited projects', 'Priority support', 'SSO and audit log'],
}

const defaultUsage: BillingUsage[] = [
  {
    id: 'seats',
    label: 'Seats',
    segments: [
      { key: 'admins', label: 'Admins', value: 2 },
      { key: 'members', label: 'Members', value: 9 },
    ],
    limit: 15,
  },
  {
    id: 'storage',
    label: 'Storage',
    segments: [
      { key: 'files', label: 'Files', value: 61 },
      { key: 'media', label: 'Media', value: 23 },
    ],
    limit: 100,
    unit: ' GB',
  },
  {
    id: 'api',
    label: 'API requests',
    segments: [{ key: 'requests', label: 'Requests', value: 92_400 }],
    limit: 100_000,
  },
]

const defaultCard: BillingCard = { number: '4242424242424242', name: 'Ana Ruiz', expiry: '08/28' }

const defaultInvoices: BillingInvoice[] = [
  { id: 'inv-12', date: 'Dec 14, 2026', amount: '$264.00', status: 'due' },
  { id: 'inv-11', date: 'Nov 14, 2026', amount: '$264.00', status: 'paid' },
  { id: 'inv-10', date: 'Oct 14, 2026', amount: '$240.00', status: 'failed' },
  { id: 'inv-09', date: 'Sep 14, 2026', amount: '$240.00', status: 'paid' },
]

/**
 * A billing page laid out like a dashboard: the plan with how far into the period you are,
 * meters for what the plan limits, the card on file and a table of invoices you can download.
 * Two columns when there is room, one when not.
 */
function Settings04({
  title = 'Billing',
  plan = defaultPlan,
  usage = defaultUsage,
  card = defaultCard,
  invoices = defaultInvoices,
  onChangePlan,
  onUpdatePayment,
  onDownloadInvoice,
  labels: labelsProp,
  className,
  ...props
}: Settings04Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const id = React.useId()
  const [downloading, setDownloading] = React.useState<string | null>(null)
  const progress = plan.periodDays > 0 ? Math.min(1, plan.daysUsed / plan.periodDays) : 0

  const download = async (invoice: string) => {
    setDownloading(invoice)
    try {
      await onDownloadInvoice?.(invoice)
    } finally {
      setDownloading(null)
    }
  }

  const status = {
    paid: { label: labels.paid, variant: 'secondary' },
    due: { label: labels.due, variant: 'outline' },
    failed: { label: labels.failed, variant: 'destructive' },
  } as const

  return (
    <section
      data-slot="block-settings-04"
      aria-labelledby={`${id}-title`}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto max-w-5xl px-4 py-10 @xl:px-6">
        <h2 id={`${id}-title`} className="text-heading">
          {title}
        </h2>
        <p className="mt-1 text-muted-foreground text-sm">{labels.description}</p>

        <div className="mt-8 grid grid-cols-1 gap-6 @3xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          <section
            aria-labelledby={`${id}-plan`}
            className="relative overflow-hidden rounded-xl border bg-card p-6"
          >
            {/* A wash of the primary color, so the plan reads as the page's main card. */}
            <div
              aria-hidden
              className="-top-24 -right-24 pointer-events-none absolute size-64 rounded-full bg-primary/10 blur-3xl"
            />
            <p id={`${id}-plan`} className="text-muted-foreground text-sm">
              {labels.currentPlan}
            </p>
            <div className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h3 className="font-semibold text-2xl">{plan.name}</h3>
              <p className="text-sm">
                <span className="font-semibold text-xl tabular-nums">{plan.price}</span>{' '}
                <span className="text-muted-foreground">{plan.interval}</span>
              </p>
            </div>
            {plan.features && plan.features.length > 0 && (
              <ul className="mt-4 grid gap-1.5 text-sm @md:grid-cols-2">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-center gap-2">
                    <CheckIcon className="size-4 text-primary" aria-hidden />
                    {f}
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-6">
              <div className="flex items-center justify-between gap-3 text-sm">
                <span className="flex items-center gap-1.5 text-muted-foreground">
                  <CalendarIcon className="size-4" aria-hidden />
                  {labels.renews(plan.renewsOn)}
                </span>
                <span className="text-muted-foreground tabular-nums">
                  {labels.period(plan.daysUsed, plan.periodDays)}
                </span>
              </div>
              <div
                role="progressbar"
                aria-label={labels.renews(plan.renewsOn)}
                aria-valuemin={0}
                aria-valuemax={plan.periodDays}
                aria-valuenow={plan.daysUsed}
                aria-valuetext={labels.period(plan.daysUsed, plan.periodDays)}
                className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted"
              >
                <div
                  className="h-full rounded-full bg-primary"
                  style={{ width: `${progress * 100}%` }}
                />
              </div>
            </div>
            <Button className="mt-6" variant="outline" onClick={onChangePlan}>
              {labels.changePlan}
            </Button>
          </section>

          {card && (
            <section aria-labelledby={`${id}-payment`} className="rounded-xl border bg-card p-6">
              <h3 id={`${id}-payment`} className="text-subheading">
                {labels.payment}
              </h3>
              <CreditCard
                className="mt-4 max-w-72"
                number={card.number}
                name={card.name}
                expiry={card.expiry}
                masked
              />
              <Button className="mt-4" variant="outline" onClick={onUpdatePayment}>
                {labels.updatePayment}
              </Button>
            </section>
          )}

          <section
            aria-labelledby={`${id}-usage`}
            className="rounded-xl border bg-card p-6 @3xl:col-span-2"
          >
            <h3 id={`${id}-usage`} className="text-subheading">
              {labels.usage}
            </h3>
            <p className="mt-1 text-muted-foreground text-sm">{labels.usageDescription}</p>
            <div className="mt-6 grid gap-8 @3xl:grid-cols-3">
              {usage.map((u) => (
                <UsageMeter
                  key={u.id}
                  label={u.label}
                  segments={u.segments}
                  limit={u.limit}
                  format={(n) => `${n.toLocaleString()}${u.unit ?? ''}`}
                />
              ))}
            </div>
          </section>

          <section
            aria-labelledby={`${id}-invoices`}
            className="rounded-xl border bg-card p-6 @3xl:col-span-2"
          >
            <h3 id={`${id}-invoices`} className="text-subheading">
              {labels.invoices}
            </h3>
            <Table containerClassName="mt-4">
              <TableHeader>
                <TableRow>
                  <TableHead>{labels.date}</TableHead>
                  <TableHead>{labels.amount}</TableHead>
                  <TableHead>{labels.status}</TableHead>
                  <TableHead>
                    <span className="sr-only">{labels.actions}</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {invoices.map((invoice) => (
                  <TableRow key={invoice.id}>
                    <TableCell>{invoice.date}</TableCell>
                    <TableCell className="tabular-nums">{invoice.amount}</TableCell>
                    <TableCell>
                      <Badge variant={status[invoice.status].variant}>
                        {status[invoice.status].label}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={labels.download(invoice.date)}
                        loading={downloading === invoice.id}
                        onClick={() => download(invoice.id)}
                      >
                        <DownloadIcon />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </section>
        </div>
      </div>
    </section>
  )
}

export { Settings04 }
