import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { BulletChart, type BulletChartDatum, bulletBand } from './bullet-chart'

const data: BulletChartDatum[] = [
  {
    label: 'Revenue',
    value: 270,
    target: 250,
    ranges: [150, 225, 300],
  },
  { label: 'Churn', value: 4, ranges: [5, 8, 10] },
]

describe('bulletBand', () => {
  it('puts a value in the band whose upper edge it reaches', () => {
    expect(bulletBand(10, [20, 40, 60])).toBe(0)
    expect(bulletBand(20, [20, 40, 60])).toBe(0)
    expect(bulletBand(30, [20, 40, 60])).toBe(1)
    expect(bulletBand(90, [20, 40, 60])).toBe(2)
  })
})

describe('BulletChart', () => {
  it('reads every row out in words, with its band and target', () => {
    render(<BulletChart data={data} locale="en-US" />)
    expect(screen.getByRole('list', { name: 'Bullet chart of 2 measures' })).toBeTruthy()
    expect(screen.getAllByRole('listitem').map((r) => r.getAttribute('aria-label'))).toEqual([
      'Revenue: 270, Good, target 250',
      'Churn: 4, Poor',
    ])
  })

  it('draws the bar and the target on the row scale', () => {
    const { container } = render(<BulletChart data={data} locale="en-US" />)
    const bar = container.querySelector<HTMLElement>('[data-slot=bullet-chart-bar]')
    const target = container.querySelector<HTMLElement>('[data-slot=bullet-chart-target]')
    expect(bar?.style.width).toBe('90%')
    expect(target?.style.left).toBe(`${(250 / 300) * 100}%`)
  })

  it('moves between rows with the arrow keys, one tab stop for all', async () => {
    render(<BulletChart data={data} locale="en-US" />)
    const rows = screen.getAllByRole('listitem')
    expect(rows.map((r) => r.tabIndex)).toEqual([0, -1])
    act(() => rows[0]?.focus())
    await userEvent.keyboard('{ArrowDown}')
    expect(document.activeElement).toBe(rows[1])
    await userEvent.keyboard('{Home}')
    expect(document.activeElement).toBe(rows[0])
  })

  it('formats each row with its own options', () => {
    render(
      <BulletChart
        data={[
          { label: 'Churn', value: 0.04, ranges: [0.05, 0.08, 0.1], format: { style: 'percent' } },
        ]}
        locale="en-US"
      />,
    )
    expect(screen.getByRole('listitem').getAttribute('aria-label')).toBe('Churn: 4%, Poor')
  })

  it('shows the empty state without rows', () => {
    render(<BulletChart data={[]} empty="Nothing yet" />)
    expect(screen.getByText('Nothing yet')).toBeTruthy()
  })
})
