import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { NpsSurvey, npsCategory } from './nps-survey'

describe('NpsSurvey', () => {
  it('groups scores the Net Promoter way', () => {
    expect([0, 6, 7, 8, 9, 10].map(npsCategory)).toEqual([
      'detractor',
      'detractor',
      'passive',
      'passive',
      'promoter',
      'promoter',
    ])
  })

  it('is a radio group from 0 to 10 that asks a follow-up fitting the score', async () => {
    const onScoreChange = vi.fn()
    render(<NpsSurvey onScoreChange={onScoreChange} />)
    const group = screen.getByRole('radiogroup', {
      name: 'How likely are you to recommend us to a friend or colleague?',
    })
    expect(screen.getAllByRole('radio')).toHaveLength(11)
    expect(group.getAttribute('aria-describedby')).toBeTruthy()
    expect(screen.queryByRole('textbox')).toBeNull()

    await userEvent.click(screen.getByRole('radio', { name: '3' }))
    expect(onScoreChange).toHaveBeenLastCalledWith(3)
    screen.getByRole('textbox', { name: 'What is the main thing we should improve?' })
    await userEvent.click(screen.getByRole('radio', { name: '8' }))
    screen.getByRole('textbox', { name: 'What would make it a 10?' })
    await userEvent.click(screen.getByRole('radio', { name: '10' }))
    expect(onScoreChange).toHaveBeenLastCalledWith(10)
    screen.getByRole('textbox', { name: 'What do you like most?' })
    expect(screen.getByRole('radio', { name: '10' }).getAttribute('data-category')).toBe('promoter')
  })

  it('sends the score and comment, then thanks with focus on the thank-you', async () => {
    const onSubmit = vi.fn()
    render(<NpsSurvey onSubmit={onSubmit} labels={{ thanks: 'Gracias' }} />)
    await userEvent.click(screen.getByRole('radio', { name: '9' }))
    await userEvent.type(screen.getByRole('textbox'), 'Fast')
    await userEvent.click(screen.getByRole('button', { name: 'Send' }))
    expect(onSubmit).toHaveBeenCalledWith({ score: 9, comment: 'Fast' })
    expect(document.activeElement).toBe(screen.getByText('Gracias'))
    expect(screen.queryByRole('radiogroup')).toBeNull()
  })
})
