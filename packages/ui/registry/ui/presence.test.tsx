import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { LabelsProvider } from '@/lib/labels'
import { Presence, type PresenceUser, TypingIndicator } from './presence'

const users: PresenceUser[] = [
  { id: 'a', name: 'Ana Lima', color: 'red' },
  { id: 'b', name: 'Ben Cho', color: 'blue', status: 'away' },
  { id: 'c', name: 'Cleo Park', color: 'green' },
  { id: 'd', name: 'Dev Rao', color: 'orange' },
  { id: 'e', name: 'Eli Moss', color: 'purple' },
  { id: 'f', name: 'Fay Wu', color: 'teal' },
]

describe('Presence', () => {
  it('names the group by its count and each person with their status', () => {
    render(<Presence users={users.slice(0, 3)} />)
    expect(screen.getByRole('group', { name: '3 people here' })).toBeTruthy()
    expect(screen.getByRole('img', { name: 'Ben Cho, Away' })).toBeTruthy()
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('follows on click and stops on a second click', async () => {
    const onFollow = vi.fn()
    const { rerender } = render(<Presence users={users.slice(0, 3)} onFollow={onFollow} />)
    const ana = screen.getByRole('button', { name: 'Follow Ana Lima, Online' })
    expect(ana.getAttribute('aria-pressed')).toBe('false')
    await userEvent.click(ana)
    expect(onFollow).toHaveBeenLastCalledWith('a')
    rerender(<Presence users={users.slice(0, 3)} onFollow={onFollow} following="a" />)
    expect(ana.getAttribute('aria-pressed')).toBe('true')
    await userEvent.click(ana)
    expect(onFollow).toHaveBeenLastCalledWith(null)
  })

  it('lists everyone behind the counter, where they can be followed too', async () => {
    const onFollow = vi.fn()
    render(<Presence users={users} max={3} onFollow={onFollow} />)
    const counter = screen.getByRole('button', { name: 'Show 3 more' })
    expect(counter.textContent).toBe('+3')
    await userEvent.click(counter)
    const list = await screen.findByRole('dialog')
    expect(within(list).getAllByRole('button')).toHaveLength(6)
    await userEvent.click(within(list).getByRole('button', { name: 'Follow Fay Wu, Online' }))
    expect(onFollow).toHaveBeenLastCalledWith('f')
  })

  it('shows the last person instead of a +1 counter', () => {
    render(<Presence users={users.slice(0, 5)} max={4} />)
    expect(screen.getAllByRole('img')).toHaveLength(5)
  })
})

describe('TypingIndicator', () => {
  it('says who is typing, and stays empty but present with nobody', () => {
    const { rerender } = render(<TypingIndicator names={[]} />)
    expect(screen.getByRole('status').textContent).toBe('')
    rerender(<TypingIndicator names={['Ana']} />)
    expect(screen.getByRole('status').textContent).toBe('Ana is typing…')
    rerender(<TypingIndicator names={['Ana', 'Ben']} />)
    expect(screen.getByRole('status').textContent).toBe('Ana and Ben are typing…')
    rerender(<TypingIndicator names={['Ana', 'Ben', 'Cleo']} />)
    expect(screen.getByRole('status').textContent).toBe('Ana and 2 others are typing…')
  })

  it('takes its words from a provider', () => {
    render(
      <LabelsProvider
        labels={{ presence: { typing: (names: string[]) => `${names.join(' y ')} escriben…` } }}
      >
        <TypingIndicator names={['Ana', 'Ben']} />
      </LabelsProvider>,
    )
    expect(screen.getByRole('status').textContent).toBe('Ana y Ben escriben…')
  })
})
