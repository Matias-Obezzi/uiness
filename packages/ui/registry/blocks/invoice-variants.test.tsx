import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import {
  agingBuckets,
  daysBetween,
  Invoice02,
  type InvoiceListItem,
  invoiceListStatus,
} from './invoice-02'
import { Invoice03 } from './invoice-03'
import { Invoice04, receiptTotals } from './invoice-04'
import { Invoice05, type QuoteAcceptance, quoteTotals } from './invoice-05'

// jsdom has no canvas; the signature pad only needs a context that accepts calls.
const fakeContext = new Proxy({}, { get: () => () => {}, set: () => true })
const originalGetContext = HTMLCanvasElement.prototype.getContext

beforeAll(() => {
  window.matchMedia ??= ((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
    dispatchEvent: () => false,
  })) as typeof window.matchMedia
  HTMLCanvasElement.prototype.getContext = vi.fn(
    () => fakeContext,
  ) as unknown as typeof HTMLCanvasElement.prototype.getContext
})
afterAll(() => {
  HTMLCanvasElement.prototype.getContext = originalGetContext
})

describe('invoice aging', () => {
  const sent = (due: string, amount: number) =>
    ({ id: due, number: due, client: 'C', due, amount, status: 'sent' }) as const

  it('counts calendar days and derives overdue from the due date', () => {
    expect(daysBetween('2026-12-01', '2026-12-31')).toBe(30)
    expect(invoiceListStatus(sent('2026-12-21', 1), '2026-12-22')).toBe('overdue')
    expect(invoiceListStatus(sent('2026-12-22', 1), '2026-12-22')).toBe('sent')
  })

  it('puts sent invoices in buckets by days late and skips drafts and paid ones', () => {
    expect(
      agingBuckets(
        [
          sent('2026-12-30', 100),
          sent('2026-11-22', 200), // 30 days late
          sent('2026-11-21', 300), // 31
          sent('2026-09-23', 400), // 90
          sent('2026-09-01', 500),
          { ...sent('2026-01-01', 999), status: 'paid' },
          { ...sent('2026-01-01', 999), status: 'draft' },
        ],
        '2026-12-22',
      ),
    ).toEqual({ current: 100, days30: 200, days60: 300, days90: 400, older: 500 })
  })
})

describe('Invoice02', () => {
  it('filters by status tab', async () => {
    const user = userEvent.setup()
    render(<Invoice02 today="2026-12-22" />)
    const body = () => screen.getAllByRole('rowgroup')[1] as HTMLElement
    expect(within(body()).getAllByRole('row')).toHaveLength(8)
    await user.click(screen.getByRole('tab', { name: /Overdue/ }))
    expect(within(body()).getAllByRole('row')).toHaveLength(4)
    await user.click(screen.getByRole('tab', { name: /Draft/ }))
    expect(within(body()).getByText('INV-2046')).toBeTruthy()
  })

  it('sends reminders for the selected invoices', async () => {
    const user = userEvent.setup()
    const onRemind = vi.fn((_: InvoiceListItem[]) => Promise.resolve())
    render(<Invoice02 today="2026-12-22" onRemind={onRemind} />)
    expect(
      (screen.getByRole('checkbox', { name: 'Select INV-2042' }) as HTMLButtonElement).disabled,
    ).toBe(true)
    await user.click(screen.getByRole('checkbox', { name: 'Select INV-2044' }))
    await user.click(screen.getByRole('checkbox', { name: 'Select INV-2043' }))
    expect(screen.getByText('2 selected')).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Send reminders' }))
    expect(onRemind.mock.lastCall?.[0].map((i) => i.number)).toEqual(['INV-2044', 'INV-2043'])
    await screen.findByText('Reminders sent: 2.')
    expect(screen.getAllByText('Reminded')).toHaveLength(2)
  })
})

describe('Invoice03', () => {
  it('pays by bank transfer and calls the download callback', async () => {
    const user = userEvent.setup()
    const onPay = vi.fn(() => Promise.resolve())
    const onDownload = vi.fn()
    render(<Invoice03 onPay={onPay} onDownload={onDownload} />)
    await user.click(screen.getByRole('button', { name: 'Download PDF' }))
    expect(onDownload).toHaveBeenCalledOnce()
    await user.click(screen.getByRole('radio', { name: /Bank transfer/ }))
    expect(screen.getByText('BCOMPTPL')).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'I have sent the transfer' }))
    expect(onPay).toHaveBeenCalledWith({ method: 'bank', amount: 792330, card: undefined })
    expect(await screen.findByText('Transfer on its way')).toBeTruthy()
  })

  it('refuses an incomplete card', async () => {
    const user = userEvent.setup()
    const onPay = vi.fn()
    render(<Invoice03 onPay={onPay} />)
    await user.click(screen.getByRole('button', { name: /^Pay / }))
    expect(screen.getByRole('alert').textContent).toBe('Check the card details.')
    expect(onPay).not.toHaveBeenCalled()
  })
})

describe('Invoice04', () => {
  it('adds the lines and tax half up', () => {
    // 8.875% of 3800 is 337.25.
    expect(receiptTotals([{ quantity: 2, price: 1900 }], 8.875)).toEqual({
      subtotal: 3800,
      tax: 337,
      total: 4137,
    })
  })

  it('prints the change and adds the print rules only while printing', async () => {
    const user = userEvent.setup()
    const print = vi.spyOn(window, 'print').mockImplementation(() => {})
    const { container } = render(
      <Invoice04
        items={[{ id: 'a', name: 'Tea', quantity: 2, price: 300 }]}
        taxRate={0}
        payment={{ method: 'Cash', tendered: 1000 }}
      />,
    )
    expect(screen.getByText('Change')).toBeTruthy()
    expect(screen.getAllByText('$4.00')).toBeTruthy()
    expect(container.querySelector('style')).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Print' }))
    expect(print).toHaveBeenCalledOnce()
    expect(container.querySelector('style')?.textContent).toContain('72mm')
    fireEvent(window, new Event('afterprint'))
    await waitFor(() => expect(container.querySelector('style')).toBeNull())
    print.mockRestore()
  })
})

describe('Invoice05', () => {
  it('adds optional lines to the total', () => {
    const lines = [
      { id: 'a', description: 'A', quantity: 1, price: 1000 },
      { id: 'b', description: 'B', quantity: 2, price: 500, optional: true },
    ]
    expect(quoteTotals(lines, new Set(), 10).total).toBe(1100)
    expect(quoteTotals(lines, new Set(['b']), 10).total).toBe(2200)
  })

  it('asks for everything, then accepts with a typed signature', async () => {
    const user = userEvent.setup()
    const onAccept = vi.fn((_: QuoteAcceptance) => Promise.resolve())
    render(<Invoice05 today="2026-12-22" onAccept={onAccept} />)
    await user.click(screen.getByRole('checkbox', { name: 'Add Care plan, 6 months' }))
    const submit = screen.getByRole('button', { name: /^Accept \$/ })
    expect(submit.textContent).toContain('$20,900.00')
    await user.click(submit)
    expect(screen.getByRole('alert')).toBeTruthy()
    expect(document.activeElement).toBe(screen.getByLabelText('Full name'))
    await user.type(screen.getByLabelText('Full name'), 'Dana Ruiz')
    await user.click(screen.getByRole('radio', { name: 'Type' }))
    await user.click(screen.getByRole('checkbox', { name: /I agree/ }))
    await user.click(submit)
    expect(onAccept.mock.lastCall?.[0]).toMatchObject({
      number: 'EST-0318',
      total: 2090000,
      name: 'Dana Ruiz',
      signature: { kind: 'typed', text: 'Dana Ruiz' },
    })
    expect(onAccept.mock.lastCall?.[0].lineIds).toEqual([
      'discovery',
      'design',
      'build',
      'copy',
      'care',
    ])
    expect(await screen.findByText(/Accepted by Dana Ruiz/)).toBeTruthy()
  })

  it('accepts a drawn signature as SVG', async () => {
    const user = userEvent.setup()
    const onAccept = vi.fn((_: QuoteAcceptance) => Promise.resolve())
    render(<Invoice05 today="2026-12-22" onAccept={onAccept} />)
    await user.type(screen.getByLabelText('Full name'), 'Dana')
    const pad = screen.getByRole('img', { name: /Signature/ })
    fireEvent.pointerDown(pad, { clientX: 10, clientY: 10, pointerId: 1, button: 0 })
    fireEvent.pointerMove(pad, { clientX: 40, clientY: 30, pointerId: 1 })
    fireEvent.pointerUp(pad, { pointerId: 1 })
    await user.click(screen.getByRole('checkbox', { name: /I agree/ }))
    await user.click(screen.getByRole('button', { name: /^Accept \$/ }))
    const signature = onAccept.mock.lastCall?.[0].signature
    expect(signature?.kind).toBe('drawn')
    expect(signature?.kind === 'drawn' && signature.svg).toContain('<svg')
    expect(await screen.findByRole('img', { name: 'Signature of Dana' })).toBeTruthy()
  })

  it('cannot be accepted once expired', () => {
    render(<Invoice05 today="2027-02-01" />)
    expect(screen.getByText('Expired')).toBeTruthy()
    expect(screen.queryByRole('button', { name: /^Accept/ })).toBeNull()
  })
})
