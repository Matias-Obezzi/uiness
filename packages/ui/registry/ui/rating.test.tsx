import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Rating } from './rating'

const items = () => [...document.querySelectorAll<HTMLElement>('[data-slot=rating-item]')]
const item = (i: number) => items()[i] as HTMLElement
const states = () => items().map((el) => el.getAttribute('data-state'))

describe('Rating', () => {
  it('is a slider that reads out "n of max stars" and steps with the keyboard', async () => {
    const onValueChange = vi.fn()
    render(<Rating aria-label="Quality" defaultValue={3} onValueChange={onValueChange} />)
    const slider = screen.getByRole('slider', { name: 'Quality' })
    expect(slider.getAttribute('aria-valuetext')).toBe('3 of 5 stars')
    slider.focus()
    await userEvent.keyboard('{ArrowRight}')
    expect(onValueChange).toHaveBeenLastCalledWith(4)
    await userEvent.keyboard('{End}{ArrowUp}')
    expect(slider.getAttribute('aria-valuenow')).toBe('5')
    await userEvent.keyboard('{Home}')
    expect(slider.getAttribute('aria-valuetext')).toBe('0 of 5 stars')
  })

  it('takes half steps when allowed', async () => {
    render(<Rating aria-label="Quality" defaultValue={3} allowHalf />)
    const slider = screen.getByRole('slider')
    slider.focus()
    await userEvent.keyboard('{ArrowRight}')
    expect(slider.getAttribute('aria-valuenow')).toBe('3.5')
    expect(states()).toEqual(['full', 'full', 'full', 'partial', 'empty'])
  })

  it('sets the clicked value and clears it on a second click', async () => {
    const onValueChange = vi.fn()
    render(<Rating aria-label="Quality" onValueChange={onValueChange} />)
    await userEvent.click(item(3))
    expect(onValueChange).toHaveBeenLastCalledWith(4)
    await userEvent.click(item(3))
    expect(onValueChange).toHaveBeenLastCalledWith(0)
  })

  it('previews the hovered value and drops the preview when the pointer leaves', () => {
    render(<Rating aria-label="Quality" defaultValue={1} />)
    fireEvent.pointerMove(item(2))
    expect(states()).toEqual(['full', 'full', 'full', 'empty', 'empty'])
    fireEvent.pointerLeave(screen.getByRole('slider'))
    expect(states()).toEqual(['full', 'empty', 'empty', 'empty', 'empty'])
  })

  it('shows a read only value as an image, filling part of an icon', () => {
    render(<Rating readOnly value={3.7} />)
    expect(screen.queryByRole('slider')).toBeNull()
    screen.getByRole('img', { name: '3.7 of 5 stars' })
    expect(states()).toEqual(['full', 'full', 'full', 'partial', 'empty'])
    fireEvent.click(item(0))
    expect(states()[3]).toBe('partial')
  })

  it('posts the value with a form and takes other words', () => {
    render(
      <form data-testid="form">
        <Rating
          aria-label="Quality"
          name="stars"
          max={10}
          defaultValue={7}
          labels={{ value: (v, max) => `${v}/${max}` }}
        />
      </form>,
    )
    expect(new FormData(screen.getByTestId('form') as HTMLFormElement).get('stars')).toBe('7')
    expect(screen.getByRole('slider').getAttribute('aria-valuetext')).toBe('7/10')
    expect(items()).toHaveLength(10)
  })
})
