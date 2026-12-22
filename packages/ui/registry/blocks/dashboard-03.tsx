'use client'

import {
  ArrowDownLeftIcon,
  ArrowUpRightIcon,
  BriefcaseIcon,
  CarIcon,
  HomeIcon,
  ShoppingBagIcon,
  UtensilsIcon,
  ZapIcon,
} from 'lucide-react'
import * as React from 'react'
import { BarChart } from '@/components/ui/bar-chart'
import { ChipGroup, ChipGroupItem } from '@/components/ui/chip-group'
import { DonutChart } from '@/components/ui/donut-chart'
import { Gauge } from '@/components/ui/gauge'
import { Odometer } from '@/components/ui/odometer'
import { Sparkline } from '@/components/ui/sparkline'
import { cn } from '@/lib/utils'

export interface FinanceCategory {
  id: string
  label: string
  icon?: React.ReactNode
}

export interface FinanceTransaction {
  id: string
  merchant: string
  /** ISO date. */
  date: string
  /** Negative for money out, positive for money in. */
  amount: number
  /** Id of a category. */
  category: string
}

export interface FinanceMonth {
  /** Shown on the axis, like "Jul". */
  month: string
  income: number
  spending: number
}

export interface Dashboard03Labels {
  balance: string
  /** Under the balance: the card it belongs to. */
  account: string
  income: string
  spending: string
  budget: string
  /** `{amount}` is replaced. */
  budgetLeft: string
  /** `{amount}` is replaced. */
  overBudget: string
  byCategory: string
  cashFlow: string
  transactions: string
  filter: string
  /** Shown when the picked category has no transactions. */
  noTransactions: string
}

export interface Dashboard03Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  title?: React.ReactNode
  description?: React.ReactNode | null
  balance?: number
  /** The balance at the end of each recent day, oldest first, for the trend line. */
  history?: number[]
  categories?: FinanceCategory[]
  /** This month's transactions, newest first. The donut, budget and totals add them up. */
  transactions?: FinanceTransaction[]
  /** What this month may spend. */
  budget?: number
  /** Income and spending of the last months, oldest first. */
  months?: FinanceMonth[]
  currency?: string
  locale?: string
  labels?: Partial<Dashboard03Labels>
}

const defaultLabels: Dashboard03Labels = {
  balance: 'Total balance',
  account: 'Everyday account •••• 4821',
  income: 'Income',
  spending: 'Spending',
  budget: 'Monthly budget',
  budgetLeft: '{amount} left to spend',
  overBudget: '{amount} over budget',
  byCategory: 'Spending by category',
  cashFlow: 'Cash flow',
  transactions: 'Transactions',
  filter: 'Filter by category',
  noTransactions: 'Nothing in this category this month.',
}

const defaultCategories: FinanceCategory[] = [
  { id: 'home', label: 'Home', icon: <HomeIcon /> },
  { id: 'food', label: 'Food', icon: <UtensilsIcon /> },
  { id: 'shopping', label: 'Shopping', icon: <ShoppingBagIcon /> },
  { id: 'transport', label: 'Transport', icon: <CarIcon /> },
  { id: 'bills', label: 'Bills', icon: <ZapIcon /> },
  { id: 'salary', label: 'Salary', icon: <BriefcaseIcon /> },
]

const defaultTransactions: FinanceTransaction[] = [
  { id: 't1', merchant: 'Green Grocer', date: '2026-12-21', amount: -64.2, category: 'food' },
  { id: 't2', merchant: 'Metro card', date: '2026-12-20', amount: -40, category: 'transport' },
  { id: 't3', merchant: 'Linea Store', date: '2026-12-19', amount: -189.9, category: 'shopping' },
  { id: 't4', merchant: 'Café Nube', date: '2026-12-18', amount: -12.5, category: 'food' },
  { id: 't5', merchant: 'City Power', date: '2026-12-15', amount: -96.4, category: 'bills' },
  { id: 't6', merchant: 'Acme Inc.', date: '2026-12-15', amount: 4200, category: 'salary' },
  { id: 't7', merchant: 'Rent', date: '2026-12-01', amount: -1350, category: 'home' },
  { id: 't8', merchant: 'Fiber Net', date: '2026-12-01', amount: -45, category: 'bills' },
  { id: 't9', merchant: 'Ride Share', date: '2026-11-30', amount: -23.8, category: 'transport' },
]

const defaultMonths: FinanceMonth[] = [
  { month: 'Jul', income: 4200, spending: 2950 },
  { month: 'Aug', income: 4200, spending: 3420 },
  { month: 'Sep', income: 4650, spending: 2780 },
  { month: 'Oct', income: 4200, spending: 3100 },
  { month: 'Nov', income: 4200, spending: 2640 },
  { month: 'Dec', income: 4200, spending: 1822 },
]

// A month of balances on a slow climb with a dip on rent day: no randomness, so the server
// and the browser draw the same line.
const defaultHistory = Array.from(
  { length: 30 },
  (_, i) => 10400 + i * 62 - (i >= 20 ? 1350 : 0) + Math.round(180 * Math.sin(i / 3)),
)

/**
 * Personal finances on one screen: the balance with its month-long trend, a budget gauge that
 * turns from calm to warning as the month is spent, spending by category, six months of cash
 * flow, and this month's transactions, which the category chips filter. Everything but the
 * balance is added up from the transactions and months passed in. The cards go from one column
 * to a three-column grid as the container widens.
 */
function Dashboard03({
  title = 'Money',
  description = 'December at a glance.',
  balance = 12482.36,
  history = defaultHistory,
  categories = defaultCategories,
  transactions = defaultTransactions,
  budget = 2600,
  months = defaultMonths,
  currency = 'USD',
  locale = 'en-US',
  labels: labelsProp,
  className,
  ...props
}: Dashboard03Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const headingId = React.useId()
  const [category, setCategory] = React.useState('')

  const money = { style: 'currency', currency } as const
  const formatMoney = new Intl.NumberFormat(locale, money)
  const formatWhole = new Intl.NumberFormat(locale, { ...money, maximumFractionDigits: 0 })
  const formatDate = new Intl.DateTimeFormat(locale, {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  })
  const categoryOf = new Map(categories.map((c) => [c.id, c]))

  const income = transactions.reduce((sum, t) => sum + Math.max(0, t.amount), 0)
  const spent = transactions.reduce((sum, t) => sum - Math.min(0, t.amount), 0)
  const slices = categories
    .map((c) => ({
      key: c.id,
      label: c.label,
      value: transactions
        .filter((t) => t.category === c.id && t.amount < 0)
        .reduce((sum, t) => sum - t.amount, 0),
    }))
    .filter((slice) => slice.value > 0)
  const shown = category ? transactions.filter((t) => t.category === category) : transactions
  const left = budget - spent

  return (
    <section
      data-slot="block-dashboard-03"
      aria-labelledby={headingId}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-10 @xl:px-6">
        <header className="mb-2">
          <h2 id={headingId} className="text-heading">
            {title}
          </h2>
          {description && <p className="mt-1 text-muted-foreground text-sm">{description}</p>}
        </header>

        <div className="grid gap-4 @3xl:grid-cols-3">
          <div className="relative isolate flex flex-col gap-4 overflow-hidden rounded-xl bg-primary p-5 text-primary-foreground @3xl:col-span-2 @3xl:p-6">
            {/* Decoration: two soft rings behind the figures. */}
            <div
              aria-hidden
              className="absolute -top-24 -right-16 -z-10 size-72 rounded-full border-[2.5rem] border-primary-foreground/10"
            />
            <div
              aria-hidden
              className="absolute -right-4 -bottom-28 -z-10 size-56 rounded-full bg-primary-foreground/10 blur-2xl"
            />
            <div>
              <p className="text-primary-foreground/80 text-sm">{labels.balance}</p>
              <Odometer
                value={balance}
                decimals={2}
                locale={locale}
                format={money}
                className="font-semibold text-4xl tracking-tight @xl:text-5xl"
              />
              <p className="mt-1 text-primary-foreground/80 text-xs">{labels.account}</p>
            </div>
            <Sparkline
              data={history}
              variant="area"
              color="currentColor"
              height={48}
              format={(value) => formatWhole.format(value)}
              className="text-primary-foreground"
            />
            <dl className="grid grid-cols-2 gap-3 text-sm">
              <div className="flex items-center gap-2 rounded-lg bg-primary-foreground/10 p-3">
                <ArrowDownLeftIcon aria-hidden className="size-4" />
                <div>
                  <dt className="text-primary-foreground/80 text-xs">{labels.income}</dt>
                  <dd className="font-semibold tabular-nums">{formatWhole.format(income)}</dd>
                </div>
              </div>
              <div className="flex items-center gap-2 rounded-lg bg-primary-foreground/10 p-3">
                <ArrowUpRightIcon aria-hidden className="size-4" />
                <div>
                  <dt className="text-primary-foreground/80 text-xs">{labels.spending}</dt>
                  <dd className="font-semibold tabular-nums">{formatWhole.format(spent)}</dd>
                </div>
              </div>
            </dl>
          </div>

          <div className="flex flex-col items-center justify-center gap-2 rounded-xl border bg-card p-5">
            <h3 className="self-start font-medium">{labels.budget}</h3>
            <Gauge
              variant="ring"
              value={budget > 0 ? (spent / budget) * 100 : 0}
              label={formatWhole.format(budget)}
              formatValue={(value) => `${Math.round(value)}%`}
              size={160}
              thresholds={[
                { value: 0, color: 'var(--chart-2)' },
                { value: 75, color: 'var(--chart-4)' },
                { value: 100, color: 'var(--destructive)' },
              ]}
            />
            <p className={cn('text-sm', left < 0 ? 'text-destructive' : 'text-muted-foreground')}>
              {(left < 0 ? labels.overBudget : labels.budgetLeft).replace(
                '{amount}',
                formatWhole.format(Math.abs(left)),
              )}
            </p>
          </div>

          <div className="rounded-xl border bg-card p-5">
            <h3 className="mb-4 font-medium">{labels.byCategory}</h3>
            <DonutChart
              data={slices}
              format={{ ...money, maximumFractionDigits: 0 }}
              locale={locale}
              label={labels.spending}
              size={160}
              className="justify-center"
            />
          </div>

          <div className="rounded-xl border bg-card p-5 @3xl:col-span-2">
            <h3 className="mb-4 font-medium">{labels.cashFlow}</h3>
            <BarChart
              data={months as unknown as Record<string, unknown>[]}
              x="month"
              series={[
                { key: 'income', label: labels.income, color: 'var(--chart-2)' },
                { key: 'spending', label: labels.spending, color: 'var(--chart-4)' },
              ]}
              yFormat={(value) =>
                new Intl.NumberFormat(locale, { ...money, notation: 'compact' }).format(value)
              }
              locale={locale}
              height={220}
            />
          </div>

          <div className="rounded-xl border bg-card p-5 @3xl:col-span-3">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <h3 className="font-medium">{labels.transactions}</h3>
              <ChipGroup
                type="single"
                size="sm"
                aria-label={labels.filter}
                value={category}
                onValueChange={setCategory}
              >
                {categories.map((c) => (
                  <ChipGroupItem key={c.id} value={c.id}>
                    {c.label}
                  </ChipGroupItem>
                ))}
              </ChipGroup>
            </div>
            {shown.length === 0 ? (
              <p className="py-6 text-center text-muted-foreground text-sm">
                {labels.noTransactions}
              </p>
            ) : (
              <ul aria-label={labels.transactions} className="divide-y">
                {shown.map((t) => {
                  const c = categoryOf.get(t.category)
                  return (
                    <li key={t.id} className="flex items-center gap-3 py-3">
                      <span
                        aria-hidden
                        className="grid size-9 shrink-0 place-items-center rounded-full bg-muted text-muted-foreground [&_svg]:size-4"
                      >
                        {c?.icon}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium text-sm">{t.merchant}</p>
                        <p className="text-muted-foreground text-xs">
                          {c?.label} · {formatDate.format(new Date(t.date))}
                        </p>
                      </div>
                      <span
                        className={cn(
                          'font-medium text-sm tabular-nums',
                          t.amount > 0 && 'text-emerald-700 dark:text-emerald-400',
                        )}
                      >
                        {t.amount > 0 && '+'}
                        {formatMoney.format(t.amount)}
                      </span>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

export { Dashboard03 }
