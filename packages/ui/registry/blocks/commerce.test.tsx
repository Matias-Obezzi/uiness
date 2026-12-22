import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { Checkout01, type CheckoutOrder, checkoutTotals, percentOf } from './checkout-01'
import { Invoice01, invoiceTotals, lineAmount } from './invoice-01'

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
})

const items = [
  { id: 'a', name: 'Tote', price: 4800, quantity: 1 },
  { id: 'b', name: 'Beanie', price: 2900, quantity: 2 },
]

describe('checkoutTotals', () => {
  it('adds lines, shipping, a percent discount and tax in minor units', () => {
    expect(checkoutTotals(items, 1200, { code: 'X', percentOff: 10 }, 8.25)).toEqual({
      subtotal: 10600,
      discount: 1060,
      shipping: 1200,
      // 8.25% of 9540 is 787.05.
      tax: 787,
      total: 10600 - 1060 + 1200 + 787,
    })
  })

  it('never takes off more than the subtotal', () => {
    const totals = checkoutTotals(items, 500, { code: 'X', amountOff: 50000 })
    expect(totals.discount).toBe(10600)
    expect(totals.total).toBe(500)
  })

  it('rounds half up even where a float product falls short', () => {
    // 250 × 0.058 is 14.4999… in floats; the true 14.5 rounds to 15.
    expect(percentOf(250, 5.8)).toBe(15)
    expect(percentOf(1050, 7.5)).toBe(79)
    expect(percentOf(333, 10)).toBe(33)
  })
})

describe('Checkout01', () => {
  it('shows the total in the narrow summary bar and opens it', async () => {
    const user = userEvent.setup()
    render(<Checkout01 items={items} />)
    const bar = screen.getByRole('button', { name: /show order summary/i })
    expect(bar.getAttribute('aria-expanded')).toBe('false')
    expect(bar.textContent).toContain('$106.00')
    await user.click(bar)
    expect(bar.getAttribute('aria-expanded')).toBe('true')
    expect(bar.textContent).toContain('Hide order summary')
  })

  it('adds the delivery price and puts the total on the pay button', async () => {
    const user = userEvent.setup()
    render(<Checkout01 items={items} />)
    expect(screen.getByRole('button', { name: 'Pay $106.00' })).toBeTruthy()
    await user.click(screen.getByRole('radio', { name: 'Express' }))
    expect(screen.getByRole('button', { name: 'Pay $118.00' })).toBeTruthy()
  })

  it('applies a promo code, rejects a wrong one and removes it', async () => {
    const user = userEvent.setup()
    const applyPromo = vi.fn((code: string) =>
      code === 'SAVE10' ? { code: 'SAVE10', percentOff: 10 } : null,
    )
    render(<Checkout01 items={items} applyPromo={applyPromo} />)
    const field = screen.getByLabelText('Promo code')
    await user.type(field, 'NOPE')
    await user.click(screen.getByRole('button', { name: 'Apply' }))
    expect(await screen.findByText('That code is not valid.')).toBeTruthy()
    expect(field.getAttribute('aria-invalid')).toBe('true')
    await user.clear(field)
    await user.type(field, 'SAVE10{Enter}')
    expect(await screen.findByRole('button', { name: 'Pay $95.40' })).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Remove code SAVE10' }))
    expect(screen.getByRole('button', { name: 'Pay $106.00' })).toBeTruthy()
    expect(document.activeElement).toBe(field)
  })

  it('says what is wrong under each field and focuses the first', async () => {
    const user = userEvent.setup()
    const onPay = vi.fn()
    render(<Checkout01 items={items} onPay={onPay} />)
    await user.click(screen.getByRole('button', { name: /^Pay/ }))
    const email = screen.getByLabelText('Email')
    expect(document.activeElement).toBe(email)
    expect(email.getAttribute('aria-invalid')).toBe('true')
    expect(screen.getAllByText('This field is required.')).toHaveLength(5)
    expect(screen.getByText('Check the card details above.')).toBeTruthy()
    await user.type(email, 'nope')
    expect(screen.getByText(/Enter an email address/)).toBeTruthy()
    expect(onPay).not.toHaveBeenCalled()
  })

  it('pays with a valid form, busy then paid', async () => {
    const user = userEvent.setup()
    let finish = () => {}
    const onPay = vi.fn(
      (_order: CheckoutOrder) =>
        new Promise<void>((resolve) => {
          finish = resolve
        }),
    )
    render(<Checkout01 items={items} onPay={onPay} />)
    await user.type(screen.getByLabelText('Email'), 'ana@example.com')
    await user.type(screen.getByLabelText('Full name'), 'Ana Silva')
    await user.type(screen.getByLabelText('Address'), '12 Rua Augusta')
    await user.type(screen.getByLabelText('City'), 'Lisbon')
    await user.type(screen.getByLabelText('Postal code'), '1100-048')
    await user.type(screen.getByLabelText('Card number'), '4242424242424242')
    await user.type(screen.getByLabelText('Name on card'), 'ANA SILVA')
    await user.type(screen.getByLabelText('Expiry date'), '1239')
    await user.type(screen.getByLabelText('Security code'), '123')
    const pay = screen.getByRole('button', { name: 'Pay $106.00' })
    await user.click(pay)
    expect(onPay).toHaveBeenCalledOnce()
    const order = onPay.mock.calls[0]?.[0] as CheckoutOrder
    expect(order.card).toEqual({ brand: 'visa', last4: '4242' })
    expect(order.address.country).toBe('US')
    expect(order.totals.total).toBe(10600)
    expect(pay.getAttribute('aria-busy')).toBe('true')
    finish()
    await waitFor(() => expect(pay.textContent).toContain('Paid'))
    expect(screen.getByText(/receipt is on its way to ana@example.com/)).toBeTruthy()
  })
})

describe('invoice money', () => {
  it('rounds each line half up without float drift', () => {
    // 0.29 × 50 is 14.4999… in floats.
    expect(lineAmount({ quantity: 0.29, price: 50 })).toBe(15)
    expect(lineAmount({ quantity: 1.15, price: 50 })).toBe(58)
    expect(lineAmount({ quantity: 3, price: 3333 })).toBe(9999)
    expect(lineAmount({ quantity: 0.333, price: 100 })).toBe(33)
  })

  it('adds rounded lines, then the discount, then tax on what is left', () => {
    const lines = [
      { id: 'a', description: 'A', quantity: 42.5, price: 9500 },
      { id: 'b', description: 'B', quantity: 1, price: 180000 },
    ]
    expect(invoiceTotals(lines, 5, 8.875)).toEqual({
      subtotal: 583750,
      // 5% of 583750 is 29187.5.
      discount: 29188,
      // 8.875% of 554562 is 49217.3775.
      tax: 49217,
      total: 583750 - 29188 + 49217,
    })
  })
})

describe('Invoice01', () => {
  const rows = () => within(screen.getAllByRole('rowgroup')[1] as HTMLElement).getAllByRole('row')

  it('shows the status, the lines and the totals', () => {
    render(<Invoice01 />)
    expect(screen.getByText('Sent')).toBeTruthy()
    expect(rows()).toHaveLength(3)
    expect(screen.getByText('$4,037.50')).toBeTruthy()
    expect(screen.getByText('$7,527.20')).toBeTruthy()
  })

  it('adds, reorders and removes lines in the editor', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Invoice01 onChange={onChange} />)
    await user.click(screen.getByRole('button', { name: 'Edit' }))
    await user.click(screen.getByRole('button', { name: 'Add line' }))
    expect(rows()).toHaveLength(4)
    const description = document.activeElement as HTMLInputElement
    expect(description.placeholder).toBe('New item')
    await user.type(description, 'Hosting')
    await user.click(screen.getByRole('button', { name: 'Move Hosting up' }))
    expect(within(rows()[2] as HTMLElement).getByDisplayValue('Hosting')).toBeTruthy()
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Move Hosting up')
    await user.click(screen.getByRole('button', { name: 'Remove Hosting' }))
    expect(rows()).toHaveLength(3)
    expect(onChange.mock.lastCall?.[0].lines).toHaveLength(3)
  })

  it('recomputes the totals as a quantity changes', async () => {
    const user = userEvent.setup()
    render(
      <Invoice01
        defaultValue={{
          lines: [{ id: 'a', description: 'Hours', quantity: 1, price: 1000 }],
          discountRate: 0,
          taxRate: 0,
        }}
        defaultEditing
      />,
    )
    const quantity = screen.getByLabelText('Qty, Hours')
    await user.clear(quantity)
    await user.type(quantity, '2.5')
    expect(screen.getAllByText('$25.00').length).toBeGreaterThan(0)
  })

  it('prints from the view', async () => {
    const user = userEvent.setup()
    const print = vi.spyOn(window, 'print').mockImplementation(() => {})
    render(<Invoice01 defaultEditing />)
    await user.click(screen.getByRole('button', { name: 'Download PDF' }))
    expect(print).toHaveBeenCalledOnce()
    window.dispatchEvent(new Event('beforeprint'))
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Add line' })).toBeNull())
    print.mockRestore()
  })
})
