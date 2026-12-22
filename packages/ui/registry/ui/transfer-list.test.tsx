import { act, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { TransferList } from './transfer-list'

const items = [
  { value: 'ar', label: 'Argentina' },
  { value: 'br', label: 'Brazil' },
  { value: 'cl', label: 'Chile' },
  { value: 'uy', label: 'Uruguay', disabled: true },
]

const list = (name: string) => screen.getByRole('listbox', { name })
const names = (name: string) =>
  within(list(name))
    .queryAllByRole('option')
    .map((o) => o.textContent)

describe('TransferList', () => {
  it('moves checked items across and keeps the order of items', async () => {
    const onValueChange = vi.fn()
    render(<TransferList items={items} onValueChange={onValueChange} />)
    await userEvent.click(screen.getByRole('option', { name: 'Chile' }))
    await userEvent.click(screen.getByRole('option', { name: 'Argentina' }))
    expect(screen.getByRole('option', { name: 'Chile' }).getAttribute('aria-selected')).toBe('true')
    expect(screen.getAllByText('2/4')).toHaveLength(1)
    await userEvent.click(screen.getByRole('button', { name: 'Move checked to chosen' }))
    expect(onValueChange).toHaveBeenLastCalledWith(['ar', 'cl'])
    expect(names('Chosen')).toEqual(['Argentina', 'Chile'])
    expect(names('Available')).toEqual(['Brazil', 'Uruguay'])
    expect(screen.getByRole('status').textContent).toBe('Moved 2 to Chosen.')
  })

  it('moves one with a double click, and all but the disabled ones with move all', async () => {
    render(<TransferList items={items} defaultValue={['br']} />)
    await userEvent.dblClick(screen.getByRole('option', { name: 'Brazil' }))
    expect(names('Chosen')).toEqual([])
    await userEvent.click(screen.getByRole('button', { name: 'Move all to chosen' }))
    expect(names('Chosen')).toEqual(['Argentina', 'Brazil', 'Chile'])
    expect(names('Available')).toEqual(['Uruguay'])
  })

  it('moves all of what the search left showing', async () => {
    render(<TransferList items={items} />)
    await userEvent.type(screen.getByRole('searchbox', { name: 'Search Available' }), 'il')
    expect(names('Available')).toEqual(['Brazil', 'Chile'])
    await userEvent.click(screen.getByRole('button', { name: 'Move all to chosen' }))
    expect(names('Chosen')).toEqual(['Brazil', 'Chile'])
  })

  it('works from the keyboard', async () => {
    render(<TransferList items={items} />)
    const available = list('Available')
    act(() => available.focus())
    // Focus lights up the first item; arrows move, Space checks, Enter moves the lit one.
    expect(available.getAttribute('aria-activedescendant')).toBe(
      screen.getByRole('option', { name: 'Argentina' }).id,
    )
    await userEvent.keyboard('{ArrowDown}{Enter}')
    expect(names('Chosen')).toEqual(['Brazil'])
    expect(available.getAttribute('aria-activedescendant')).toBe(
      screen.getByRole('option', { name: 'Chile' }).id,
    )
    await userEvent.keyboard(' ')
    expect(screen.getByRole('option', { name: 'Chile' }).getAttribute('aria-selected')).toBe('true')
    fireEvent.keyDown(available, { key: 'a', ctrlKey: true })
    expect(
      screen.getByRole('checkbox', { name: 'Check all in Available' }).getAttribute('aria-checked'),
    ).toBe('true')
  })

  it('follows a controlled value and posts it with a form', async () => {
    function Controlled() {
      const [value, setValue] = useState(['ar'])
      return (
        <form aria-label="f">
          <TransferList items={items} value={value} onValueChange={setValue} name="countries" />
        </form>
      )
    }
    render(<Controlled />)
    await userEvent.click(screen.getByRole('checkbox', { name: 'Check all in Available' }))
    await userEvent.click(screen.getByRole('button', { name: 'Move checked to chosen' }))
    const form = screen.getByRole('form') as HTMLFormElement
    expect(new FormData(form).getAll('countries')).toEqual(['ar', 'br', 'cl'])
  })
})
