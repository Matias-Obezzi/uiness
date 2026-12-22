import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { LabelsProvider } from '@/lib/labels'
import {
  CronInput,
  defaultCronInputLabels,
  describeCron,
  nextRuns,
  parseCron,
  toCron,
  toSchedule,
} from './cron-input'

describe('parseCron', () => {
  it('reads values, ranges, steps and lists', () => {
    const f = parseCron('*/15 0 1,15 * 1-5')
    expect(f?.minute.values).toEqual([0, 15, 30, 45])
    expect(f?.hour.values).toEqual([0])
    expect(f?.dayOfMonth.values).toEqual([1, 15])
    expect(f?.month.values).toHaveLength(12)
    expect(f?.dayOfWeek.values).toEqual([1, 2, 3, 4, 5])
    expect(f?.minute.star).toBe(true)
    expect(f?.dayOfMonth.star).toBe(false)
  })

  it('runs a step from a start value to the top of the field', () => {
    expect(parseCron('5/20 * * * *')?.minute.values).toEqual([5, 25, 45])
    expect(parseCron('0 8-18/4 * * *')?.hour.values).toEqual([8, 12, 16])
  })

  it('takes month and day names in any case, and 7 as Sunday', () => {
    expect(parseCron('0 0 * jan,Jul *')?.month.values).toEqual([1, 7])
    expect(parseCron('0 0 * * MON-FRI')?.dayOfWeek.values).toEqual([1, 2, 3, 4, 5])
    expect(parseCron('0 0 * * sun,7')?.dayOfWeek.values).toEqual([0])
    expect(parseCron('0 0 * * 0-7')?.dayOfWeek.values).toEqual([0, 1, 2, 3, 4, 5, 6])
  })

  it('ignores extra spaces', () => {
    expect(parseCron('  0   9 * *\t1 ')).not.toBeNull()
  })

  it.each([
    '',
    '* * * *',
    '* * * * * *',
    '60 * * * *',
    '* 24 * * *',
    '* * 0 * *',
    '* * * 13 *',
    '* * * * 8',
    '*/0 * * * *',
    '5-1 * * * *',
    '*-5 * * * *',
    '1,,2 * * * *',
    'a * * * *',
    '* * * FOO *',
    '? * * * *',
  ])('rejects %j', (expression) => {
    expect(parseCron(expression)).toBeNull()
  })
})

describe('toSchedule and toCron', () => {
  it.each([
    ['* * * * *', 'minute'],
    ['15 * * * *', 'hour'],
    ['30 9 * * *', 'day'],
    ['0 9 * * 1,5', 'week'],
    ['0 9 * * MON-FRI', 'week'],
    ['0 9 15 * *', 'month'],
    ['*/5 * * * *', 'custom'],
    ['0 9 1 1 *', 'custom'],
    ['0 9 1 * 1', 'custom'],
  ])('%s is %s', (expression, frequency) => {
    expect(toSchedule(expression)?.frequency).toBe(frequency)
  })

  it('reads the picker values, with defaults for the ones missing', () => {
    expect(toSchedule('0 9 * * MON-FRI')).toEqual({
      frequency: 'week',
      minute: 0,
      hour: 9,
      weekdays: [1, 2, 3, 4, 5],
      dayOfMonth: 1,
    })
    expect(toSchedule('* * * * *')).toMatchObject({ minute: 0, hour: 9, weekdays: [1] })
    expect(toSchedule('nope')).toBeNull()
  })

  it('writes each shape back', () => {
    const base = { minute: 5, hour: 7, weekdays: [1, 5], dayOfMonth: 20 }
    expect(toCron({ ...base, frequency: 'minute' })).toBe('* * * * *')
    expect(toCron({ ...base, frequency: 'hour' })).toBe('5 * * * *')
    expect(toCron({ ...base, frequency: 'day' })).toBe('5 7 * * *')
    expect(toCron({ ...base, frequency: 'week' })).toBe('5 7 * * 1,5')
    expect(toCron({ ...base, frequency: 'month' })).toBe('5 7 20 * *')
  })
})

describe('describeCron', () => {
  const say = (expression: string) => describeCron(expression, defaultCronInputLabels, 'en-GB')

  it.each([
    ['* * * * *', 'Every minute'],
    ['15 * * * *', 'Every hour at minute 15'],
    ['0 9 * * *', 'Every day at 09:00'],
    ['0 9 * * 1,5', 'Every Monday and Friday at 09:00'],
    ['0 9 * * 1-5', 'Every Monday–Friday at 09:00'],
    ['0 9 * * 0,1', 'Every Monday and Sunday at 09:00'],
    ['0 9 * * *', 'Every day at 09:00'],
    ['0 9 * * 0-6', 'Every day at 09:00'],
    ['30 18 1 * *', 'Every month on day 1 at 18:30'],
    ['*/15 9-17 * * 1-5', 'Every 15 minutes, during hours 9–17, on Monday–Friday'],
    ['0 0,12 * * *', 'At 00:00 and 12:00'],
    ['0 */2 * * *', 'At minute 0, every 2 hours'],
    ['5,10,20 * * * *', 'At minute 5, 10 and 20'],
    ['* 9 * * *', 'Every minute, during hours 9'],
    ['0 0 1 1 *', 'At 00:00, on day 1 of the month, in January'],
    ['0 0 */2 * *', 'At 00:00, every 2 days'],
    ['0 12 * JUN-AUG SAT,SUN', 'At 12:00, on Saturday and Sunday, in June–August'],
  ])('%s reads "%s"', (expression, sentence) => {
    expect(say(expression)).toBe(sentence)
  })

  it('is empty for an invalid expression', () => {
    expect(say('61 * * * *')).toBe('')
  })

  it('speaks other languages through the labels and the locale', () => {
    const es = {
      ...defaultCronInputLabels,
      everyWeekAt: (days: string, time: string) => `Cada ${days} a las ${time}`,
    }
    expect(describeCron('0 9 * * 1,5', es, 'es')).toBe('Cada lunes y viernes a las 09:00')
  })
})

describe('nextRuns', () => {
  // Monday 5 January 2026, 08:30 local time.
  const from = new Date(2026, 0, 5, 8, 30)
  const at = (...args: [number, number, number, number, number]) => new Date(...args)

  it('finds the next three runs after a time', () => {
    expect(nextRuns('0 9 * * 1,5', from)).toEqual([
      at(2026, 0, 5, 9, 0),
      at(2026, 0, 9, 9, 0),
      at(2026, 0, 12, 9, 0),
    ])
  })

  it('starts strictly after the given minute', () => {
    expect(nextRuns('*/15 * * * *', from)).toEqual([
      at(2026, 0, 5, 8, 45),
      at(2026, 0, 5, 9, 0),
      at(2026, 0, 5, 9, 15),
    ])
    expect(nextRuns('*/15 * * * *', new Date(2026, 0, 5, 8, 30, 40))[0]).toEqual(
      at(2026, 0, 5, 8, 45),
    )
  })

  it('crosses months and years', () => {
    expect(nextRuns('30 6 1 JAN,jul *', from)).toEqual([
      at(2026, 6, 1, 6, 30),
      at(2027, 0, 1, 6, 30),
      at(2027, 6, 1, 6, 30),
    ])
    expect(nextRuns('0 0 1 1 *', new Date(2026, 11, 31, 23, 59), 1)).toEqual([at(2027, 0, 1, 0, 0)])
  })

  it('reaches leap days years away', () => {
    expect(nextRuns('0 0 29 2 *', from)).toEqual([
      at(2028, 1, 29, 0, 0),
      at(2032, 1, 29, 0, 0),
      at(2036, 1, 29, 0, 0),
    ])
  })

  it('gives nothing for a date that never comes, or an invalid expression', () => {
    expect(nextRuns('0 0 30 2 *', from)).toEqual([])
    expect(nextRuns('bad', from)).toEqual([])
  })

  // Thursday 1 January 2026.
  const newYear = new Date(2026, 0, 1, 0, 0)

  it('runs on either the day of month or the weekday when both are set', () => {
    expect(nextRuns('0 12 13 * 5', newYear)).toEqual([
      at(2026, 0, 2, 12, 0),
      at(2026, 0, 9, 12, 0),
      at(2026, 0, 13, 12, 0),
    ])
  })

  it('needs both when one of them starts with a star', () => {
    // Odd days that are also Fridays.
    expect(nextRuns('0 12 */2 * 5', newYear)).toEqual([
      at(2026, 0, 9, 12, 0),
      at(2026, 0, 23, 12, 0),
      at(2026, 1, 13, 12, 0),
    ])
  })

  it('returns as many as asked', () => {
    expect(nextRuns('* * * * *', from, 5)).toHaveLength(5)
  })
})

describe('CronInput', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  const expression = () => screen.getByRole('textbox', { name: 'Cron expression' })
  const sentence = (container: HTMLElement) =>
    container.querySelector('[data-slot=cron-input-sentence]')?.textContent

  it('shows the schedule as pickers, an expression and a sentence', () => {
    const { container } = render(<CronInput locale="en-GB" />)
    expect((expression() as HTMLInputElement).value).toBe('0 9 * * 1')
    expect(sentence(container)).toBe('Every Monday at 09:00')
    expect(screen.getByRole('combobox', { name: 'Frequency' }).textContent).toBe('Every week')
    expect(screen.getByRole('button', { name: 'Monday' }).getAttribute('aria-pressed')).toBe('true')
  })

  it('adds a weekday from the toggles', async () => {
    const onValueChange = vi.fn()
    const { container } = render(<CronInput locale="en-GB" onValueChange={onValueChange} />)
    await userEvent.click(screen.getByRole('button', { name: 'Friday' }))
    expect(onValueChange).toHaveBeenLastCalledWith('0 9 * * 1,5')
    expect((expression() as HTMLInputElement).value).toBe('0 9 * * 1,5')
    expect(sentence(container)).toBe('Every Monday and Friday at 09:00')
  })

  it('keeps the last weekday on', async () => {
    const onValueChange = vi.fn()
    render(<CronInput locale="en-GB" onValueChange={onValueChange} />)
    await userEvent.click(screen.getByRole('button', { name: 'Monday' }))
    expect(onValueChange).not.toHaveBeenCalled()
  })

  it('takes a typed expression once it is valid, and flags it until then', () => {
    const onValueChange = vi.fn()
    const { container } = render(<CronInput locale="en-GB" onValueChange={onValueChange} />)
    fireEvent.change(expression(), { target: { value: '*/5 * *' } })
    expect(expression().getAttribute('aria-invalid')).toBe('true')
    expect(screen.getByText(defaultCronInputLabels.invalid)).toBeTruthy()
    expect(onValueChange).not.toHaveBeenCalled()
    fireEvent.change(expression(), { target: { value: '*/5  * * * *' } })
    expect(expression().getAttribute('aria-invalid')).toBeNull()
    expect(onValueChange).toHaveBeenLastCalledWith('*/5 * * * *')
    expect(sentence(container)).toBe('Every 5 minutes')
    expect(screen.getByRole('combobox', { name: 'Frequency' }).textContent).toBe('Custom')
  })

  it('switches pickers when the expression fits another shape', () => {
    render(<CronInput locale="en-GB" />)
    fireEvent.change(expression(), { target: { value: '0 8 15 * *' } })
    expect(screen.getByRole('combobox', { name: 'Frequency' }).textContent).toBe('Every month')
    expect(screen.getByRole('combobox', { name: 'Day of the month' }).textContent).toBe('15')
  })

  it('follows a controlled value', () => {
    const { container, rerender } = render(<CronInput locale="en-GB" value="0 9 * * *" />)
    rerender(<CronInput locale="en-GB" value="30 18 1 * *" />)
    expect((expression() as HTMLInputElement).value).toBe('30 18 1 * *')
    expect(sentence(container)).toBe('Every month on day 1 at 18:30')
  })

  it('lists the next three runs', () => {
    vi.useFakeTimers({ now: new Date(2026, 0, 5, 8, 30), toFake: ['Date'] })
    render(<CronInput locale="en-GB" defaultValue="0 9 * * 1,5" />)
    const runs = screen.getAllByRole('listitem').map((li) => li.querySelector('time'))
    expect(runs.map((t) => t?.getAttribute('datetime'))).toEqual([
      new Date(2026, 0, 5, 9).toISOString(),
      new Date(2026, 0, 9, 9).toISOString(),
      new Date(2026, 0, 12, 9).toISOString(),
    ])
  })

  it('says when it never runs', () => {
    render(<CronInput locale="en-GB" defaultValue="0 0 30 2 *" />)
    expect(screen.getByText('It never runs.')).toBeTruthy()
  })

  it('takes labels from a provider', () => {
    const { container } = render(
      <LabelsProvider
        labels={{
          'cron-input': {
            expression: 'Expresión cron',
            everyWeekAt: (days: string, time: string) => `Cada ${days} a las ${time}`,
          },
        }}
      >
        <CronInput locale="es" />
      </LabelsProvider>,
    )
    expect(screen.getByRole('textbox', { name: 'Expresión cron' })).toBeTruthy()
    expect(sentence(container)).toBe('Cada lunes a las 09:00')
  })
})
