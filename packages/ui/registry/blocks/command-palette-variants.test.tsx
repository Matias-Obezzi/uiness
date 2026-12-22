import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { CommandPalette02, looksLikeQuestion } from './command-palette-02'
import { CommandPalette03 } from './command-palette-03'
import { CommandPalette04, calculate } from './command-palette-04'
import { CommandPalette05, slashToken } from './command-palette-05'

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
  Element.prototype.scrollIntoView ??= () => {}
})

const options = () => screen.getAllByRole('option').filter((o) => !o.hidden)

describe('CommandPalette02', () => {
  it('tells questions from commands', () => {
    expect(looksLikeQuestion('How do I export?')).toBe(true)
    expect(looksLikeQuestion('billing?')).toBe(true)
    expect(looksLikeQuestion('billing')).toBe(false)
  })

  it('puts Ask AI first for a question and streams the answer, Escape goes back', async () => {
    const user = userEvent.setup()
    async function* ask(question: string) {
      yield `You asked **${question}**. `
      yield 'Done.'
    }
    render(<CommandPalette02 ask={ask} />)
    const input = screen.getByRole('combobox')
    await user.type(input, 'how do I invite people')
    expect(options()[0]?.textContent).toContain('Ask AI')
    await user.keyboard('{Tab}')
    await waitFor(() => expect(screen.getByText('Done.', { exact: false })).toBeTruthy())
    expect(screen.getByText('Answer ready.')).toBeTruthy()
    expect(screen.queryByRole('listbox')).toBeNull()
    await user.keyboard('{Escape}')
    expect((screen.getByRole('combobox') as HTMLInputElement).value).toBe('how do I invite people')
  })

  it('runs a command', async () => {
    const user = userEvent.setup()
    const onRun = vi.fn()
    render(<CommandPalette02 onRun={onRun} />)
    await user.type(screen.getByRole('combobox'), 'billing{Enter}')
    expect(onRun).toHaveBeenCalledWith(expect.objectContaining({ id: 'billing' }))
    expect(screen.getByText('Ran “Billing”')).toBeTruthy()
  })
})

describe('CommandPalette03', () => {
  it('filters by tab, with Tab to switch and counts per kind', async () => {
    const user = userEvent.setup()
    render(<CommandPalette03 defaultOpen />)
    const input = screen.getByRole('combobox')
    await user.type(input, 'launch')
    expect(options().map((o) => o.textContent)).toEqual([
      expect.stringContaining('Priya Raman'),
      expect.stringContaining('Launch metrics'),
    ])
    await user.click(screen.getByRole('button', { name: /Files/ }))
    expect(screen.getByRole('button', { name: /Files/ }).getAttribute('aria-pressed')).toBe('true')
    expect(options()).toHaveLength(1)
    await user.click(input)
    await user.keyboard('{Tab}')
    expect(screen.getByRole('button', { name: /Actions/ }).getAttribute('aria-pressed')).toBe(
      'true',
    )
    expect(screen.getByText(/Nothing found/)).toBeTruthy()
  })

  it('offers recent searches, previews the active result and remembers the search', async () => {
    const user = userEvent.setup()
    const onRun = vi.fn()
    render(<CommandPalette03 defaultOpen defaultRecent={['jonas']} onRun={onRun} />)
    const input = screen.getByRole('combobox')
    expect(options()[0]?.textContent).toBe('jonas')
    await user.keyboard('{Enter}')
    expect((input as HTMLInputElement).value).toBe('jonas')
    const active = options().find((o) => o.getAttribute('aria-selected') === 'true')
    expect(input.getAttribute('aria-activedescendant')).toBe(active?.id)
    expect(screen.getByText('jonas@acme.co')).toBeTruthy()
    await user.keyboard('{Enter}')
    expect(onRun).toHaveBeenCalledWith(expect.objectContaining({ id: 'jonas' }))
    expect(screen.getByText('Opened “Jonas Weber”')).toBeTruthy()
  })
})

describe('CommandPalette04', () => {
  it('calculates without eval', () => {
    expect(calculate('12 * 7')).toBe(84)
    expect(calculate('(1 + 2) × 3 ÷ 2')).toBe(4.5)
    expect(calculate('-2^2')).toBe(-4)
    expect(calculate('0.1 + 0.2')).toBe(0.3)
    expect(calculate('42')).toBeNull()
    expect(calculate('-5')).toBeNull()
    expect(calculate('1 / 0')).toBeNull()
    expect(calculate('2 + (3')).toBeNull()
    expect(calculate('alert(1)')).toBeNull()
  })

  it('answers a sum on top and copies it with Enter', async () => {
    const user = userEvent.setup()
    const writeText = vi.fn(() => Promise.resolve())
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
    render(<CommandPalette04 />)
    await user.type(screen.getByRole('combobox'), '12*7')
    expect(options()[0]?.textContent).toContain('84')
    await user.keyboard('{Enter}')
    expect(writeText).toHaveBeenCalledWith('84')
    expect(screen.getByText('Copied 84')).toBeTruthy()
  })

  it('opens apps from the list', async () => {
    const user = userEvent.setup()
    const onRun = vi.fn()
    render(<CommandPalette04 onRun={onRun} />)
    await user.type(screen.getByRole('combobox'), 'music{Enter}')
    expect(onRun).toHaveBeenCalledWith(expect.objectContaining({ id: 'music' }))
  })
})

describe('CommandPalette05', () => {
  it('finds the slash being typed', () => {
    expect(slashToken('/he', 3)).toEqual({ start: 0, query: 'he' })
    expect(slashToken('a /', 3)).toEqual({ start: 2, query: '' })
    expect(slashToken('a/b', 3)).toBeNull()
    expect(slashToken('/he llo', 7)).toBeNull()
  })

  it('opens at a slash, filters, and inserts with Enter', async () => {
    const user = userEvent.setup()
    const onValueChange = vi.fn()
    render(<CommandPalette05 defaultValue="" onValueChange={onValueChange} />)
    const editor = screen.getByRole('textbox', { name: 'Note' })
    await user.type(editor, '/')
    const menu = screen.getByRole('listbox', { name: 'Commands' })
    expect(within(menu).getAllByRole('option').length).toBeGreaterThan(5)
    await user.type(editor, 'h2')
    expect(editor.getAttribute('aria-activedescendant')).toBe(
      within(menu).getAllByRole('option')[0]?.id,
    )
    await user.keyboard('{Enter}')
    expect((editor as HTMLTextAreaElement).value).toBe('## ')
    expect(onValueChange).toHaveBeenLastCalledWith('## ')
    expect(screen.queryByRole('listbox')).toBeNull()
  })

  it('puts blocks on their own line and leaves the slash on Escape', async () => {
    const user = userEvent.setup()
    render(<CommandPalette05 defaultValue="" />)
    const editor = screen.getByRole('textbox', { name: 'Note' }) as HTMLTextAreaElement
    await user.type(editor, 'Hi /quote')
    await user.keyboard('{Enter}')
    expect(editor.value).toBe('Hi \n> ')
    await user.type(editor, 'a /')
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('listbox')).toBeNull()
    await user.keyboard('{Enter}')
    expect(editor.value).toBe('Hi \n> a /\n')
  })
})
