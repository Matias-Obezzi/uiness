import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { MaskInput } from './mask-input'

const field = () => screen.getByRole('textbox') as HTMLInputElement
const ghost = (container: HTMLElement) =>
  container.querySelector('[data-slot=mask-input-ghost]')?.lastElementChild?.textContent

describe('MaskInput', () => {
  it('lays digits into the pattern and reports raw and formatted values', async () => {
    const onValueChange = vi.fn()
    const { container } = render(
      <MaskInput mask="(999) 999-9999" aria-label="Phone" onValueChange={onValueChange} />,
    )
    await userEvent.type(field(), '555x1234')
    expect(field().value).toBe('(555) 123-4')
    expect(onValueChange).toHaveBeenLastCalledWith('5551234', '(555) 123-4', false)
    expect(ghost(container)).toBe('___')
    await userEvent.type(field(), '567')
    expect(onValueChange).toHaveBeenLastCalledWith('5551234567', '(555) 123-4567', true)
  })

  it('reads a pasted formatted value the same as raw digits', async () => {
    const onValueChange = vi.fn()
    render(<MaskInput mask="+1 (999) 999-9999" aria-label="Phone" onValueChange={onValueChange} />)
    field().focus()
    await userEvent.paste('+1 (555) 123-4567')
    expect(field().value).toBe('+1 (555) 123-4567')
    expect(onValueChange).toHaveBeenLastCalledWith('5551234567', '+1 (555) 123-4567', true)
  })

  it('takes letters and digits where the pattern says, and custom tokens', async () => {
    render(<MaskInput mask="aaa-999" aria-label="Plate" />)
    await userEvent.type(field(), 'ab1c234')
    expect(field().value).toBe('abc-234')
    const { unmount } = render(
      <MaskInput mask="#hhhhhh" tokens={{ h: /[0-9a-f]/i }} aria-label="Color" />,
    )
    const color = screen.getByRole('textbox', { name: 'Color' }) as HTMLInputElement
    await userEvent.type(color, 'ff00zz88')
    expect(color.value).toBe('#ff0088')
    unmount()
  })

  it('keeps the caret in place when typing in the middle', async () => {
    render(<MaskInput mask="99/99/9999" aria-label="Date" defaultValue="1203" />)
    expect(field().value).toBe('12/03')
    // Caret after "1" in "1|2/03". It lands past the slash, ready for the next digit.
    await userEvent.type(field(), '0', { initialSelectionStart: 1, initialSelectionEnd: 1 })
    expect(field().value).toBe('10/20/3')
    expect(field().selectionStart).toBe(3)
  })

  it('deletes the character before a literal on Backspace', async () => {
    render(<MaskInput mask="(999) 999-9999" aria-label="Phone" defaultValue="5551234" />)
    expect(field().value).toBe('(555) 123-4')
    // Caret right after ") " in "(555) |123-4".
    await userEvent.type(field(), '{Backspace}', {
      initialSelectionStart: 6,
      initialSelectionEnd: 6,
    })
    expect(field().value).toBe('(551) 234')
    expect(field().selectionStart).toBe(3)
  })

  it('follows a controlled raw value', () => {
    const { rerender } = render(<MaskInput mask="+1 999" aria-label="Code" value="123" />)
    expect(field().value).toBe('+1 123')
    rerender(<MaskInput mask="+1 999" aria-label="Code" value="9" />)
    expect(field().value).toBe('+1 9')
  })

  it('blocks a form while half filled, and posts the formatted text', () => {
    render(
      <form aria-label="f">
        <MaskInput mask="99-99" aria-label="Code" name="code" required />
      </form>,
    )
    const form = screen.getByRole('form') as HTMLFormElement
    expect(form.checkValidity()).toBe(false)
    fireEvent.change(field(), { target: { value: '12' } })
    expect(field().validationMessage).toBe('Fill in the whole pattern.')
    fireEvent.change(field(), { target: { value: '1234' } })
    expect(form.checkValidity()).toBe(true)
    expect(new FormData(form).get('code')).toBe('12-34')
  })
})
