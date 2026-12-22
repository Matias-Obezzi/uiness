import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Flashcards, requeue } from './flashcards'

const cards = ['a', 'b', 'c'].map((id) => ({ id, front: `Q ${id}`, back: `A ${id}` }))

const visibleFace = () =>
  document.querySelector<HTMLElement>(
    '[data-slot=flip-card-front]:not([inert]), [data-slot=flip-card-back]:not([inert])',
  )

describe('requeue', () => {
  it('puts again two places in, hard four, and drops good and easy', () => {
    expect(requeue(['a', 'b', 'c', 'd', 'e', 'f'], 'again')).toEqual(['b', 'c', 'a', 'd', 'e', 'f'])
    expect(requeue(['a', 'b', 'c', 'd', 'e', 'f'], 'hard')).toEqual(['b', 'c', 'd', 'e', 'a', 'f'])
    expect(requeue(['a', 'b'], 'hard')).toEqual(['b', 'a'])
    expect(requeue(['a', 'b'], 'good')).toEqual(['b'])
    expect(requeue(['a'], 'easy')).toEqual([])
  })
})

describe('Flashcards', () => {
  it('flips with Space, grades with 1 to 4 and moves focus with the face in view', async () => {
    const onGrade = vi.fn()
    render(<Flashcards cards={cards} onGrade={onGrade} />)
    expect(visibleFace()?.textContent).toBe('QuestionQ a')
    expect(screen.getByText('0 of 3 done')).toBeTruthy()

    await userEvent.click(screen.getByRole('button', { name: /Show answer/ }))
    expect(document.activeElement).toBe(visibleFace())
    expect(visibleFace()?.textContent).toBe('AnswerA a')

    await userEvent.keyboard('1')
    expect(onGrade).toHaveBeenLastCalledWith(cards[0], 'again')
    expect(visibleFace()?.textContent).toBe('QuestionQ b')
    expect(document.activeElement).toBe(visibleFace())

    await userEvent.keyboard(' ')
    expect(visibleFace()?.textContent).toBe('AnswerA b')
    await userEvent.keyboard('3')
    expect(screen.getByText('1 of 3 done')).toBeTruthy()
    // Again put card a two places in, behind b and c.
    expect(visibleFace()?.textContent).toBe('QuestionQ c')
  })

  it('ignores grade keys until the answer shows', async () => {
    const onGrade = vi.fn()
    render(<Flashcards cards={cards} onGrade={onGrade} />)
    await userEvent.click(screen.getByRole('button', { name: /Show answer/ }))
    await userEvent.keyboard(' ')
    await userEvent.keyboard('4')
    expect(onGrade).not.toHaveBeenCalled()
  })

  it('ends with a summary of the grades and starts over', async () => {
    render(<Flashcards cards={cards.slice(0, 2)} />)
    await userEvent.click(screen.getByRole('button', { name: /Show answer/ }))
    await userEvent.click(screen.getByRole('button', { name: /Hard/ }))
    for (const key of ['4', '3']) {
      await userEvent.keyboard(' ')
      await userEvent.keyboard(key)
    }
    const heading = screen.getByRole('heading', { name: 'Session complete' })
    expect(document.activeElement).toBe(heading)
    expect(screen.getByText('2 cards in 3 reviews')).toBeTruthy()
    expect(screen.getByText('2 of 2 done')).toBeTruthy()
    const counts = [...document.querySelectorAll('dd')].map((dd) => dd.textContent)
    expect(counts).toEqual(['0', '1', '1', '1'])

    await userEvent.click(screen.getByRole('button', { name: 'Study again' }))
    expect(visibleFace()?.textContent).toBe('QuestionQ a')
    expect(document.activeElement).toBe(visibleFace())
  })
})
