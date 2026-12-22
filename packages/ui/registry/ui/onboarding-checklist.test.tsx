import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { OnboardingChecklist, type OnboardingTask } from './onboarding-checklist'

const confetti = vi.hoisted(() => vi.fn())
vi.mock('@/components/ui/confetti', () => ({ confetti }))

const tasks = (done: boolean[]): OnboardingTask[] => [
  { id: 'profile', title: 'Fill in your profile', done: done[0] },
  { id: 'invite', title: 'Invite a teammate', done: done[1], action: { label: 'Invite' } },
  { id: 'docs', title: 'Read the docs', done: done[2], action: { label: 'Open', href: '#docs' } },
]

describe('OnboardingChecklist', () => {
  afterEach(() => {
    window.localStorage.clear()
    confetti.mockClear()
  })

  it('lists the tasks and counts the done ones', () => {
    render(<OnboardingChecklist tasks={tasks([true, false, false])} />)
    expect(screen.getByRole('region', { name: 'Get started' })).toBeTruthy()
    expect(screen.getAllByRole('listitem')).toHaveLength(3)
    expect(screen.getByRole('status').textContent).toBe('1 of 3 done')
    expect(screen.getByText('Fill in your profile').textContent).toContain('Done:')
    // Finished tasks drop their action.
    expect(screen.queryByRole('button', { name: 'Dismiss' })).toBeNull()
  })

  it('calls onTaskAction from buttons and links', () => {
    const onTaskAction = vi.fn()
    render(<OnboardingChecklist tasks={tasks([false, false, false])} onTaskAction={onTaskAction} />)
    fireEvent.click(screen.getByRole('button', { name: 'Invite' }))
    fireEvent.click(screen.getByRole('link', { name: 'Open' }))
    expect(onTaskAction.mock.calls).toEqual([['invite'], ['docs']])
  })

  it('collapses', () => {
    render(<OnboardingChecklist tasks={tasks([false, false, false])} />)
    const toggle = screen.getByRole('button', { name: 'Hide tasks' })
    fireEvent.click(toggle)
    expect(toggle.getAttribute('aria-expanded')).toBe('false')
    expect(toggle.getAttribute('aria-label')).toBe('Show tasks')
  })

  it('celebrates the last task, then can be dismissed for good', () => {
    const { rerender, unmount } = render(
      <OnboardingChecklist storageKey="setup" tasks={tasks([true, true, false])} />,
    )
    expect(confetti).not.toHaveBeenCalled()
    rerender(<OnboardingChecklist storageKey="setup" tasks={tasks([true, true, true])} />)
    expect(confetti).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('status').textContent).toBe('All done. You are ready to go.')
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }))
    expect(screen.queryByRole('region')).toBeNull()
    unmount()

    render(<OnboardingChecklist storageKey="setup" tasks={tasks([true, true, true])} />)
    expect(screen.queryByRole('region')).toBeNull()
  })

  it('does not celebrate a list that loads complete', () => {
    render(<OnboardingChecklist tasks={tasks([true, true, true])} />)
    expect(confetti).not.toHaveBeenCalled()
  })
})
