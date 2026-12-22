import { act, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { Shop02 } from './shop-02'
import { Shop03 } from './shop-03'
import { Shop04 } from './shop-04'
import { Shop05 } from './shop-05'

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

describe('Shop02', () => {
  it('starts on the tagged pack and adds its credits with the bonus once paid', async () => {
    reduce = true
    const onPurchase = vi.fn(() => Promise.resolve())
    render(<Shop02 onPurchase={onPurchase} />)
    expect(screen.getByRole('radio', { name: /2,500/ }).getAttribute('aria-checked')).toBe('true')
    await userEvent.click(screen.getByRole('radio', { name: /^500/ }))
    await userEvent.click(screen.getByRole('button', { name: 'Buy for $4.99' }))
    expect(onPurchase).toHaveBeenCalledWith(expect.objectContaining({ id: 'p1' }))
    expect(screen.getByText('500 credits added')).toBeTruthy()
    expect(screen.getAllByText('3,100').length).toBeGreaterThan(0)
  })

  it('keeps the balance when payment fails', async () => {
    reduce = true
    render(<Shop02 balance={100} onPurchase={() => Promise.reject(new Error('declined'))} />)
    await userEvent.click(screen.getByRole('button', { name: /Buy for/ }))
    expect(screen.queryByText(/credits added/)).toBeNull()
  })
})

describe('Shop03', () => {
  it('shows the stock as a meter and claims an edition after a hold', async () => {
    reduce = true
    vi.useFakeTimers()
    const onClaim = vi.fn()
    render(<Shop03 total={100} remaining={10} onClaim={onClaim} />)
    const meter = screen.getByRole('meter')
    expect(meter.getAttribute('aria-valuenow')).toBe('10')
    expect(screen.getByRole('timer').textContent).toMatch(/^\d\d:\d\d:\d\d/)
    const hold = screen.getByRole('button', { name: 'Hold to claim' })
    fireEvent.pointerDown(hold, { button: 0 })
    await act(async () => {
      vi.advanceTimersByTime(1500)
    })
    expect(onClaim).toHaveBeenCalled()
    expect(screen.getByText(/Edition #91 of 100/)).toBeTruthy()
    expect(screen.getByRole('meter').getAttribute('aria-valuenow')).toBe('9')
  })

  it('cannot be claimed when sold out, over or out of reach', () => {
    const { rerender } = render(<Shop03 remaining={0} />)
    expect(screen.getByRole('button', { name: 'Sold out' }).hasAttribute('disabled')).toBe(true)
    rerender(<Shop03 key="ended" endsAt={Date.now() - 1000} />)
    expect(screen.getByRole('button', { name: 'Drop ended' })).toBeTruthy()
    rerender(<Shop03 key="poor" balance={10} />)
    expect(screen.getByRole('button', { name: 'Not enough credits' })).toBeTruthy()
  })
})

describe('Shop04', () => {
  it('fills the slots, stops at the size and claims the bundle', async () => {
    reduce = true
    const onClaim = vi.fn()
    render(<Shop04 onClaim={onClaim} />)
    const claim = screen.getByRole('button', { name: 'Claim bundle' })
    expect(claim.hasAttribute('disabled')).toBe(true)
    for (const name of [/Wraith/, /Ion Edge/, /Ember/]) {
      await userEvent.click(screen.getByRole('button', { name, pressed: false }))
    }
    expect(screen.getByText('3 of 3 picked')).toBeTruthy()
    expect(screen.getByText('Save 57%')).toBeTruthy()
    expect(screen.getByRole('button', { name: /Regal/ }).hasAttribute('disabled')).toBe(true)
    await userEvent.click(screen.getByRole('button', { name: 'Remove Ion Edge' }))
    expect(screen.getByText('2 of 3 picked')).toBeTruthy()
    await userEvent.click(screen.getByRole('button', { name: 'Fill for me' }))
    await userEvent.click(claim)
    expect(onClaim).toHaveBeenCalledWith(expect.arrayContaining([expect.anything()]))
    expect(onClaim.mock.calls[0]?.[0]).toHaveLength(3)
    expect(screen.getAllByText('Bundle claimed').length).toBeGreaterThan(0)
  })

  it('does not animate the slots with reduced motion', async () => {
    reduce = true
    const animate = vi.fn()
    Element.prototype.animate = animate as unknown as Element['animate']
    render(<Shop04 />)
    await userEvent.click(screen.getByRole('button', { name: /Wraith/ }))
    expect(animate).not.toHaveBeenCalled()
    delete (Element.prototype as Partial<Element>).animate
  })
})

describe('Shop05', () => {
  it('filters by rarity and type, and sorts by price', async () => {
    render(<Shop05 />)
    expect(screen.getByText('11 items')).toBeTruthy()
    await userEvent.click(screen.getByRole('checkbox', { name: /Legendary/ }))
    expect(screen.getByText('2 items')).toBeTruthy()
    await userEvent.click(screen.getByRole('button', { name: 'Clear filters' }))
    await userEvent.click(screen.getByRole('button', { name: 'Trail' }))
    expect(screen.getByText('2 items')).toBeTruthy()
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Sort by' }), 'low')
    const names = screen.getAllByRole('button', { name: /Quick view/ }).map((b) => b.textContent)
    expect(names).toEqual(['Quick view: Ember', 'Quick view: Afterglow'])
  })

  it('adds from the quick view and checks the cart out', async () => {
    reduce = true
    const onCheckout = vi.fn()
    render(<Shop05 onCheckout={onCheckout} />)
    expect(screen.getByRole('button', { name: 'Owned' }).hasAttribute('disabled')).toBe(true)
    await userEvent.click(screen.getByRole('button', { name: 'Add Specter to cart' }))
    await userEvent.click(screen.getByRole('button', { name: 'Quick view: Ember' }))
    const dialog = screen.getByRole('dialog', { name: 'Ember' })
    await userEvent.click(within(dialog).getByRole('button', { name: 'Add to cart' }))
    expect(within(dialog).getByRole('button', { name: 'In cart' })).toBeTruthy()
    await userEvent.keyboard('{Escape}')

    await userEvent.click(screen.getByRole('button', { name: 'Cart, 2 items' }))
    const drawer = screen.getByRole('dialog', { name: 'Cart, 2 items' })
    expect(within(drawer).getByText('Specter')).toBeTruthy()
    await userEvent.click(within(drawer).getByRole('button', { name: 'Check out' }))
    expect(onCheckout.mock.calls[0]?.[0].map((i: { id: string }) => i.id)).toEqual([
      'specter',
      'ember',
    ])
    expect(screen.getAllByRole('button', { name: /Owned/ }).length).toBeGreaterThan(1)
  })
})
