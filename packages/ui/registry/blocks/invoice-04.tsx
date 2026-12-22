'use client'

import { PrinterIcon, RotateCcwIcon } from 'lucide-react'
import * as React from 'react'
import { flushSync } from 'react-dom'
import { Button } from '@/components/ui/button'
import { QRCode } from '@/components/ui/qr-code'
import { cn } from '@/lib/utils'

export interface ReceiptItem {
  id: string
  name: string
  quantity: number
  /** Unit price in minor units, so 350 is $3.50. */
  price: number
}

export interface ReceiptPayment {
  /** Like `Visa` or `Cash`. */
  method: string
  /** Like `•••• 4242`. */
  detail?: string
  /** Cash handed over, in minor units. Above the total, the change is printed. */
  tendered?: number
}

export interface Invoice04Labels {
  number: string
  date: string
  cashier: string
  /** `{count}` is replaced. */
  items: string
  subtotal: string
  tax: string
  total: string
  change: string
  scan: string
  print: string
  reprint: string
}

export interface Invoice04Props extends React.ComponentProps<'section'> {
  store?: { name: string /** One per line. */; details: string }
  number?: string
  /** ISO date and time, shown in the reader's time zone. */
  date?: string
  cashier?: string
  items?: ReceiptItem[]
  /** Percent charged on the subtotal. */
  taxRate?: number
  payment?: ReceiptPayment
  /** Encoded in a QR code at the foot, for a digital copy. */
  receiptUrl?: string
  /** A last line, like a thank you or the return policy. */
  footer?: string
  /** ISO 4217 code. Default USD. */
  currency?: string
  /** For the money and the date. Default en-US. */
  locale?: string
  labels?: Partial<Invoice04Labels>
}

const defaultLabels: Invoice04Labels = {
  number: 'Receipt',
  date: 'Date',
  cashier: 'Cashier',
  items: '{count} items',
  subtotal: 'Subtotal',
  tax: 'Tax',
  total: 'Total',
  change: 'Change',
  scan: 'Scan for your digital receipt',
  print: 'Print',
  reprint: 'Print again',
}

const defaultItems: ReceiptItem[] = [
  { id: 'flat-white', name: 'Flat white', quantity: 2, price: 450 },
  { id: 'croissant', name: 'Butter croissant', quantity: 1, price: 375 },
  { id: 'granola', name: 'Granola bowl', quantity: 1, price: 925 },
  { id: 'beans', name: 'House beans 250g', quantity: 1, price: 1600 },
]

/** Minor units: each line rounded once, then tax rounded half up on the subtotal. */
export function receiptTotals(items: Pick<ReceiptItem, 'quantity' | 'price'>[], taxRate: number) {
  const subtotal = items.reduce((sum, item) => sum + Math.round(item.quantity * item.price), 0)
  const tax = Math.round((subtotal * Math.round(taxRate * 1000)) / 100000)
  return { subtotal, tax, total: subtotal + tax }
}

const fill = (template: string, values: Record<string, string | number>) =>
  template.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ''))

/** Printing from the button shows the receipt alone, at a thermal roll's width. */
const printCss = (root: string) => `@page { margin: 0; }
@media print {
  body :not(:has(${root}), ${root}, ${root} *) { display: none !important; }
  :has(${root}) { display: block !important; overflow: visible !important; height: auto !important; max-height: none !important; width: auto !important; max-width: none !important; margin: 0 !important; padding: 0 !important; border: 0 !important; box-shadow: none !important; transform: none !important; }
  ${root} [data-paper] { width: 72mm !important; max-width: none !important; margin: 0 auto !important; box-shadow: none !important; animation: none !important; }
}`

/**
 * A till receipt on thermal paper: monospace, dashed rules, the lines with their quantities,
 * tax, the total in bold, how it was paid with any change, and a QR code for a digital copy.
 * It feeds out of a printer slot on arrival; Print sends only the receipt to the printer, at
 * the 72 mm a thermal roll prints, and leaves Ctrl+P on the rest of the page alone.
 */
function Invoice04({
  store = {
    name: 'Daybreak Coffee',
    details: '214 Mercer Street\nNew York, NY 10012\n(212) 555-0136',
  },
  number = '0042-118',
  date = '2026-12-22T09:41:00',
  cashier = 'Maya',
  items = defaultItems,
  taxRate = 8.875,
  payment = { method: 'Visa', detail: '•••• 4242' },
  receiptUrl = 'https://example.com/r/0042-118',
  footer = 'Thank you, see you tomorrow.',
  currency = 'USD',
  locale = 'en-US',
  labels: labelsProp,
  className,
  ...props
}: Invoice04Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const id = React.useId()
  const root = `[data-receipt="${id}"]`
  const [printing, setPrinting] = React.useState(false)
  const [feed, setFeed] = React.useState(0)

  const money = React.useMemo(() => {
    const format = new Intl.NumberFormat(locale, { style: 'currency', currency })
    const scale = 10 ** (format.resolvedOptions().maximumFractionDigits ?? 2)
    return (minor: number) => format.format(minor / scale)
  }, [locale, currency])
  const when = React.useMemo(() => {
    const d = new Date(date)
    return Number.isNaN(d.getTime())
      ? date
      : new Intl.DateTimeFormat(locale, { dateStyle: 'short', timeStyle: 'short' }).format(d)
  }, [date, locale])
  const numberFormat = React.useMemo(() => new Intl.NumberFormat(locale), [locale])

  const totals = receiptTotals(items, taxRate)
  const count = items.reduce((sum, item) => sum + item.quantity, 0)
  const change = payment.tendered !== undefined ? payment.tendered - totals.total : 0

  React.useEffect(() => {
    if (!printing) return
    const done = () => setPrinting(false)
    window.addEventListener('afterprint', done)
    return () => window.removeEventListener('afterprint', done)
  }, [printing])

  const print = () => {
    // The print rules have to be on the page before the browser lays it out.
    flushSync(() => setPrinting(true))
    window.print()
  }

  const rule = <hr className="my-3 border-neutral-900/50 border-dashed" />
  const row = (label: React.ReactNode, value: React.ReactNode, className?: string) => (
    <div className={cn('flex justify-between gap-4', className)}>
      <dt>{label}</dt>
      <dd className="tabular-nums">{value}</dd>
    </div>
  )

  return (
    <section
      data-slot="block-invoice-04"
      data-receipt={id}
      aria-labelledby={`${id}-title`}
      className={cn('@container w-full px-4 py-10', className)}
      {...props}
    >
      {printing && <style>{printCss(root)}</style>}
      <div className="mx-auto flex w-full max-w-sm flex-col items-center">
        {/* The printer's mouth the paper feeds out of. */}
        <div
          aria-hidden="true"
          className="relative z-10 h-5 w-full rounded-full bg-neutral-800 shadow-md ring-1 ring-white/10 print:hidden"
        >
          <span className="absolute inset-x-5 top-1/2 h-1 -translate-y-1/2 rounded-full bg-black/70" />
        </div>
        <div className="-mt-2.5 w-[92%] overflow-hidden pb-3 print:mt-0 print:w-auto print:overflow-visible">
          <article
            key={feed}
            data-paper=""
            className={cn(
              // Paper is paper in either theme: off-white, printed in near-black.
              'relative animate-in bg-(--paper) px-5 pt-8 pb-6 font-mono text-neutral-900 text-xs leading-relaxed shadow-md [--paper:#fbfaf6] slide-in-from-top duration-1000 ease-out motion-reduce:animate-none',
              // A torn zigzag edge at the bottom.
              'after:absolute after:inset-x-0 after:top-full after:h-2 after:bg-[linear-gradient(-45deg,transparent_6px,var(--paper)_0),linear-gradient(45deg,transparent_6px,var(--paper)_0)] after:bg-[length:12px_8px] after:bg-repeat-x',
            )}
          >
            <header className="text-center">
              <h2 id={`${id}-title`} className="font-bold text-base uppercase tracking-[0.2em]">
                {store.name}
              </h2>
              <p className="mt-1 whitespace-pre-line">{store.details}</p>
            </header>
            {rule}
            <dl>
              {row(labels.number, number)}
              {row(labels.date, when)}
              {cashier && row(labels.cashier, cashier)}
            </dl>
            {rule}
            <ul aria-label={fill(labels.items, { count })}>
              {items.map((item) => (
                <li key={item.id} className="py-0.5">
                  <div className="flex justify-between gap-4">
                    <span className="min-w-0 break-words">{item.name}</span>
                    <span className="tabular-nums">
                      {money(Math.round(item.quantity * item.price))}
                    </span>
                  </div>
                  {item.quantity !== 1 && (
                    <div className="ps-3 text-neutral-600">
                      {numberFormat.format(item.quantity)} × {money(item.price)}
                    </div>
                  )}
                </li>
              ))}
            </ul>
            {rule}
            <p className="text-neutral-600">{fill(labels.items, { count })}</p>
            <dl>
              {row(labels.subtotal, money(totals.subtotal))}
              {taxRate > 0 &&
                row(`${labels.tax} ${numberFormat.format(taxRate)}%`, money(totals.tax))}
              {row(labels.total, money(totals.total), 'mt-2 font-bold text-base uppercase')}
            </dl>
            {rule}
            <dl>
              {row(
                [payment.method, payment.detail].filter(Boolean).join(' '),
                money(payment.tendered ?? totals.total),
              )}
              {change > 0 && row(labels.change, money(change), 'font-bold')}
            </dl>
            {rule}
            {receiptUrl && (
              <figure className="flex flex-col items-center gap-2 py-1">
                <QRCode
                  value={receiptUrl}
                  size={96}
                  label={labels.scan}
                  animate={false}
                  className="text-neutral-900"
                />
                <figcaption>{labels.scan}</figcaption>
              </figure>
            )}
            {footer && <p className="mt-3 text-center uppercase tracking-wider">{footer}</p>}
            <p aria-hidden="true" className="mt-2 text-center tracking-[0.5em]">
              ***
            </p>
          </article>
        </div>
        <div className="mt-4 flex flex-wrap justify-center gap-2 print:hidden">
          <Button variant="outline" onClick={() => setFeed((n) => n + 1)}>
            <RotateCcwIcon />
            {labels.reprint}
          </Button>
          <Button onClick={print}>
            <PrinterIcon />
            {labels.print}
          </Button>
        </div>
      </div>
    </section>
  )
}

export { Invoice04 }
