import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import * as React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { type Decision, DecisionInbox, type DecisionItem } from './decision-inbox'

const items: DecisionItem[] = [
  {
    id: 'deploy',
    agent: 'Release',
    action: 'Deploy to production',
    reason: 'All checks passed',
    risk: 'high',
    preview: 'v2.4.0 → 12 servers',
  },
  { id: 'label', agent: 'Triage', action: 'Label 4 issues', risk: 'low' },
  { id: 'close', agent: 'Triage', action: 'Close stale PR', risk: 'low' },
  {
    id: 'branch',
    agent: 'Release',
    action: 'Pick a branch',
    risk: 'medium',
    question: 'Which branch?',
  },
]

function Inbox({ onDecide }: { onDecide: (id: string, d: Decision) => void }) {
  const [list, setList] = React.useState(items)
  return (
    <DecisionInbox
      items={list}
      onDecide={(id, d) => {
        onDecide(id, d)
        setList((l) => l.filter((i) => i.id !== id))
      }}
    />
  )
}

const rows = () => screen.queryAllByRole('row')
const row = (name: string) => screen.getByRole('row', { name })

afterEach(() => {
  vi.useRealTimers()
})

describe('DecisionInbox', () => {
  it('sends a decision only once the undo window closes, and Undo brings it back', () => {
    vi.useFakeTimers()
    const onDecide = vi.fn()
    render(<Inbox onDecide={onDecide} />)
    expect(screen.getByText('4 waiting')).toBeTruthy()
    fireEvent.click(within(row('Label 4 issues')).getByRole('button', { name: 'Approve' }))
    expect(rows()).toHaveLength(3)
    expect(screen.getByRole('status').textContent).toBe('Approved: Label 4 issues')
    expect(onDecide).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    expect(rows()).toHaveLength(4)
    expect(screen.getByRole('status').textContent).toBe('Restored: Label 4 issues')

    fireEvent.click(within(row('Close stale PR')).getByRole('button', { name: 'Reject' }))
    act(() => {
      vi.advanceTimersByTime(5000)
    })
    expect(onDecide).toHaveBeenCalledWith('close', { choice: 'reject' })
    expect(screen.queryByRole('button', { name: 'Undo' })).toBeNull()
  })

  it('triages from the keyboard and moves focus to the next item', async () => {
    const onDecide = vi.fn()
    render(<Inbox onDecide={onDecide} />)
    const first = row('Deploy to production')
    first.focus()
    expect(first.getAttribute('tabindex')).toBe('0')
    fireEvent.keyDown(first, { key: 'Enter' })
    expect(
      within(first).getByRole('button', { name: 'Details' }).getAttribute('aria-expanded'),
    ).toBe('true')
    fireEvent.keyDown(first, { key: 'j' })
    expect(document.activeElement).toBe(row('Label 4 issues'))
    fireEvent.keyDown(document.activeElement as Element, { key: 'x' })
    expect(row('Label 4 issues').getAttribute('aria-selected')).toBe('true')
    fireEvent.keyDown(document.activeElement as Element, { key: 'r' })
    await waitFor(() => expect(document.activeElement).toBe(row('Close stale PR')))
    // Making the next decision sends the one before.
    fireEvent.keyDown(document.activeElement as Element, { key: 'a' })
    expect(onDecide).toHaveBeenCalledWith('label', { choice: 'reject' })
    fireEvent.keyDown(document.activeElement as Element, { key: 'z' })
    await waitFor(() => expect(document.activeElement).toBe(row('Close stale PR')))
  })

  it('approves every low risk item at once and filters by agent and risk', () => {
    const onDecide = vi.fn()
    render(<Inbox onDecide={onDecide} />)
    fireEvent.click(screen.getByRole('radio', { name: 'Release' }))
    expect(rows()).toHaveLength(2)
    fireEvent.click(screen.getByRole('radio', { name: /All agents/ }))
    fireEvent.click(screen.getByRole('radio', { name: /Low risk/ }))
    expect(rows()).toHaveLength(2)
    fireEvent.click(screen.getByRole('button', { name: 'Approve 2 low risk' }))
    expect(screen.getByRole('status').textContent).toBe('Approved: 2 decisions')
    expect(screen.getByText('Nothing matches these filters.')).toBeTruthy()
  })

  it('sends a written answer and shows all clear when nothing is left', () => {
    const onDecide = vi.fn()
    render(<DecisionInbox items={[items[3] as DecisionItem]} onDecide={onDecide} />)
    const send = screen.getByRole('button', { name: 'Send' }) as HTMLButtonElement
    expect(send.disabled).toBe(true)
    fireEvent.change(screen.getByLabelText('Which branch?'), { target: { value: ' main ' } })
    fireEvent.click(send)
    expect(screen.getByText('All clear')).toBeTruthy()
  })

  it('counts down to expiry and then stops taking decisions', () => {
    vi.useFakeTimers()
    render(
      <DecisionInbox
        items={[
          { id: 'x', agent: 'Ops', action: 'Restart', risk: 'low', expiresAt: Date.now() + 300000 },
        ]}
        onDecide={() => {}}
      />,
    )
    expect(screen.getByText('Expires in 5 min')).toBeTruthy()
    act(() => {
      vi.advanceTimersByTime(300000)
    })
    expect(screen.getByText('Expired')).toBeTruthy()
    expect((screen.getByRole('button', { name: 'Approve' }) as HTMLButtonElement).disabled).toBe(
      true,
    )
  })
})
