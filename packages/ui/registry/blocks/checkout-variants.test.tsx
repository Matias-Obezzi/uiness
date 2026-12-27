import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { Checkout02, expressTotals } from './checkout-02'
import { Checkout03 } from './checkout-03'
import { Checkout04, subscriptionTotals } from './checkout-04'
import { Checkout05, routePoint } from './checkout-05'

let reduce = false

beforeAll(() => {
  window.matchMedia = ((query: string) => ({
    matches: reduce && query.includes('reduce'),
    media: query,
    onchange: null,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
    dispatchEvent: () => false,
  })) as typeof window.matchMedia
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver
})

afterEach(() => {
  reduce = false
  vi.useRealTimers()
})

const items = [
  { id: 'a', name: 'Tote', price: 4800, quantity: 1 },
  { id: 'b', name: 'Beanie', price: 2900, quantity: 2 },
]

describe('expressTotals', () => {
  it('waives shipping from the goal and adds tax', () => {
    expect(expressTotals(items, 900, 20000, 0)).toEqual({
      subtotal: 10600,
      shipping: 900,
      tax: 0,
      total: 11500,
    })
    expect(expressTotals(items, 900, 10000, 10).shipping).toBe(0)
    expect(expressTotals(items, 900, 10000, 10).total).toBe(10600 + 1060)
  })
})

describe('Checkout02', () => {
  it('pays in one tap with a wallet', async () => {
    const user = userEvent.setup()
    const onExpressPay = vi.fn()
    render(<Checkout02 items={items} freeShippingFrom={0} onExpressPay={onExpressPay} />)
    await user.click(screen.getByRole('button', { name: 'Pay later' }))
    expect(onExpressPay).toHaveBeenCalledWith(
      expect.objectContaining({
        method: 'later',
        totals: expect.objectContaining({ total: 11500 }),
      }),
    )
    expect(await screen.findByRole('button', { name: 'Paid' })).toBeTruthy()
  })

  it('changes quantities in place and moves toward free shipping', async () => {
    const user = userEvent.setup()
    render(<Checkout02 items={items} shipping={900} freeShippingFrom={12000} />)
    expect(screen.getByText('$14.00 away from free shipping')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Pay $115.00' })).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'One more Tote' }))
    expect(screen.getByText('Shipping is on us')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Pay $154.00' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'One fewer Beanie' }).hasAttribute('disabled')).toBe(
      false,
    )
  })

  it('finds an address, reads the card brand and pays by card', async () => {
    const user = userEvent.setup()
    const onPay = vi.fn()
    const searchAddress = vi.fn(() => [
      { line1: '1 Main Street', city: 'Springfield', postalCode: '12345', country: 'US' },
    ])
    render(<Checkout02 items={items} onPay={onPay} searchAddress={searchAddress} />)
    await user.click(screen.getByRole('button', { name: /^Pay \$/ }))
    expect(document.activeElement).toBe(screen.getByLabelText('Email'))
    expect(screen.getByText('Pick an address from the list, or enter it by hand.')).toBeTruthy()

    await user.type(screen.getByLabelText('Email'), 'sam@example.com')
    const combo = screen.getByRole('combobox', { name: 'Shipping address' })
    await user.type(combo, 'main')
    const option = await screen.findByRole('option', { name: /1 Main Street/ })
    expect(combo.getAttribute('aria-activedescendant')).toBe(option.id)
    await user.keyboard('{Enter}')
    expect(screen.getByText('1 Main Street, Springfield, 12345, US')).toBeTruthy()

    await user.type(screen.getByLabelText('Card number'), '4242424242424242')
    expect(screen.getByText('Visa')).toBeTruthy()
    await user.type(screen.getByLabelText('Expiry date, MM/YY'), '1239')
    await user.type(screen.getByLabelText('Security code'), '123')
    await user.click(screen.getByRole('button', { name: /^Pay \$/ }))
    expect(onPay).toHaveBeenCalledWith(
      expect.objectContaining({
        method: 'card',
        email: 'sam@example.com',
        card: { brand: 'visa', last4: '4242' },
        address: expect.objectContaining({ city: 'Springfield' }),
      }),
    )
  })
})

describe('Checkout03', () => {
  it('checks each step, prices the delivery day and edits from the review', async () => {
    // A Wednesday, so tomorrow is a delivery day (Sundays are skipped).
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 5, 3, 10))
    const user = userEvent.setup()
    const onPlaceOrder = vi.fn()
    render(<Checkout03 items={items} onPlaceOrder={onPlaceOrder} />)
    const next = () => user.click(screen.getByRole('button', { name: /Continue/ }))

    await next()
    expect(document.activeElement).toBe(screen.getByLabelText('Full name'))
    expect(screen.getAllByText('This field is required.')).toHaveLength(5)
    await user.type(screen.getByLabelText('Full name'), 'Sam Lee')
    await user.type(screen.getByLabelText('Email'), 'sam@example.com')
    await user.type(screen.getByLabelText('Address'), '1 Main Street')
    await user.type(screen.getByLabelText('City'), 'Springfield')
    await user.type(screen.getByLabelText('Postal code'), '12345')
    await next()

    // Delivery: tomorrow costs $15.00; a later free day lowers the total.
    expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'Delivery' }))
    const days = screen
      .getAllByRole('radio')
      .filter((r) => /, (Free|\$)/.test(r.getAttribute('aria-label') ?? ''))
    expect(days[0]?.getAttribute('aria-label')).toMatch(/\$15\.00$/)
    await user.click(days[3] as HTMLElement)
    await user.click(screen.getByRole('radio', { name: '17–21' }))
    await next()

    // Payment: pay later skips the card.
    await user.click(screen.getByRole('radio', { name: 'Pay later' }))
    await next()

    const summary = screen.getByRole('complementary', { name: 'Order summary' })
    expect(within(summary).getByText('$106.00', { selector: '[aria-live]' })).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Edit Shipping' }))
    expect(screen.getByLabelText('Full name')).toBeTruthy()
    await next()
    expect(screen.getByRole('heading', { name: 'Review' })).toBeTruthy()

    await user.click(screen.getByRole('button', { name: 'Place order · $106.00' }))
    expect(onPlaceOrder).toHaveBeenCalledWith(
      expect.objectContaining({
        contact: { name: 'Sam Lee', email: 'sam@example.com' },
        delivery: expect.objectContaining({ window: 'evening', price: 0 }),
        payment: { method: 'later', card: null },
      }),
    )
    expect(await screen.findByRole('button', { name: 'Order placed' })).toBeTruthy()
  })

  it('removes items from the summary', async () => {
    const user = userEvent.setup()
    render(<Checkout03 items={items} />)
    await user.click(screen.getByRole('button', { name: 'Remove Tote' }))
    await user.click(screen.getByRole('button', { name: 'Remove Beanie' }))
    expect(screen.getByText('Your bag is empty.')).toBeTruthy()
  })
})

describe('subscriptionTotals', () => {
  const plan = { id: 'pro', name: 'Pro', price: 1500 }
  it('takes the yearly discount, then the coupon off the first payment, then tax', () => {
    expect(subscriptionTotals(plan, 'yearly', 5, 0.2, { code: 'X', percentOff: 25 }, 20)).toEqual({
      list: 90000,
      periodDiscount: 18000,
      coupon: 18000,
      tax: 10800,
      total: 64800,
      renewal: 86400,
    })
    expect(subscriptionTotals(plan, 'monthly', 2, 0.2, null, 0).total).toBe(3000)
  })
})

describe('Checkout04', () => {
  it('prices the plan, seats, period, coupon and country, then subscribes', async () => {
    reduce = true
    const user = userEvent.setup()
    const onSubscribe = vi.fn()
    const applyCoupon = (code: string) => (code === 'HALF' ? { code, percentOff: 50 } : null)
    render(
      <Checkout04
        defaultPeriod="monthly"
        defaultSeats={1}
        taxRates={{ US: 0, GB: 20 }}
        applyCoupon={applyCoupon}
        onSubscribe={onSubscribe}
      />,
    )
    // Pro starts picked with a floor of 3 seats.
    expect(screen.getByText('Pro · 3 seats × 1 mo')).toBeTruthy()
    await user.click(screen.getByRole('radio', { name: 'Starter' }))
    expect(screen.getByText('Starter · 1 seats × 1 mo')).toBeTruthy()
    await user.click(screen.getByRole('radio', { name: /Yearly/ }))
    expect(screen.getByText('Yearly discount')).toBeTruthy()
    await user.type(screen.getByLabelText('Coupon'), 'HALF{Enter}')
    expect(await screen.findByText('HALF', { selector: 'dt' })).toBeTruthy()
    await user.selectOptions(screen.getByLabelText('Billing country'), 'GB')
    expect(screen.getByText('Tax (20%)')).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Subscribe' }))
    expect(onSubscribe).toHaveBeenCalledWith(
      expect.objectContaining({
        period: 'yearly',
        seats: 1,
        country: 'GB',
        payment: { saved: 'card_visa' },
        // 800 × 12 = 9600, −20% = 7680, −50% = 3840, +20% tax = 4608.
        totals: expect.objectContaining({ total: 4608, renewal: 9216 }),
      }),
    )
    expect(await screen.findByRole('button', { name: 'Subscribed' })).toBeTruthy()
  })

  it('asks for a valid new card before subscribing', async () => {
    const user = userEvent.setup()
    const onSubscribe = vi.fn()
    render(<Checkout04 onSubscribe={onSubscribe} />)
    await user.click(screen.getByRole('radio', { name: 'A new card' }))
    await user.click(screen.getByRole('button', { name: 'Subscribe' }))
    expect(onSubscribe).not.toHaveBeenCalled()
    expect(screen.getByText('Check the card details above.')).toBeTruthy()
    expect(document.activeElement).toBe(screen.getByLabelText('Card number'))
  })
})

describe('Checkout05', () => {
  it('walks the route in straight runs', () => {
    expect(routePoint(0)).toEqual([44, 182])
    expect(routePoint(1)).toEqual([356, 44])
    expect(routePoint(2)).toEqual([356, 44])
  })

  it('thanks the buyer, marks the current step and tracks the package', async () => {
    reduce = true
    const user = userEvent.setup()
    const onTrack = vi.fn()
    render(<Checkout05 name="Sam" orderNumber="A-1" current={2} onTrack={onTrack} />)
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe(
      'Thanks for your order, Sam!',
    )
    expect(screen.getByRole('button', { name: 'Copy order number' })).toBeTruthy()
    expect(screen.getByRole('img', { name: /The package is at: Shipped/ })).toBeTruthy()
    const steps = screen.getAllByRole('listitem').filter((li) => li.hasAttribute('aria-current'))
    expect(steps).toHaveLength(1)
    expect(steps[0]?.textContent).toContain('Shipped')
    expect(screen.getAllByText('$121.00')).toHaveLength(2)
    await user.click(screen.getByRole('button', { name: 'Track package' }))
    expect(onTrack).toHaveBeenCalled()
  })

  it('animates the check and the truck when motion is allowed', () => {
    const animate = vi.fn(() => ({ cancel() {} }))
    const original = Element.prototype.animate
    Element.prototype.animate = animate as unknown as typeof Element.prototype.animate
    try {
      render(<Checkout05 celebrate={false} />)
      // Circle, tick, truck and trail.
      expect(animate).toHaveBeenCalledTimes(4)
    } finally {
      Element.prototype.animate = original
    }
  })
})
