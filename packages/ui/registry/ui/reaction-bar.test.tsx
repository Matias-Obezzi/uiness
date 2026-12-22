import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ReactionBar, type ReactionUser } from './reaction-bar'

afterEach(() => {
  localStorage.clear()
})

const users: ReactionUser[] = [
  { id: 'me', name: 'Matias' },
  { id: 'ada', name: 'Ada' },
  { id: 'grace', name: 'Grace' },
]

const reactions = [
  { emoji: '👍', userIds: ['ada', 'me'] },
  { emoji: '🎉', userIds: ['grace'] },
  { emoji: '👀', userIds: [] },
]

describe('ReactionBar', () => {
  it('shows a pressed pill for the viewer’s reactions and hides empty ones', () => {
    render(<ReactionBar reactions={reactions} currentUserId="me" users={users} />)
    const pills = screen.getAllByRole('button')
    expect(pills.map((p) => p.getAttribute('aria-label'))).toEqual(['👍 2', '🎉 1'])
    expect(pills[0]?.getAttribute('aria-pressed')).toBe('true')
    expect(pills[1]?.getAttribute('aria-pressed')).toBe('false')
    // Without onToggle there is nothing to add or press.
    expect(pills[0]?.getAttribute('aria-disabled')).toBe('true')
  })

  it('toggles: takes away the viewer’s own, adds the others', async () => {
    const onToggle = vi.fn()
    render(<ReactionBar reactions={reactions} currentUserId="me" onToggle={onToggle} />)
    await userEvent.click(screen.getByRole('button', { name: '👍 2' }))
    expect(onToggle).toHaveBeenLastCalledWith('👍', false)
    await userEvent.click(screen.getByRole('button', { name: '🎉 1' }))
    expect(onToggle).toHaveBeenLastCalledWith('🎉', true)
  })

  it('lists who reacted in the tooltip', async () => {
    render(<ReactionBar reactions={reactions} currentUserId="me" users={users} locale="en" />)
    await userEvent.hover(screen.getByRole('button', { name: '👍 2' }))
    expect((await screen.findByRole('tooltip')).textContent).toBe('Ada and You reacted with 👍')
  })

  it('adds from the emoji picker, and never takes one away from there', async () => {
    const onToggle = vi.fn()
    render(<ReactionBar reactions={reactions} currentUserId="me" onToggle={onToggle} />)
    await userEvent.click(screen.getByRole('button', { name: 'Add reaction' }))
    await userEvent.type(screen.getByRole('searchbox'), 'rocket{Enter}')
    expect(onToggle).toHaveBeenLastCalledWith('🚀', true)
    expect(screen.queryByRole('searchbox')).toBeNull()

    await userEvent.click(screen.getByRole('button', { name: 'Add reaction' }))
    await userEvent.type(screen.getByRole('searchbox'), 'thumbs up{Enter}')
    expect(onToggle).toHaveBeenCalledTimes(1)
  })
})
