import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { MorphSelect } from './morph-select'

const fruits = [
  { value: 'apple', label: 'Apple' },
  { value: 'banana', label: 'Banana', disabled: true },
  { value: 'cherry', label: 'Cherry' },
  { value: 'coconut', label: 'Coconut' },
]

const combobox = () => screen.getByRole('combobox')
const activeLabel = () =>
  document.getElementById(combobox().getAttribute('aria-activedescendant') ?? '')?.textContent

describe('MorphSelect', () => {
  it('opens on a press and takes a choice', async () => {
    const user = userEvent.setup()
    const onValueChange = vi.fn()
    render(
      <form>
        <MorphSelect
          aria-label="Fruit"
          name="fruit"
          options={fruits}
          onValueChange={onValueChange}
        />
      </form>,
    )
    expect(combobox().textContent).toBe('Select an option')
    expect(combobox().getAttribute('aria-expanded')).toBe('false')

    await user.click(combobox())
    expect(combobox().getAttribute('aria-expanded')).toBe('true')
    expect(screen.getByRole('listbox').getAttribute('aria-label')).toBe('Fruit')

    await user.click(screen.getByRole('option', { name: 'Cherry' }))
    expect(onValueChange).toHaveBeenCalledWith('cherry')
    expect(screen.queryByRole('listbox')).toBeNull()
    expect(combobox().textContent).toBe('Cherry')
    const hidden = document.querySelector('input[name=fruit]') as HTMLInputElement
    expect(hidden.value).toBe('cherry')
  })

  it('moves with the arrows past disabled options, chooses with Enter and closes on Escape', async () => {
    const user = userEvent.setup()
    render(<MorphSelect aria-label="Fruit" options={fruits} />)
    combobox().focus()

    await user.keyboard('{ArrowDown}')
    expect(activeLabel()).toBe('Apple')
    await user.keyboard('{ArrowDown}')
    expect(activeLabel()).toBe('Cherry')
    await user.keyboard('{End}{Enter}')
    expect(combobox().textContent).toBe('Coconut')
    expect(document.activeElement).toBe(combobox())

    await user.keyboard('{ArrowDown}')
    expect(activeLabel()).toBe('Coconut')
    expect(screen.getByRole('option', { name: 'Coconut' }).getAttribute('aria-selected')).toBe(
      'true',
    )
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('listbox')).toBeNull()
  })

  it('jumps to what is typed, and cycles on the same letter', async () => {
    const user = userEvent.setup()
    render(<MorphSelect aria-label="Fruit" options={fruits} />)
    combobox().focus()

    await user.keyboard('co')
    expect(activeLabel()).toBe('Coconut')
    await user.keyboard('{Escape}')
    await new Promise((resolve) => setTimeout(resolve, 600))
    await user.keyboard('c')
    expect(activeLabel()).toBe('Cherry')
    await user.keyboard('c')
    expect(activeLabel()).toBe('Coconut')
  })

  it('closes on a press outside and does nothing when disabled', async () => {
    const user = userEvent.setup()
    const { rerender } = render(<MorphSelect aria-label="Fruit" options={fruits} />)
    await user.click(combobox())
    await user.click(document.body)
    expect(screen.queryByRole('listbox')).toBeNull()

    rerender(<MorphSelect aria-label="Fruit" options={fruits} disabled />)
    await user.click(combobox())
    expect(screen.queryByRole('listbox')).toBeNull()
  })
})
