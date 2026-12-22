import { act, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { Careers02 } from './careers-02'
import { Careers03 } from './careers-03'
import { Careers04 } from './careers-04'
import { Careers05 } from './careers-05'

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
  // Radix Slider measures itself.
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver
})
afterEach(() => {
  reduce = false
  vi.restoreAllMocks()
})

describe('Careers02', () => {
  it('shows the role, the pay range in the card and moves the estimate with experience', () => {
    const { container } = render(<Careers02 locale="en-US" />)
    expect(screen.getByRole('heading', { level: 2, name: 'Senior Product Engineer' })).toBeTruthy()
    expect(screen.getByText('€95,000 – €135,000')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Apply now' }).getAttribute('href')).toMatch(/^#/)
    // Default 7 years in a 3–10 band: 4/7 of the way up, rounded to the thousand.
    expect(screen.getByText(/With 7 years, offers usually start near €118,000/)).toBeTruthy()
    const thumb = screen.getByRole('slider', { name: 'Your years of experience' })
    fireEvent.keyDown(thumb, { key: 'End' })
    expect(screen.getByText(/With 15 years, offers usually start near €135,000/)).toBeTruthy()
    fireEvent.keyDown(thumb, { key: 'Home' })
    expect(screen.getByText(/With 0 years, offers usually start near €95,000/)).toBeTruthy()
    const marker = container.querySelector<HTMLElement>('[data-slot=careers-salary-marker]')
    expect(marker?.style.left).toBe(`${(1 / 6) * 100}%`)
  })

  it('checks each step, reviews, edits and sends the application', async () => {
    const user = userEvent.setup()
    const onApply = vi.fn()
    render(<Careers02 onApply={onApply} />)
    const form = screen.getByRole('form', { name: /Senior Product Engineer/ })
    const next = () => user.click(within(form).getByRole('button', { name: 'Continue' }))

    await next()
    expect(within(form).getAllByText('This field is required.')).toHaveLength(2)
    expect(document.activeElement).toBe(within(form).getByLabelText('Full name'))
    await user.type(within(form).getByLabelText('Full name'), 'Ada Lovelace')
    await user.type(within(form).getByLabelText('Email'), 'ada@math.org')
    await user.type(within(form).getByLabelText(/Links/), 'nope')
    await next()
    expect(within(form).getByText(/start with https/)).toBeTruthy()
    await user.clear(within(form).getByLabelText(/Links/))
    await next()

    expect(document.activeElement).toBe(within(form).getByRole('heading', { name: 'Resume' }))
    await next()
    expect(within(form).getByText('This field is required.')).toBeTruthy()
    const resume = new File(['cv'], 'ada.pdf', { type: 'application/pdf' })
    const input = form.querySelector<HTMLInputElement>('[data-slot=dropzone-input]')
    if (!input) throw new Error('no file input')
    await user.upload(input, resume)
    expect(within(form).getByText('ada.pdf')).toBeTruthy()
    await next()

    await next()
    expect(within(form).getByText('This field is required.')).toBeTruthy()
    await user.type(within(form).getByLabelText(/first 90 days/), 'A faster editor.')
    await next()

    const review = within(form).getByRole('heading', { name: 'Review' })
    expect(review).toBeTruthy()
    expect(within(form).getByText('ada@math.org')).toBeTruthy()
    await user.click(within(form).getByRole('button', { name: 'Edit: Email' }))
    expect(within(form).getByLabelText<HTMLInputElement>('Email').value).toBe('ada@math.org')
    await next()
    await next()
    await next()
    await user.click(within(form).getByRole('button', { name: 'Send application' }))
    expect(onApply).toHaveBeenCalledWith({
      name: 'Ada Lovelace',
      email: 'ada@math.org',
      links: [],
      resume,
      answers: ['A faster editor.'],
    })
    expect(await screen.findByText('Application sent')).toBeTruthy()
  })

  it('shows the error from onApply and stays on the review', async () => {
    const user = userEvent.setup()
    const onApply = vi.fn().mockRejectedValue(new Error('Server is down'))
    render(<Careers02 onApply={onApply} questions={[]} salary={null} />)
    expect(screen.queryByText(/a year/)).toBeNull()
    const form = screen.getByRole('form')
    await user.type(within(form).getByLabelText('Full name'), 'Ada')
    await user.type(within(form).getByLabelText('Email'), 'ada@math.org')
    await user.click(within(form).getByRole('button', { name: 'Continue' }))
    const input = form.querySelector<HTMLInputElement>('[data-slot=dropzone-input]')
    if (!input) throw new Error('no file input')
    await user.upload(input, new File(['cv'], 'ada.pdf', { type: 'application/pdf' }))
    await user.click(within(form).getByRole('button', { name: 'Continue' }))
    expect(within(form).getByRole('heading', { name: 'Review' })).toBeTruthy()
    await user.click(within(form).getByRole('button', { name: 'Send application' }))
    expect((await within(form).findByRole('alert')).textContent).toBe('Server is down')
  })
})

describe('Careers03', () => {
  it('steps through the stages as tabs, filling the line', async () => {
    const user = userEvent.setup()
    const { container } = render(<Careers03 />)
    const list = screen.getByRole('tablist', { name: 'Hiring stages' })
    const tabs = within(list).getAllByRole('tab')
    expect(tabs).toHaveLength(5)
    expect(screen.getByRole('tabpanel').textContent).toContain('Stage 1 of 5')
    const fill = () =>
      container
        .querySelector<HTMLElement>('[data-slot=careers-process-fill]')
        ?.style.getPropertyValue('--fill')
    expect(fill()).toBe('0%')

    await user.click(tabs[2] as HTMLElement)
    expect(screen.getByRole('tabpanel').textContent).toContain('3 hours, paid')
    expect(fill()).toBe('50%')

    await user.keyboard('{ArrowRight}')
    expect(tabs[3]?.getAttribute('aria-selected')).toBe('true')

    await user.click(screen.getByRole('button', { name: 'Next stage' }))
    expect(screen.getByRole('tabpanel').textContent).toContain('Stage 5 of 5')
    expect((screen.getByRole('button', { name: 'Next stage' }) as HTMLButtonElement).disabled).toBe(
      true,
    )
    expect(fill()).toBe('100%')
  })

  it('hides the promises and link when given none', () => {
    render(<Careers03 promises={[]} cta={null} />)
    expect(screen.queryByText(/within five days/)).toBeNull()
    expect(screen.queryByRole('link')).toBeNull()
  })
})

describe('Careers04', () => {
  it('lists the values and turns a benefit card over', async () => {
    const user = userEvent.setup()
    const { container } = render(<Careers04 />)
    expect(screen.getByRole('heading', { name: 'Write it down' })).toBeTruthy()
    const card = container.querySelector<HTMLElement>('[data-slot=flip-card]')
    if (!card) throw new Error('no card')
    expect(card.getAttribute('aria-pressed')).toBe('false')
    card.focus()
    await user.keyboard('{Enter}')
    expect(card.getAttribute('aria-pressed')).toBe('true')
    expect(card.querySelector('[data-slot=flip-card-back]')?.hasAttribute('aria-hidden')).toBe(
      false,
    )
  })

  it('filters the benefits by category', async () => {
    const user = userEvent.setup()
    render(<Careers04 values={[]} />)
    expect(screen.getByText('8 benefits')).toBeTruthy()
    const group = screen.getByRole('group', { name: 'Category' })
    await user.click(within(group).getByRole('button', { name: 'Money' }))
    expect(screen.getByText('2 benefits')).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Open salaries' })).toBeTruthy()
    expect(screen.queryByRole('heading', { name: '30 days off' })).toBeNull()
    expect(within(group).getByRole('button', { name: 'Money' }).getAttribute('aria-pressed')).toBe(
      'true',
    )
  })
})

describe('Careers05', () => {
  it('plays the video on mount and pauses it from the button', async () => {
    const play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(function (
      this: HTMLMediaElement,
    ) {
      this.dispatchEvent(new Event('play'))
      return Promise.resolve()
    })
    const pause = vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(function (
      this: HTMLMediaElement,
    ) {
      this.dispatchEvent(new Event('pause'))
    })
    vi.spyOn(HTMLMediaElement.prototype, 'paused', 'get').mockReturnValue(false)
    render(<Careers05 />)
    expect(play).toHaveBeenCalledTimes(1)
    const button = await screen.findByRole('button', { name: 'Pause the video' })
    await act(async () => button.click())
    expect(pause).toHaveBeenCalled()
    expect(screen.getByRole('button', { name: 'Play the video' })).toBeTruthy()
  })

  it('waits on the poster with reduced motion', () => {
    reduce = true
    const play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue()
    render(<Careers05 />)
    expect(play).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: 'Play the video' })).toBeTruthy()
  })

  it('picks a story by face and shows the photo masonry', async () => {
    const user = userEvent.setup()
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue()
    render(<Careers05 video={null} stats={[]} />)
    expect(screen.queryByRole('button', { name: /video/ })).toBeNull()
    const people = screen.getByRole('tablist', { name: 'Team members' })
    expect(screen.getByRole('tabpanel').textContent).toContain('Ana Ribeiro')
    await user.click(within(people).getByRole('tab', { name: 'Lena Fischer' }))
    expect(screen.getByRole('tabpanel').textContent).toContain('five months off')
    expect(screen.getByRole('heading', { name: 'A few of our days' })).toBeTruthy()
    expect(screen.getByText('The yearly hike')).toBeTruthy()
  })
})
