import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { Waitlist02 } from './waitlist-02'
import { Waitlist03 } from './waitlist-03'
import { Waitlist04 } from './waitlist-04'
import { Waitlist05 } from './waitlist-05'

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
})

afterEach(() => {
  reduce = false
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('Waitlist02', () => {
  it('names the product once and checks the address before joining', async () => {
    const user = userEvent.setup()
    const onJoin = vi.fn()
    render(<Waitlist02 onJoin={onJoin} />)
    const heading = screen.getByRole('heading', { level: 2 })
    expect(screen.getByRole('region', { name: heading.textContent ?? '' })).toBeTruthy()
    // The flying letters are hidden; screen readers get the name once.
    expect(screen.getByText('Halo').className).toContain('sr-only')

    const field = screen.getByLabelText('Email address')
    await user.type(field, 'nope{Enter}')
    expect(screen.getByRole('alert').textContent).toMatch(/Enter an email address/)
    expect(field.getAttribute('aria-invalid')).toBe('true')
    expect(onJoin).not.toHaveBeenCalled()

    await user.clear(field)
    await user.type(field, ' ada@example.com {Enter}')
    expect(onJoin).toHaveBeenCalledWith('ada@example.com')
    const joined = await screen.findByText('You’re on the list')
    expect(document.activeElement).toBe(joined)
    expect(screen.getByText(/write to ada@example.com/)).toBeTruthy()
  })

  it('shows the error onJoin throws, with reduced motion too', async () => {
    reduce = true
    const user = userEvent.setup()
    render(<Waitlist02 onJoin={() => Promise.reject(new Error('List is closed.'))} />)
    expect(screen.getByLabelText('Email address')).toBeTruthy()
    await user.type(screen.getByLabelText('Email address'), 'ada@example.com{Enter}')
    expect((await screen.findByRole('alert')).textContent).toBe('List is closed.')
  })
})

describe('Waitlist03', () => {
  it('clears a wrong code with an error and unlocks with the right one', async () => {
    const user = userEvent.setup()
    const onRedeem = vi.fn(async (code: string) => {
      if (code !== 'OPEN42') throw new Error()
    })
    render(<Waitlist03 onRedeem={onRedeem} continueHref="/signup" />)
    const field = screen.getByLabelText('Invite code') as HTMLInputElement
    await user.type(field, 'abc123')
    expect(onRedeem).toHaveBeenCalledWith('ABC123')
    expect((await screen.findByRole('alert')).textContent).toMatch(/doesn’t open anything/)
    const fresh = screen.getByLabelText('Invite code') as HTMLInputElement
    expect(fresh.value).toBe('')
    expect(document.activeElement).toBe(fresh)

    await user.type(fresh, 'open42')
    const heading = await screen.findByRole('heading', { name: 'You’re in' })
    expect(document.activeElement).toBe(heading)
    expect(screen.getByRole('link', { name: /Create your account/ }).getAttribute('href')).toBe(
      '/signup',
    )
    expect(screen.queryByRole('button', { name: /Join the waitlist instead/ })).toBeNull()
  })

  it('swaps to the waitlist and back, moving focus', async () => {
    const user = userEvent.setup()
    const onJoin = vi.fn()
    render(<Waitlist03 onJoin={onJoin} />)
    await user.click(screen.getByRole('button', { name: /Join the waitlist instead/ }))
    expect(document.activeElement).toBe(screen.getByLabelText('Email address'))
    await user.click(screen.getByRole('button', { name: /I have a code/ }))
    expect(document.activeElement).toBe(screen.getByLabelText('Invite code'))

    await user.click(screen.getByRole('button', { name: /Join the waitlist instead/ }))
    await user.type(screen.getByLabelText('Email address'), 'bad{Enter}')
    expect(screen.getByRole('alert').textContent).toMatch(/Enter an email address/)
    expect(onJoin).not.toHaveBeenCalled()
    await user.clear(screen.getByLabelText('Email address'))
    await user.type(screen.getByLabelText('Email address'), 'ada@example.com{Enter}')
    expect(onJoin).toHaveBeenCalledWith('ada@example.com')
    expect(await screen.findByRole('heading', { name: 'You’re on the list' })).toBeTruthy()
  })
})

describe('Waitlist04', () => {
  const entries = [
    { name: 'Ana', referrals: 19 },
    { name: 'Ben', referrals: 30 },
    { name: 'Cy', referrals: 20 },
  ]
  const names = () =>
    within(screen.getByRole('list', { name: 'Top referrers' }))
      .getAllByRole('listitem')
      .map((li) => li.querySelector('p')?.firstChild?.textContent)

  it('ranks the board and lets it move while live', () => {
    vi.useFakeTimers()
    // Every 2.5 seconds the first entry, Ana, gains one referral.
    vi.spyOn(Math, 'random').mockReturnValue(0)
    const { rerender } = render(<Waitlist04 entries={entries} spots={2} />)
    expect(names()).toEqual(['Ben', 'Cy', 'Ana'])
    expect(screen.getByText(/top 2 get in/)).toBeTruthy()
    act(() => vi.advanceTimersByTime(5000))
    expect(names()).toEqual(['Ben', 'Ana', 'Cy'])
    rerender(<Waitlist04 entries={entries} spots={2} live={false} />)
    act(() => vi.advanceTimersByTime(60_000))
    expect(names()).toEqual(['Ben', 'Ana', 'Cy'])
  })

  it('puts the reader on the board with their place and what it takes to cross the line', async () => {
    const user = userEvent.setup()
    const onJoin = vi.fn()
    const { rerender } = render(
      <Waitlist04
        entries={entries}
        spots={2}
        live={false}
        onJoin={onJoin}
        referralUrl={(email) => `https://relay.test/${email}`}
      />,
    )
    await user.type(screen.getByLabelText('Email address'), 'x{Enter}')
    expect(screen.getByRole('alert')).toBeTruthy()
    await user.clear(screen.getByLabelText('Email address'))
    await user.type(screen.getByLabelText('Email address'), 'ada@example.com{Enter}')
    expect(onJoin).toHaveBeenCalledWith('ada@example.com')
    const rank = await screen.findByText('You’re #4 on the board')
    expect(document.activeElement).toBe(rank)
    expect(screen.getByText('21 more referrals to cross the line')).toBeTruthy()
    expect(names()).toEqual(['Ben', 'Cy', 'Ana', 'You'])
    expect((screen.getByLabelText('Your referral link') as HTMLInputElement).value).toBe(
      'https://relay.test/ada@example.com',
    )

    rerender(<Waitlist04 entries={entries} spots={2} live={false} onJoin={onJoin} invited={25} />)
    expect(screen.getByText('You’re #2 on the board')).toBeTruthy()
    expect(screen.getByText(/above the line/)).toBeTruthy()
    expect(names()).toEqual(['Ben', 'You', 'Cy', 'Ana'])
  })
})

describe('Waitlist05', () => {
  it('takes the address, then the questions, then shows the review', async () => {
    const user = userEvent.setup()
    const onApply = vi.fn()
    render(<Waitlist05 onApply={onApply} />)
    const field = screen.getByLabelText('Work email')
    await user.type(field, 'nope{Enter}')
    expect(screen.getByRole('alert').textContent).toMatch(/Enter an email address/)

    await user.clear(field)
    await user.type(field, 'ada@acme.com{Enter}')
    expect(screen.getByText('Question 1 of 4')).toBeTruthy()
    // The block moves focus a frame later, once the questions have registered.
    await waitFor(() =>
      expect(document.activeElement).toBe(screen.getByRole('radio', { name: /Engineering/ })),
    )
    // Required: Next stays put until answered.
    await user.click(screen.getByRole('button', { name: 'Next' }))
    expect(screen.getByText('Please answer this question.')).toBeTruthy()
    await user.click(screen.getByRole('radio', { name: /Design/ }))
    await user.click(screen.getByRole('button', { name: 'Next' }))

    // Going back to the address keeps the answers.
    await user.click(screen.getByRole('button', { name: /Change/ }))
    expect(document.activeElement).toBe(screen.getByLabelText('Work email'))
    await user.click(screen.getByRole('button', { name: /Start application/ }))
    expect(screen.getByText('Question 2 of 4')).toBeTruthy()

    await user.click(screen.getByRole('radio', { name: /2 to 10/ }))
    await user.click(screen.getByRole('button', { name: 'Next' }))
    await user.click(screen.getByRole('checkbox', { name: /Dashboards/ }))
    await user.click(screen.getByRole('checkbox', { name: /Automations/ }))
    await user.click(screen.getByRole('button', { name: 'Next' }))
    await user.type(screen.getByLabelText('What would you build first?'), ' A status page ')
    await user.click(screen.getByRole('button', { name: 'Send application' }))

    expect(onApply).toHaveBeenCalledWith({
      email: 'ada@acme.com',
      role: 'Design',
      teamSize: '2 to 10',
      useCases: ['Dashboards', 'Automations'],
      firstProject: 'A status page',
    })
    const heading = await screen.findByRole('heading', { name: 'You’re in review' })
    expect(document.activeElement).toBe(heading)
    expect(screen.getByText(/reply to ada@acme.com/)).toBeTruthy()
    expect(screen.getByText('Design · 2 to 10')).toBeTruthy()
  })

  it('shows the error onApply throws and stays on the questions', async () => {
    const user = userEvent.setup()
    render(<Waitlist05 onApply={() => Promise.reject(new Error('Applications are paused.'))} />)
    await user.type(screen.getByLabelText('Work email'), 'ada@acme.com{Enter}')
    await user.click(screen.getByRole('radio', { name: /Founder/ }))
    await user.click(screen.getByRole('button', { name: 'Next' }))
    await user.click(screen.getByRole('radio', { name: /Just me/ }))
    await user.click(screen.getByRole('button', { name: 'Next' }))
    await user.click(screen.getByRole('checkbox', { name: /Internal tools/ }))
    await user.click(screen.getByRole('button', { name: 'Next' }))
    await user.click(screen.getByRole('button', { name: 'Send application' }))
    expect((await screen.findByRole('alert')).textContent).toBe('Applications are paused.')
    expect(screen.queryByRole('heading', { name: 'You’re in review' })).toBeNull()
  })
})
