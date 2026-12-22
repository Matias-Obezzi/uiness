import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeAll, describe, expect, it } from 'vitest'
import { Pricing03 } from './pricing-03'
import { Pricing04 } from './pricing-04'
import { Pricing05 } from './pricing-05'

let reduced = false
beforeAll(() => {
  window.matchMedia = ((query: string) => ({
    matches: reduced && query.includes('reduce'),
    media: query,
    onchange: null,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
    dispatchEvent: () => false,
  })) as typeof window.matchMedia
})

/** The sr-only text of the odometer inside a live region. */
const liveTotal = (root: HTMLElement) =>
  (root.querySelector('[aria-live=polite]') as HTMLElement).textContent

describe('Pricing03', () => {
  it('multiplies the seat price by the seats and posts both through the form', async () => {
    const user = userEvent.setup()
    const { container } = render(
      <Pricing03
        plan={{
          name: 'Team',
          price: { monthly: 10, yearly: 8 },
          seats: { min: 1, max: 20, defaultValue: 3 },
          action: '/signup',
        }}
      />,
    )
    expect(screen.getByRole('region', { name: 'One plan. Everything in it.' })).toBeTruthy()
    expect(screen.getByRole('heading', { level: 3, name: 'Everything included' })).toBeTruthy()
    // Yearly first: 3 × 8.
    expect(liveTotal(container)).toContain('$24')
    expect(screen.getByText('$288 billed yearly')).toBeTruthy()
    expect(screen.getByText('Save 20%')).toBeTruthy()

    const seats = screen.getByLabelText('Seats')
    await user.click(screen.getByRole('button', { name: 'Increase' }))
    expect((seats as HTMLInputElement).value).toBe('4')
    expect(liveTotal(container)).toContain('$32')

    await user.click(screen.getByRole('radio', { name: 'Monthly' }))
    expect(liveTotal(container)).toContain('$40')
    expect(screen.getByText('Billed monthly')).toBeTruthy()

    const form = container.querySelector('form') as HTMLFormElement
    expect(form.getAttribute('action')).toBe('/signup')
    const data = new FormData(form)
    expect(data.get('seats')).toBe('4')
    expect(data.get('billing')).toBe('monthly')
  })

  it('caps the seat dots and counts the rest', () => {
    render(
      <Pricing03
        plan={{
          name: 'Big',
          price: { monthly: 1, yearly: 1 },
          seats: { defaultValue: 30 },
          action: '#',
        }}
      />,
    )
    // Nine dots and a "+21" for the other twenty-one.
    expect(screen.getByText('+21')).toBeTruthy()
  })
})

describe('Pricing04', () => {
  it('rolls prices with the billing switch', async () => {
    const user = userEvent.setup()
    render(<Pricing04 />)
    const card = screen
      .getByRole('heading', { level: 3, name: 'Flare' })
      .closest('li') as HTMLElement
    expect(within(card).getAllByText('$29').length).toBeGreaterThan(0)
    await user.click(screen.getByRole('radio', { name: /Yearly/ }))
    expect(within(card).getAllByText('$24').length).toBeGreaterThan(0)
  })

  it('turns a card over and takes the focus to the other face', async () => {
    const user = userEvent.setup()
    render(<Pricing04 />)
    const card = screen
      .getByRole('heading', { level: 3, name: 'Spark' })
      .closest('li') as HTMLElement
    const back = card.querySelector('[data-slot=flip-card-back]') as HTMLElement
    expect(back.hasAttribute('inert')).toBe(true)

    await user.click(within(card).getByRole('button', { name: /What's included/ }))
    expect(card.dataset.state).toBe('back')
    expect(back.hasAttribute('inert')).toBe(false)
    const backButton = within(back).getByRole('button', { name: /Back to price/ })
    await waitFor(() => expect(document.activeElement).toBe(backButton))
    expect(within(back).getByText('1 GB of storage')).toBeTruthy()

    await user.click(backButton)
    expect(card.dataset.state).toBe('front')
    await waitFor(() =>
      expect(document.activeElement).toBe(
        within(card).getByRole('button', { name: /What's included/ }),
      ),
    )
  })

  it('cross-fades instead of turning with reduced motion', async () => {
    reduced = true
    const user = userEvent.setup()
    render(<Pricing04 />)
    const card = screen
      .getByRole('heading', { level: 3, name: 'Spark' })
      .closest('li') as HTMLElement
    await user.click(within(card).getByRole('button', { name: /What's included/ }))
    const inner = card.querySelector('[data-slot=flip-card-inner]') as HTMLElement
    expect(inner.style.transform).toBe('')
    expect(card.querySelector('[data-slot=flip-card-front]')?.className).toContain('opacity-0')
    reduced = false
  })
})

describe('Pricing05', () => {
  it('adds up the base plan and the add-ons switched on', async () => {
    const user = userEvent.setup()
    const { container } = render(<Pricing05 action="/checkout" />)
    expect(screen.getByRole('region', { name: 'Build the plan you need' })).toBeTruthy()
    // Starter 19 + storage 2 × 5.
    expect(liveTotal(container)).toContain('$29')
    const lines = container.querySelector('[data-slot=pricing-lines]') as HTMLElement
    expect(within(lines).getByText('× 2')).toBeTruthy()

    await user.click(screen.getByRole('radio', { name: /Growth/ }))
    expect(liveTotal(container)).toContain('$59')

    await user.click(screen.getByRole('switch', { name: 'AI assistant' }))
    expect(within(lines).getByText('AI assistant')).toBeTruthy()
    expect(liveTotal(container)).toContain('$71')

    await user.click(screen.getByRole('button', { name: 'Increase' }))
    expect(liveTotal(container)).toContain('$76')

    // Off and on again keeps the amount.
    const storage = screen.getByRole('switch', { name: 'Extra storage' })
    await user.click(storage)
    expect(screen.queryByLabelText('Extra storage amount')).toBeNull()
    expect(liveTotal(container)).toContain('$61')
    await user.click(storage)
    expect((screen.getByLabelText('Extra storage amount') as HTMLInputElement).value).toBe('3')

    await user.click(screen.getByRole('radio', { name: /Yearly/ }))
    // 39 + 3 × 4 + 10.
    expect(liveTotal(container)).toContain('$61')
    expect(screen.getByText('$732 billed yearly')).toBeTruthy()

    const data = new FormData(container.querySelector('form') as HTMLFormElement)
    expect(data.get('plan')).toBe('growth')
    expect(data.get('billing')).toBe('yearly')
    expect(data.getAll('addon')).toEqual(['storage', 'ai'])
    expect(data.get('storage-quantity')).toBe('3')
  })
})
