import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { Cta02 } from './cta-02'
import { fittingPlan, Pricing02, type UsagePlan } from './pricing-02'

vi.mock('@/components/ui/confetti', () => ({ confetti: vi.fn() }))
const { confetti } = await import('@/components/ui/confetti')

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

const card = (name: string) =>
  screen.getByRole('heading', { level: 3, name }).closest('li') as HTMLElement

const plans: UsagePlan[] = [
  {
    name: 'Small',
    price: (usage, billing) => (billing === 'yearly' ? usage / 20 : usage / 10),
    limit: 200,
    features: ['A'],
    cta: { label: 'Pick small', href: '/small' },
  },
  {
    name: 'Big',
    price: (usage, billing) => (billing === 'yearly' ? 400 + usage / 100 : 500 + usage / 100),
    features: ['B'],
    cta: { label: 'Pick big', href: '/big' },
    recommended: true,
  },
]

describe('fittingPlan', () => {
  it('picks the first plan whose limit covers the usage', () => {
    expect(fittingPlan(plans, 100)).toBe(0)
    expect(fittingPlan(plans, 200)).toBe(0)
    expect(fittingPlan(plans, 201)).toBe(1)
    expect(fittingPlan(plans.slice(0, 1), 300)).toBe(-1)
  })
})

describe('Pricing02', () => {
  it('prices the default plans for the starting usage and marks the fit', () => {
    render(<Pricing02 />)
    const heading = screen.getByRole('heading', { level: 2 })
    expect(screen.getByRole('region', { name: heading.textContent ?? '' })).toBeTruthy()
    const slider = screen.getByRole('slider', { name: 'Monthly active users' })
    expect(slider.getAttribute('aria-valuetext')).toBe('10,000')
    // 29 + 9 thousands over the included 1,000 at 5 each.
    expect(within(card('Pro')).getByText('$74')).toBeTruthy()
    expect(within(card('Scale')).getByText('$249')).toBeTruthy()
    expect(card('Pro').dataset.fit).toBe('true')
    expect(within(card('Pro')).getByText('Fits your usage')).toBeTruthy()
    expect(within(card('Pro')).getByText('Recommended')).toBeTruthy()
    expect(card('Hobby').dataset.over).toBe('true')
  })

  it('recomputes every price from the plan functions as the usage and billing change', async () => {
    const user = userEvent.setup()
    const spy = vi.spyOn(plans[0] as UsagePlan, 'price')
    render(<Pricing02 plans={plans} usage={{ label: 'Seats', steps: [100, 200, 1000] }} />)
    const slider = screen.getByRole('slider', { name: 'Seats' })
    expect(slider.getAttribute('aria-valuetext')).toBe('200')
    expect(spy).toHaveBeenCalledWith(200, 'monthly')
    expect(within(card('Small')).getByText('$20')).toBeTruthy()
    expect(within(card('Big')).getByText('$502')).toBeTruthy()
    expect(card('Small').dataset.fit).toBe('true')

    slider.focus()
    await user.keyboard('{ArrowRight}')
    expect(slider.getAttribute('aria-valuetext')).toBe('1,000')
    expect(within(card('Small')).getByText('$100')).toBeTruthy()
    expect(within(card('Big')).getByText('$510')).toBeTruthy()
    // Over the small plan's limit, so the fit moves on.
    expect(card('Small').dataset.fit).toBeUndefined()
    expect(card('Big').dataset.fit).toBe('true')
    expect(screen.getByText('Big fits this usage, at $510 a month')).toBeTruthy()

    await user.click(screen.getByRole('switch', { name: 'Yearly' }))
    expect(within(card('Big')).getByText('$410')).toBeTruthy()
    expect(within(card('Big')).getByText('$4,920 billed yearly')).toBeTruthy()
    // (510 - 410) × 12.
    expect(within(card('Big')).getByText('You save $1,200 a year')).toBeTruthy()
    // The biggest saving across plans: small is half price yearly.
    expect(screen.getByText('Save up to 50%')).toBeTruthy()
  })
})

describe('Cta02', () => {
  it('renders the headline once for assistive tech, the form and the badges', () => {
    render(<Cta02 />)
    const heading = screen.getByRole('heading', { level: 2 })
    expect(heading.textContent).toContain('Ship your best work yet')
    expect(screen.getByRole('region', { name: 'Ship your best work yet' })).toBeTruthy()
    expect(screen.getByLabelText('Email address')).toBeTruthy()
    expect(screen.getByText('SOC 2 Type II')).toBeTruthy()
  })

  it('checks the address, then turns into a check with a confetti burst', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()
    render(<Cta02 onSubmit={onSubmit} badges={[]} />)
    await user.click(screen.getByRole('button', { name: /Get started/ }))
    expect(screen.getByRole('alert').textContent).toMatch(/Enter an email/)
    expect(onSubmit).not.toHaveBeenCalled()

    await user.type(screen.getByLabelText('Email address'), ' ada@example.com {Enter}')
    expect(onSubmit).toHaveBeenCalledWith('ada@example.com')
    const success = await screen.findByText(/We sent a link to ada@example.com/)
    expect(document.activeElement).toBe(success.closest('p'))
    expect(confetti).toHaveBeenCalledOnce()
    expect(screen.queryByRole('list')).toBeNull()
  })

  it('shows the error when sending fails', async () => {
    const user = userEvent.setup()
    render(<Cta02 onSubmit={() => Promise.reject(new Error('Try later.'))} />)
    await user.type(screen.getByLabelText('Email address'), 'ada@example.com{Enter}')
    expect((await screen.findByRole('alert')).textContent).toBe('Try later.')
  })
})
