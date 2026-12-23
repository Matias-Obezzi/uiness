import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { Learning01 } from './learning-01'
import { gradeQuestion, Learning02, type QuizQuestion } from './learning-02'
import { Learning03 } from './learning-03'
import { Learning04 } from './learning-04'
import { Learning05 } from './learning-05'

beforeAll(() => {
  window.matchMedia = ((query: string) => ({
    matches: false,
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
  globalThis.IntersectionObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
    takeRecords() {
      return []
    }
  } as unknown as typeof IntersectionObserver
})

afterEach(() => {
  vi.useRealTimers()
})

describe('Learning01', () => {
  it('opens the first lesson not done, and moves between lessons', async () => {
    const user = userEvent.setup()
    render(<Learning01 />)
    expect(screen.getByRole('heading', { level: 2, name: 'Grids and spacing' })).toBeTruthy()
    const content = screen.getByRole('complementary', { name: 'Course content' })
    await user.click(within(content).getByRole('button', { name: /Choosing a type scale/ }))
    expect(screen.getByRole('heading', { level: 2, name: 'Choosing a type scale' })).toBeTruthy()
    expect(
      within(content)
        .getByRole('button', { name: /Choosing a type scale/ })
        .getAttribute('aria-current'),
    ).toBe('true')
    await user.click(screen.getByRole('button', { name: 'Next lesson' }))
    expect(screen.getByRole('heading', { level: 2, name: 'Color with contrast' })).toBeTruthy()
  })

  it('marks a lesson complete and counts it', async () => {
    const user = userEvent.setup()
    const onCompleteChange = vi.fn()
    render(<Learning01 onCompleteChange={onCompleteChange} />)
    expect(screen.getByText('2 of 8 lessons done')).toBeTruthy()
    const mark = screen.getByRole('button', { name: 'Mark complete' })
    await user.click(mark)
    expect(onCompleteChange).toHaveBeenCalledWith('l3', true)
    expect(screen.getByText('3 of 8 lessons done')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Completed' }).getAttribute('aria-pressed')).toBe(
      'true',
    )
    expect(screen.getByRole('button', { name: /Grids and spacing, Completed/ })).toBeTruthy()
  })

  it('adds a note at the playhead, and a chapter moves the playhead', async () => {
    const user = userEvent.setup()
    const onNoteAdd = vi.fn()
    render(<Learning01 defaultNotes={[]} onNoteAdd={onNoteAdd} />)
    const recap = screen.getByRole('button', { name: /^Recap/ })
    await user.click(recap)
    expect(recap.getAttribute('aria-current')).toBe('true')
    await user.type(screen.getByRole('textbox', { name: /Write a note/ }), 'Layout, type, color')
    await user.click(screen.getByRole('button', { name: 'Add note at 0:04' }))
    expect(onNoteAdd).toHaveBeenCalledWith(
      expect.objectContaining({ lessonId: 'l3', time: 4, text: 'Layout, type, color' }),
    )
    expect(screen.getByText('Layout, type, color')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Play from 0:04' })).toBeTruthy()
  })
})

describe('Learning02', () => {
  const single: QuizQuestion = {
    id: 's',
    kind: 'single',
    prompt: '',
    answer: 'b',
  }

  it('grades each kind of question', () => {
    expect(gradeQuestion(single, 'b')).toBe(true)
    expect(gradeQuestion(single, 'a')).toBe(false)
    expect(gradeQuestion(single, undefined)).toBe(false)
    const multiple = { ...single, kind: 'multiple' as const, answer: ['a', 'c'] }
    expect(gradeQuestion(multiple, ['c', 'a'])).toBe(true)
    expect(gradeQuestion(multiple, ['a'])).toBe(false)
    const text = { ...single, kind: 'text' as const, answer: ['line height'] }
    expect(gradeQuestion(text, '  Line   Height ')).toBe(true)
    const order = { ...single, kind: 'order' as const, answer: ['a', 'b'] }
    expect(gradeQuestion(order, ['a', 'b'])).toBe(true)
    expect(gradeQuestion(order, ['b', 'a'])).toBe(false)
  })

  it('takes the quiz one question at a time, reviews, hands in and explains', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()
    render(<Learning02 timeLimit={0} onSubmit={onSubmit} />)
    await user.click(screen.getByRole('radio', { name: '24px' }))
    await user.click(screen.getByRole('button', { name: 'Flag for review' }))
    expect(screen.getByRole('button', { name: 'Question 1, answered, flagged' })).toBeTruthy()
    await user.click(screen.getByRole('button', { name: /^Next/ }))
    await waitFor(() =>
      expect(document.activeElement?.textContent).toContain('Which pairs pass WCAG AA'),
    )
    await user.click(screen.getByRole('checkbox', { name: 'Black on white' }))
    await user.click(screen.getByRole('checkbox', { name: 'White on dark blue' }))
    await user.click(screen.getByRole('button', { name: /^Next/ }))
    await user.type(screen.getByRole('textbox', { name: 'Your answer' }), 'Leading')
    await user.click(screen.getByRole('button', { name: /^Next/ }))
    // The order question is left as it starts, which is wrong.
    await user.click(screen.getByRole('button', { name: /^Next/ }))
    await user.click(screen.getByRole('radio', { name: 'Color' }))
    await user.click(screen.getByRole('button', { name: 'Review answers' }))
    expect(screen.getByText('0 not answered, 1 flagged. Pick one to go back to it.')).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Hand in' }))
    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ correct: 4, total: 5, score: 80, passed: true }),
    )
    const heading = screen.getByRole('heading', { name: 'Your results: Passed' })
    await waitFor(() => expect(document.activeElement).toBe(heading))
    expect(screen.getByText('4 of 5 right')).toBeTruthy()
    expect(screen.getByText('Layout → Type → Color')).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Take it again' }))
    expect(screen.getByRole('radio', { name: '24px' }).getAttribute('aria-checked')).toBe('false')
  })

  it('hands in by itself when time is up', () => {
    vi.useFakeTimers()
    const onSubmit = vi.fn()
    render(<Learning02 timeLimit={2} onSubmit={onSubmit} />)
    expect(screen.getByRole('timer', { name: '0:02 left' })).toBeTruthy()
    act(() => vi.advanceTimersByTime(1000))
    act(() => vi.advanceTimersByTime(1000))
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ correct: 0, passed: false }))
    expect(screen.getByRole('heading', { name: 'Your results: Not passed yet' })).toBeTruthy()
  })

  it('shows every question on one page', async () => {
    const user = userEvent.setup()
    render(<Learning02 timeLimit={0} />)
    await user.click(screen.getByRole('radio', { name: 'All questions' }))
    expect(screen.getAllByRole('group')).toHaveLength(5)
  })
})

describe('Learning03', () => {
  it('resumes the course in progress and filters the courses', async () => {
    const user = userEvent.setup()
    const onResume = vi.fn()
    render(<Learning03 onResume={onResume} />)
    expect(screen.getByRole('heading', { name: 'Welcome back, Sam' })).toBeTruthy()
    expect(screen.getByText('Wednesday: studied')).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Resume' }))
    expect(onResume).toHaveBeenCalledWith('ui')
    expect(screen.queryByRole('button', { name: 'Open: Typography that reads' })).toBeNull()
    await user.click(screen.getByRole('radio', { name: 'Completed' }))
    expect(screen.getByRole('button', { name: 'Open: Typography that reads' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Open: Motion for product teams' })).toBeNull()
  })
})

describe('Learning04', () => {
  it('enrolls, saves to the wishlist and opens all sections', async () => {
    const user = userEvent.setup()
    const onEnroll = vi.fn()
    const onWishlist = vi.fn()
    render(<Learning04 onEnroll={onEnroll} onWishlist={onWishlist} />)
    expect(screen.getByText('$49')).toBeTruthy()
    expect(screen.getByText('62% off')).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Save to wishlist' }))
    expect(onWishlist).toHaveBeenCalledWith(true)
    await user.click(screen.getByRole('button', { name: 'Expand all' }))
    expect(screen.getByRole('button', { name: /Shipping/ }).getAttribute('aria-expanded')).toBe(
      'true',
    )
    await user.click(screen.getByRole('button', { name: 'Enroll now' }))
    expect(onEnroll).toHaveBeenCalled()
    expect(screen.getByRole('status').textContent).toContain("You're enrolled.")
  })

  it('previews a free lesson in a dialog', async () => {
    const user = userEvent.setup()
    render(<Learning04 />)
    await user.click(screen.getByRole('button', { name: 'Preview: Welcome to the course' }))
    expect(
      within(screen.getByRole('dialog')).getByRole('heading', { name: 'Welcome to the course' }),
    ).toBeTruthy()
  })
})

describe('Learning05', () => {
  it('shows the certificate with a QR code that verifies it', () => {
    render(<Learning05 />)
    expect(screen.getByRole('article', { name: 'Certificate of completion' })).toBeTruthy()
    expect(screen.getByText('Sam Rivera')).toBeTruthy()
    expect(screen.getByRole('img', { name: 'Scan to verify this certificate' })).toBeTruthy()
    expect(
      screen
        .getByRole('link', { name: 'example.com/verify/NFA-UX-2026-48213' })
        .getAttribute('href'),
    ).toBe('https://example.com/verify/NFA-UX-2026-48213')
  })

  it('copies the verify link, prints, and tells about a badge', async () => {
    const user = userEvent.setup()
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
    const print = vi.spyOn(window, 'print').mockImplementation(() => {})
    render(<Learning05 />)
    fireEvent.click(screen.getByRole('button', { name: 'Copy verify link' }))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Link copied' })).toBeTruthy())
    expect(writeText).toHaveBeenCalledWith('https://example.com/verify/NFA-UX-2026-48213')
    await user.click(screen.getByRole('button', { name: 'Print' }))
    expect(print).toHaveBeenCalled()
    const owl = screen.getByRole('button', { name: /Night owl, Locked/ })
    await user.click(owl)
    expect(owl.getAttribute('aria-pressed')).toBe('true')
    expect(screen.getByText('60% of the way there')).toBeTruthy()
    print.mockRestore()
  })
})
