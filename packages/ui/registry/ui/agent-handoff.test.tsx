import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import * as React from 'react'
import { describe, expect, it, vi } from 'vitest'
import { AgentHandoff, type AgentHandoffState } from './agent-handoff'

const from = { name: 'Research Agent', role: 'Planner' }
const to = { name: 'Coder', role: 'Implementer', initials: 'CO' }

describe('AgentHandoff', () => {
  it('names the handoff and shows who, why and what travels with it', () => {
    render(
      <AgentHandoff
        from={from}
        to={to}
        reason="The plan is ready to build."
        summary="Picked the token bucket."
        files={['plan.md', 'limits.ts']}
        questions={['Per user or per key?']}
      />,
    )
    const card = screen.getByRole('article', { name: 'Handoff from Research Agent to Coder' })
    expect(card.textContent).toContain('RA')
    expect(card.textContent).toContain('CO')
    expect(card.textContent).toContain('Planner')
    expect(card.textContent).toContain('Pending')
    expect(screen.getByRole('region', { name: 'Files' }).textContent).toContain('limits.ts')
    expect(screen.getByRole('region', { name: 'Open questions' }).textContent).toContain(
      'Per user or per key?',
    )
    // No handlers, no buttons.
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('accepts and declines while pending, then moves focus to the new state', async () => {
    const onDecline = vi.fn()
    function Harness() {
      const [state, setState] = React.useState<AgentHandoffState>('pending')
      return (
        <AgentHandoff
          from={from}
          to={to}
          state={state}
          onAccept={() => setState('accepted')}
          onDecline={onDecline}
        />
      )
    }
    render(<Harness />)
    fireEvent.click(screen.getByRole('button', { name: 'Decline' }))
    expect(onDecline).toHaveBeenCalledOnce()
    fireEvent.click(screen.getByRole('button', { name: 'Accept' }))
    expect(screen.queryByRole('button')).toBeNull()
    await waitFor(() => expect(document.activeElement?.textContent).toBe('Accepted'))
  })

  it('fits in one row inline, with the reason', () => {
    render(
      <AgentHandoff variant="inline" from={from} to={to} reason="tests failing" state="returned" />,
    )
    const row = screen.getByRole('article')
    expect(row.getAttribute('data-variant')).toBe('inline')
    expect(row.textContent).toContain('Research Agent → Coder · tests failing')
    expect(row.textContent).toContain('Returned')
  })
})
