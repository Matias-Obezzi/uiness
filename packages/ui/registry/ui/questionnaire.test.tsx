import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import {
  Questionnaire,
  QuestionnaireActions,
  QuestionnaireChoice,
  QuestionnaireChoices,
  QuestionnaireError,
  QuestionnaireInput,
  QuestionnaireItem,
  QuestionnaireNext,
  QuestionnairePrevious,
  QuestionnaireProgress,
  QuestionnaireSkip,
  QuestionnaireSubmit,
  QuestionnaireTitle,
  type QuestionnaireValues,
} from './questionnaire'

function Survey({ onSubmit }: { onSubmit?: (values: QuestionnaireValues) => void }) {
  return (
    <Questionnaire onSubmit={onSubmit}>
      <QuestionnaireProgress />
      <QuestionnaireItem name="role" required>
        <QuestionnaireTitle>What do you do?</QuestionnaireTitle>
        <QuestionnaireChoices>
          <QuestionnaireChoice value="design">Design</QuestionnaireChoice>
          <QuestionnaireChoice value="code">Code</QuestionnaireChoice>
        </QuestionnaireChoices>
        <QuestionnaireError />
      </QuestionnaireItem>
      <QuestionnaireItem name="stack" multiple when={(v) => v.role === 'code'}>
        <QuestionnaireTitle>Which tools?</QuestionnaireTitle>
        <QuestionnaireChoices>
          <QuestionnaireChoice value="react">React</QuestionnaireChoice>
          <QuestionnaireChoice value="vue">Vue</QuestionnaireChoice>
          <QuestionnaireChoice value="svelte">Svelte</QuestionnaireChoice>
        </QuestionnaireChoices>
      </QuestionnaireItem>
      <QuestionnaireItem name="name">
        <QuestionnaireTitle>Your name</QuestionnaireTitle>
        <QuestionnaireInput placeholder="Ada" />
      </QuestionnaireItem>
      <QuestionnaireActions>
        <QuestionnairePrevious />
        <QuestionnaireSkip />
        <QuestionnaireNext />
        <QuestionnaireSubmit />
      </QuestionnaireActions>
    </Questionnaire>
  )
}

const next = () => userEvent.click(screen.getByRole('button', { name: 'Next' }))

describe('Questionnaire', () => {
  it('blocks Next on an empty required question and marks it invalid', async () => {
    render(<Survey />)
    await next()
    expect(screen.getByRole('group', { name: 'What do you do?' })).toBeTruthy()
    expect(screen.getByText('Please answer this question.')).toBeTruthy()
    const design = screen.getByRole('radio', { name: /Design/ })
    expect(design.getAttribute('aria-invalid')).toBe('true')
    expect(document.activeElement).toBe(design)
    // Required questions cannot be skipped.
    expect(screen.queryByRole('button', { name: 'Skip' })).toBeNull()

    await userEvent.click(design)
    expect(screen.queryByText('Please answer this question.')).toBeNull()
  })

  it('moves on after a choice and focuses the next question', async () => {
    render(<Survey />)
    await userEvent.click(screen.getByRole('radio', { name: /Code/ }))
    await next()
    expect(screen.getByRole('group', { name: 'Which tools?' })).toBeTruthy()
    expect(screen.queryByRole('group', { name: 'What do you do?' })).toBeNull()
    expect(document.activeElement).toBe(screen.getByRole('checkbox', { name: /React/ }))
  })

  it('picks a choice by its letter', async () => {
    render(<Survey />)
    await userEvent.click(screen.getByRole('radio', { name: /Design/ }))
    await userEvent.keyboard('b')
    expect((screen.getByRole('radio', { name: /Code/ }) as HTMLInputElement).checked).toBe(true)
    expect(screen.getByRole('radio', { name: /Code/ }).getAttribute('aria-keyshortcuts')).toBe('B')
  })

  it('collects arrays for multiple, keeps answers going back, and submits', async () => {
    const onSubmit = vi.fn()
    render(<Survey onSubmit={onSubmit} />)
    await userEvent.click(screen.getByRole('radio', { name: /Code/ }))
    await next()
    await userEvent.keyboard('a')
    await userEvent.keyboard('c')
    await next()
    await userEvent.click(screen.getByRole('button', { name: 'Previous' }))
    expect((screen.getByRole('checkbox', { name: /Svelte/ }) as HTMLInputElement).checked).toBe(
      true,
    )
    await next()
    const input = screen.getByRole('textbox', { name: 'Your name' })
    expect(document.activeElement).toBe(input)
    // Letters type into a text answer, and Enter submits on the last question.
    await userEvent.type(input, 'Ada{Enter}')
    expect(onSubmit).toHaveBeenCalledWith({ role: 'code', stack: ['react', 'svelte'], name: 'Ada' })
  })

  it('skips conditional questions, drops their answers and counts only what applies', async () => {
    const onSubmit = vi.fn()
    render(<Survey onSubmit={onSubmit} />)
    // The tools question applies only to people who code.
    const bar = screen.getByRole('progressbar', { name: 'Question 1 of 2' })
    expect(bar.getAttribute('aria-valuenow')).toBe('1')
    expect(bar.getAttribute('aria-valuemax')).toBe('2')

    await userEvent.click(screen.getByRole('radio', { name: /Code/ }))
    expect(screen.getByRole('progressbar', { name: 'Question 1 of 3' })).toBeTruthy()
    await next()
    await userEvent.keyboard('a')
    await userEvent.click(screen.getByRole('button', { name: 'Previous' }))
    await userEvent.click(screen.getByRole('radio', { name: /Design/ }))
    expect(screen.getByRole('progressbar').getAttribute('aria-valuemax')).toBe('2')
    await next()
    expect(screen.getByRole('group', { name: 'Your name' })).toBeTruthy()
    expect(screen.getByRole('progressbar', { name: 'Question 2 of 2' })).toBeTruthy()
    await userEvent.click(screen.getByRole('button', { name: 'Submit' }))
    expect(onSubmit).toHaveBeenCalledWith({ role: 'design' })
  })

  it('skips an optional question and leaves it out', async () => {
    const onSubmit = vi.fn()
    render(<Survey onSubmit={onSubmit} />)
    await userEvent.click(screen.getByRole('radio', { name: /Code/ }))
    await next()
    await userEvent.keyboard('a')
    await userEvent.click(screen.getByRole('button', { name: 'Skip' }))
    expect(screen.getByRole('group', { name: 'Your name' })).toBeTruthy()
    await userEvent.click(screen.getByRole('button', { name: 'Submit' }))
    expect(onSubmit).toHaveBeenCalledWith({ role: 'code' })
  })

  it('keeps hidden questions inert', () => {
    const { container } = render(<Survey />)
    const items = container.querySelectorAll('fieldset')
    expect(items[0]?.hidden).toBe(false)
    expect(items[1]?.hidden).toBe(true)
    expect(items[1]?.hasAttribute('inert')).toBe(true)
  })
})
