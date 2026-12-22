import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Team02 } from './team-02'
import { Team03 } from './team-03'
import { Team04 } from './team-04'
import { Team05 } from './team-05'

describe('Team02', () => {
  // 12:00 UTC: 13:00 in Berlin and Lagos, 09:00 in Buenos Aires, 17:30 in Bangalore,
  // 12:00 in Lisbon and 07:00 in Toronto.
  const now = new Date(Date.UTC(2026, 11, 22, 12, 0))

  it('lists everyone with their local time and who is working', () => {
    render(<Team02 now={now} locale="en-US" />)
    const heading = screen.getByRole('heading', { level: 2 })
    expect(screen.getByRole('region', { name: heading.textContent ?? '' })).toBeTruthy()
    const rows = screen.getAllByRole('listitem')
    expect(rows).toHaveLength(6)
    const berlin = rows.find((r) => r.textContent?.includes('Tom Becker'))
    expect(berlin?.textContent).toMatch(/1:00\sPM, working/)
    const toronto = rows.find((r) => r.textContent?.includes('Jon Park'))
    expect(toronto?.textContent).toMatch(/7:00\sAM, off hours/)
    expect(screen.getByText('5 of 6 at their desks right now')).toBeTruthy()
  })

  it('keeps the map out of the accessibility tree and lifts a pin from the list', () => {
    const { container } = render(<Team02 now={now} />)
    expect(screen.queryByRole('img')).toBeNull()
    const row = screen.getByText('Sara Okafor').closest('li') as HTMLElement
    fireEvent.pointerEnter(row)
    expect(row.hasAttribute('data-active')).toBe(true)
    expect(container.querySelectorAll('[aria-hidden="true"] [data-active]')).toHaveLength(1)
    fireEvent.pointerLeave(row)
    expect(container.querySelectorAll('[data-active]')).toHaveLength(0)
  })
})

describe('Team03', () => {
  it('opens on the leads and expands a branch', () => {
    render(<Team03 />)
    expect(screen.getByRole('group', { name: 'Canvas' })).toBeTruthy()
    expect(screen.getByText('Mei Chen')).toBeTruthy()
    expect(screen.queryByText('Omar Haddad')).toBeNull()
    const open = screen.getByRole('button', { name: 'Show the 3 people reporting to Mei Chen' })
    expect(open.getAttribute('aria-expanded')).toBe('false')
    fireEvent.click(open)
    expect(screen.getByText('Omar Haddad')).toBeTruthy()
    const close = screen.getByRole('button', { name: 'Hide the 3 people reporting to Mei Chen' })
    expect(close.getAttribute('aria-expanded')).toBe('true')
  })

  it('collapses the whole tree under a person', () => {
    render(<Team03 />)
    fireEvent.click(screen.getByRole('button', { name: /Hide the 3 people reporting to Ana/ }))
    expect(screen.queryByText('Tom Becker')).toBeNull()
    expect(screen.getByText('Ana Ruiz')).toBeTruthy()
  })
})

describe('Team04', () => {
  it('lists every name as a link and filters by team', () => {
    render(<Team04 />)
    expect(screen.getAllByRole('link')).toHaveLength(6)
    expect(screen.getByRole('link', { name: /Priya Natarajan/ }).getAttribute('href')).toBe('#')
    const filter = screen.getByRole('radiogroup', { name: 'Filter by team' })
    expect(within(filter).getByRole('radio', { name: 'Everyone 6' })).toBeTruthy()
    fireEvent.click(within(filter).getByRole('radio', { name: 'Engineering 3' }))
    const names = screen.getAllByRole('link').map((l) => l.querySelector('span')?.textContent)
    expect(names).toEqual(['Tom Becker', 'Leo Martins', 'Mei Chen'])
  })

  it('drops the filter when everyone is in one team', () => {
    render(
      <Team04
        members={[
          { name: 'Solo', role: 'All of it', team: 'Core', photo: '/a.png', href: '/solo' },
        ]}
      />,
    )
    expect(screen.queryByRole('radiogroup')).toBeNull()
    expect(screen.getByRole('link', { name: /Solo/ }).getAttribute('href')).toBe('/solo')
  })
})

describe('Team05', () => {
  it('shows the figures, the roles with their count and the action', () => {
    const { container } = render(<Team05 />)
    expect(screen.getByText('countries')).toBeTruthy()
    const roles = screen.getByRole('heading', { level: 3 })
    expect(roles.textContent).toBe('Open roles4')
    expect(screen.getByRole('link', { name: /Product designer/ })).toBeTruthy()
    expect(screen.getByRole('link', { name: /See all roles/ })).toBeTruthy()
    // The photo wall is decoration.
    expect(container.querySelector('[data-slot="marquee-3d"]')?.getAttribute('aria-hidden')).toBe(
      'true',
    )
  })

  it('hides what is turned off', () => {
    const { container } = render(<Team05 roles={[]} stats={[]} photos={[]} action={null} />)
    expect(screen.queryByRole('link')).toBeNull()
    expect(screen.queryByRole('heading', { level: 3 })).toBeNull()
    expect(container.querySelector('[data-slot="marquee-3d"]')).toBeNull()
  })
})
