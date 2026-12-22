import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Cascader } from './cascader'

const options = [
  {
    value: 'es',
    label: 'Spain',
    children: [
      {
        value: 'ct',
        label: 'Catalonia',
        children: [
          { value: 'bcn', label: 'Barcelona' },
          { value: 'gir', label: 'Girona' },
        ],
      },
      { value: 'md', label: 'Madrid', children: [{ value: 'mad', label: 'Madrid' }] },
    ],
  },
  {
    value: 'ar',
    label: 'Argentina',
    children: [{ value: 'cba', label: 'Córdoba', children: [{ value: 'cc', label: 'Córdoba' }] }],
  },
  { value: 'xx', label: 'Closed', disabled: true },
]

const trigger = () => screen.getByRole('combobox', { name: /Place|\// })
const columns = () => screen.getAllByRole('listbox')

describe('Cascader', () => {
  it('opens columns on hover and picks a final option', async () => {
    const onValueChange = vi.fn()
    render(<Cascader aria-label="Place" options={options} onValueChange={onValueChange} />)
    await userEvent.click(trigger())
    await userEvent.hover(await screen.findByRole('option', { name: 'Spain' }))
    await userEvent.hover(
      within(columns()[1] as HTMLElement).getByRole('option', { name: 'Catalonia' }),
    )
    expect(columns()).toHaveLength(3)
    await userEvent.click(screen.getByRole('option', { name: 'Barcelona' }))
    expect(onValueChange).toHaveBeenLastCalledWith(
      ['es', 'ct', 'bcn'],
      [options[0], options[0]?.children?.[0], options[0]?.children?.[0]?.children?.[0]],
    )
    expect(screen.queryByRole('listbox')).toBeNull()
    expect(trigger().textContent).toBe('Spain / Catalonia / Barcelona')
  })

  it('works with the arrow keys', async () => {
    const onValueChange = vi.fn()
    render(<Cascader aria-label="Place" options={options} onValueChange={onValueChange} />)
    await userEvent.click(trigger())
    const search = await screen.findByRole('combobox', { name: 'Search…' })
    await userEvent.keyboard('{ArrowDown}{ArrowDown}')
    expect(search.getAttribute('aria-activedescendant')).toBe(
      screen.getByRole('option', { name: 'Argentina' }).id,
    )
    // Disabled options are skipped.
    await userEvent.keyboard('{ArrowDown}')
    expect(search.getAttribute('aria-activedescendant')).toBe(
      screen.getByRole('option', { name: 'Argentina' }).id,
    )
    await userEvent.keyboard('{ArrowUp}{ArrowRight}{ArrowDown}{ArrowLeft}')
    expect(columns()).toHaveLength(2)
    expect(search.getAttribute('aria-activedescendant')).toBe(
      screen.getByRole('option', { name: 'Spain' }).id,
    )
    await userEvent.keyboard('{ArrowRight}{ArrowRight}{ArrowDown}{Enter}')
    expect(onValueChange).toHaveBeenLastCalledWith(['es', 'ct', 'gir'], expect.any(Array))
  })

  it('finds final options by any part of their path', async () => {
    const onValueChange = vi.fn()
    render(<Cascader aria-label="Place" options={options} onValueChange={onValueChange} />)
    await userEvent.click(trigger())
    await userEvent.type(await screen.findByRole('combobox', { name: 'Search…' }), 'cata')
    const found = screen.getAllByRole('option').map((o) => o.textContent)
    expect(found).toEqual(['Spain / Catalonia / Barcelona', 'Spain / Catalonia / Girona'])
    await userEvent.keyboard('{ArrowDown}{Enter}')
    expect(onValueChange).toHaveBeenLastCalledWith(['es', 'ct', 'gir'], expect.any(Array))
  })

  it('reopens on the picked path and posts the last value', async () => {
    render(
      <form aria-label="f">
        <Cascader
          aria-label="Place"
          options={options}
          defaultValue={['ar', 'cba', 'cc']}
          name="city"
        />
      </form>,
    )
    expect(new FormData(screen.getByRole('form') as HTMLFormElement).get('city')).toBe('cc')
    await userEvent.click(trigger())
    expect(await screen.findAllByRole('listbox')).toHaveLength(3)
    const city = screen.getAllByRole('option', { name: 'Córdoba' }).at(-1)
    expect(city?.getAttribute('aria-selected')).toBe('true')
  })
})
