import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Comparison02 } from './comparison-02'
import { Comparison03 } from './comparison-03'
import { Comparison04 } from './comparison-04'
import { Comparison05, migrationSavings } from './comparison-05'

describe('Comparison02', () => {
  it('renders both workflows, the divider and the stats', () => {
    render(<Comparison02 />)
    const heading = screen.getByRole('heading', { level: 2 })
    expect(screen.getByRole('region', { name: heading.textContent ?? '' })).toBeTruthy()
    // The after side holds an unseen copy of the old way for its height; only one is read out.
    expect(
      screen.getAllByRole('heading', { level: 3, name: 'The weekly report, by hand' }),
    ).toHaveLength(1)
    expect(
      screen.getByRole('heading', { level: 3, name: 'The weekly report, on its own' }),
    ).toBeTruthy()
    const slider = screen.getByRole('slider', { name: 'Drag to compare the two ways of working' })
    expect(slider.getAttribute('aria-valuenow')).toBe('50')
    fireEvent.keyDown(slider, { key: 'End' })
    expect(slider.getAttribute('aria-valuetext')).toBe('100% Before, 0% After')
    expect(screen.getByText('tool instead of five')).toBeTruthy()
  })

  it('hides the stats row when empty', () => {
    const { container } = render(<Comparison02 stats={[]} />)
    expect(container.querySelector('dl')).toBeNull()
  })
})

describe('Comparison03', () => {
  it('reads every mark in words and counts the saving', () => {
    render(<Comparison03 brand={{ name: 'Plume' }} />)
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('The usual stack or Plume?')
    const us = screen.getByRole('heading', { level: 3, name: 'Plume' }).closest('[data-side]')
    expect(us?.getAttribute('data-side')).toBe('us')
    expect(within(us as HTMLElement).queryByText('No')).toBeNull()
    expect(screen.getAllByText('No').length).toBeGreaterThan(0)
    expect(screen.getByRole('link', { name: 'Switch to Plume' }).getAttribute('href')).toBe('#')
    // No IntersectionObserver in jsdom: the rows count as on screen, so none stays hidden.
    expect(document.querySelectorAll('li.opacity-0')).toHaveLength(0)
    expect(screen.getByText('$3,132')).toBeTruthy()
  })

  it('drops prices and the saving without a cost', () => {
    render(<Comparison03 cost={null} action={null} />)
    expect(screen.queryByText('Switch and save')).toBeNull()
    expect(screen.queryByRole('link')).toBeNull()
  })
})

describe('Comparison04', () => {
  it('shows your column with the picked rivals and caps the picks', () => {
    render(<Comparison04 />)
    const headers = () => screen.getAllByRole('columnheader').map((h) => h.textContent)
    expect(headers()).toEqual(['Feature', 'Acme', 'Notebook', 'Tasker'])
    fireEvent.click(screen.getByRole('button', { name: 'Boardly' }))
    expect(headers()).toEqual(['Feature', 'Acme', 'Notebook', 'Tasker', 'Boardly'])
    expect(screen.getByText('3 of 3 picked')).toBeTruthy()
    expect((screen.getByRole('button', { name: 'Weekday' }) as HTMLButtonElement).disabled).toBe(
      true,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Notebook' }))
    expect(headers()).toEqual(['Feature', 'Acme', 'Tasker', 'Boardly'])
  })

  it('hides the rows where everyone shown is the same', () => {
    render(<Comparison04 defaultPicked={['tasker']} />)
    expect(screen.getByRole('rowheader', { name: 'Boards and lists' })).toBeTruthy()
    fireEvent.click(screen.getByRole('switch', { name: 'Only show differences' }))
    expect(screen.queryByRole('rowheader', { name: 'Boards and lists' })).toBeNull()
    expect(screen.getByRole('rowheader', { name: 'Works offline' })).toBeTruthy()
  })

  it('asks for a pick when none is made', () => {
    render(<Comparison04 defaultPicked={[]} />)
    expect(screen.getByText('Pick a tool above to see it side by side.')).toBeTruthy()
  })
})

describe('Comparison05', () => {
  const offer = { price: 10, timeSaved: 0.5, hourlyRate: 40 }

  it('counts tools plus time, before and after', () => {
    const r = migrationSavings({ seats: 10, hours: 2, price: 20 }, offer)
    expect(r.hoursSaved).toBe(520)
    expect(r.before).toBe(10 * 20 * 12 + 1040 * 40)
    expect(r.after).toBe(10 * 10 * 12 + 520 * 40)
    expect(r.saving).toBe(1200 + 520 * 40)
  })

  it('updates the saving as a slider moves', () => {
    render(<Comparison05 offer={offer} defaultInputs={{ seats: 10, hours: 2, price: 30 }} />)
    expect(screen.getByText('$23,200')).toBeTruthy()
    const seats = screen.getByRole('slider', { name: 'People on the team' })
    fireEvent.keyDown(seats, { key: 'ArrowRight' })
    expect(screen.getByText('$25,520')).toBeTruthy()
    expect(screen.getByText(/an hour is worth \$40 and 50%/)).toBeTruthy()
  })
})
