import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { EmojiPicker, emojiCategories, withSkinTone } from './emoji-picker'

afterEach(() => {
  localStorage.clear()
})

describe('withSkinTone', () => {
  it('puts the tone after the first code point and drops the variation selector', () => {
    expect(withSkinTone('👍', 0)).toBe('👍')
    expect(withSkinTone('👍', 3)).toBe('👍\u{1F3FD}')
    expect(withSkinTone('✌️', 1)).toBe('✌\u{1F3FB}')
    expect(withSkinTone('🧑‍💻', 5)).toBe('🧑\u{1F3FF}‍💻')
  })
})

describe('emojiCategories', () => {
  it('has every emoji once, with a name', () => {
    const all = emojiCategories.flatMap((c) => c.emojis)
    expect(new Set(all.map((e) => e.emoji)).size).toBe(all.length)
    expect(all.every((e) => e.name && !e.emoji.includes(' '))).toBe(true)
    expect(all.length).toBeGreaterThan(300)
  })
})

describe('EmojiPicker', () => {
  it('picks with a click, applies the skin tone and remembers it as recent', async () => {
    const onEmojiSelect = vi.fn()
    localStorage.setItem('uiness-emoji', JSON.stringify({ recent: [], tone: 2 }))
    render(<EmojiPicker onEmojiSelect={onEmojiSelect} />)
    await userEvent.click(screen.getByRole('tab', { name: 'People' }))
    await userEvent.click(screen.getByRole('gridcell', { name: 'thumbs up' }))
    expect(onEmojiSelect).toHaveBeenCalledWith(
      '👍\u{1F3FC}',
      expect.objectContaining({ emoji: '👍' }),
    )
    expect(JSON.parse(localStorage.getItem('uiness-emoji') ?? '{}').recent).toEqual(['👍'])
    expect(screen.getByRole('tab', { name: 'Recently used' })).toBeTruthy()
    // The tab that was open stays open.
    expect(screen.getByRole('tab', { name: 'People' }).getAttribute('aria-selected')).toBe('true')
  })

  it('searches names and keywords, and Enter picks the first result', async () => {
    const onEmojiSelect = vi.fn()
    render(<EmojiPicker onEmojiSelect={onEmojiSelect} />)
    await userEvent.type(screen.getByRole('searchbox'), 'pizza{Enter}')
    expect(screen.getByRole('grid', { name: 'Search results' })).toBeTruthy()
    expect(onEmojiSelect).toHaveBeenCalledWith('🍕', expect.anything())
    await userEvent.clear(screen.getByRole('searchbox'))
    await userEvent.type(screen.getByRole('searchbox'), 'zzzzqq')
    expect(screen.getByRole('status').textContent).toBe('No emoji found')
  })

  it('moves through the grid with the arrow keys, one cell in the tab order', async () => {
    render(<EmojiPicker />)
    const cells = screen.getAllByRole('gridcell')
    expect(cells.filter((c) => c.tabIndex === 0)).toEqual([cells[0]])
    cells[0]?.focus()
    await userEvent.keyboard('{ArrowRight}{ArrowDown}')
    expect(document.activeElement).toBe(cells[9])
    expect(cells[9]?.tabIndex).toBe(0)
    await userEvent.keyboard('{End}')
    expect(document.activeElement).toBe(cells[15])
    await userEvent.keyboard('{ArrowUp}{ArrowUp}')
    expect(document.activeElement).toBe(screen.getByRole('searchbox'))
  })

  it('sends typing in the grid to the search', () => {
    render(<EmojiPicker />)
    const [cell] = screen.getAllByRole('gridcell') as [HTMLElement]
    cell.focus()
    fireEvent.keyDown(cell, { key: 'c' })
    expect(document.activeElement).toBe(screen.getByRole('searchbox'))
  })

  it('translates category names', () => {
    render(<EmojiPicker labels={{ food: 'Comida' }} />)
    expect(screen.getByRole('tab', { name: 'Comida' })).toBeTruthy()
  })
})
