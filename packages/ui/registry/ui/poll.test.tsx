import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Poll } from './poll'

const options = [
  { id: 'react', label: 'React', votes: 5 },
  { id: 'vue', label: 'Vue', votes: 3 },
  { id: 'svelte', label: 'Svelte', votes: 1 },
]

const rows = () =>
  [...document.querySelectorAll<HTMLElement>('[data-slot=poll-result]')].map((li) => ({
    text: li.textContent,
    leading: li.hasAttribute('data-leading'),
    voted: li.hasAttribute('data-voted'),
    share: li.querySelector<HTMLElement>('[data-slot=poll-bar]')?.style.getPropertyValue('--share'),
  }))

afterEach(() => vi.useRealTimers())

describe('Poll', () => {
  it('votes on a click, then shows shares and counts with the pick marked and focused', async () => {
    const onVote = vi.fn()
    render(<Poll question="Favorite framework?" options={options} onVote={onVote} />)
    expect(screen.getByText('9 votes')).toBeTruthy()
    await userEvent.click(screen.getByRole('button', { name: 'Vue' }))
    expect(onVote).toHaveBeenCalledWith(['vue'])
    expect(screen.queryByRole('button')).toBeNull()
    expect(rows()).toEqual([
      { text: 'React5 votes50%', leading: true, voted: false, share: '50%' },
      { text: 'VueYour vote4 votes40%', leading: false, voted: true, share: '40%' },
      { text: 'Svelte1 vote10%', leading: false, voted: false, share: '10%' },
    ])
    expect(document.activeElement).toBe(screen.getByRole('list', { name: 'Favorite framework?' }))
    expect(screen.getByText('10 votes')).toBeTruthy()
  })

  it('takes several picks with a Vote button when multiple', async () => {
    const onVote = vi.fn()
    render(<Poll question="Which?" options={options} multiple onVote={onVote} />)
    const vote = screen.getByRole('button', { name: 'Vote' }) as HTMLButtonElement
    expect(vote.disabled).toBe(true)
    await userEvent.click(screen.getByRole('checkbox', { name: 'Vue' }))
    await userEvent.click(screen.getByRole('checkbox', { name: 'Svelte' }))
    await userEvent.click(vote)
    expect(onVote).toHaveBeenCalledWith(['vue', 'svelte'])
    expect(rows().map((r) => r.voted)).toEqual([false, true, true])
  })

  it('opens on the results without adding again the votes in defaultValue', () => {
    render(<Poll question="Q" options={options} defaultValue={['react']} />)
    expect(rows()[0]).toMatchObject({ voted: true, leading: true, share: '56%' })
  })

  it('counts down to endsAt, then closes on its own', () => {
    vi.useFakeTimers()
    const end = Date.now() + 2 * 3_600_000
    render(<Poll question="Q" options={options} endsAt={end} />)
    expect(screen.getByText('9 votes · Ends in 2 hours')).toBeTruthy()
    act(() => vi.advanceTimersByTime(2 * 3_600_000))
    expect(screen.getByText('9 votes · Final results')).toBeTruthy()
    expect(screen.queryByRole('button')).toBeNull()
    expect(rows()).toHaveLength(3)
  })

  it('only shows results when closed and takes other words', () => {
    render(
      <Poll
        question="Q"
        options={options}
        closed
        labels={{ closed: 'Cerrada', votes: (n: number) => `${n} votos` }}
      />,
    )
    const footer = document.querySelector('[data-slot=poll-footer]') as HTMLElement
    expect(within(footer).getByText('9 votos · Cerrada')).toBeTruthy()
    expect(rows().every((r) => !r.voted)).toBe(true)
  })
})
