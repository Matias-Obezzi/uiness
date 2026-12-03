import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { AspectRatio } from './aspect-ratio'
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from './input-group'
import { Item, ItemContent, ItemTitle } from './item'
import { NativeSelect } from './native-select'

describe('AspectRatio', () => {
  it('keeps the ratio with CSS and lets a style override it', () => {
    render(<AspectRatio ratio={16 / 9} data-testid="box" />)
    expect(screen.getByTestId('box').style.aspectRatio).toMatch(/^1.777/)
    render(<AspectRatio ratio={2} style={{ aspectRatio: '1' }} data-testid="over" />)
    expect(screen.getByTestId('over').style.aspectRatio).toBe('1 / 1')
  })
})

describe('NativeSelect', () => {
  it('is the real select, so the value and form behave natively', async () => {
    const onChange = vi.fn()
    render(
      <NativeSelect aria-label="Country" size="sm" onChange={onChange}>
        <option value="ar">Argentina</option>
        <option value="uy">Uruguay</option>
      </NativeSelect>,
    )
    const select = screen.getByRole('combobox', { name: 'Country' }) as HTMLSelectElement
    expect(select.dataset.size).toBe('sm')
    await userEvent.selectOptions(select, 'uy')
    expect(select.value).toBe('uy')
    expect(onChange).toHaveBeenCalled()
  })
})

describe('InputGroup', () => {
  it('focuses the input from a click on the addon, but not from its buttons', async () => {
    const onClick = vi.fn()
    render(
      <InputGroup>
        <InputGroupInput aria-label="Search" />
        <InputGroupAddon>
          <span>Find</span>
        </InputGroupAddon>
        <InputGroupAddon align="inline-end">
          <InputGroupButton onClick={onClick}>Go</InputGroupButton>
        </InputGroupAddon>
      </InputGroup>,
    )
    const input = screen.getByRole('textbox', { name: 'Search' })
    expect(screen.getByRole('group')).toBeTruthy()

    await userEvent.click(screen.getByText('Find'))
    expect(document.activeElement).toBe(input)

    const go = screen.getByRole('button', { name: 'Go' })
    expect(go.getAttribute('type')).toBe('button')
    await userEvent.click(go)
    expect(onClick).toHaveBeenCalled()
    expect(document.activeElement).toBe(go)
  })
})

describe('Item', () => {
  it('becomes the link it is given with asChild', () => {
    render(
      <Item asChild variant="outline">
        <a href="/settings">
          <ItemContent>
            <ItemTitle>Settings</ItemTitle>
          </ItemContent>
        </a>
      </Item>,
    )
    const link = screen.getByRole('link', { name: 'Settings' })
    expect(link.dataset.slot).toBe('item')
    expect(link.dataset.variant).toBe('outline')
  })
})
