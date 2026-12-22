import { act, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Dissolve, useDissolve } from './dissolve'

const realAnimate = Element.prototype.animate

afterEach(() => {
  Element.prototype.animate = realAnimate
  for (const el of document.body.querySelectorAll('body > [aria-hidden]')) el.remove()
})

/** An `animate` whose animations end when the test says so. */
function stubAnimate() {
  let end = () => {}
  const ended = new Promise<void>((resolve) => {
    end = resolve
  })
  Element.prototype.animate = vi.fn(
    () => ({ finished: ended, cancel: vi.fn() }) as unknown as Animation,
  )
  return () => act(async () => end())
}

function Field({ onSend }: { onSend: (text: string) => void }) {
  const dissolve = useDissolve()
  return (
    <input
      aria-label="Message"
      placeholder="Say something"
      defaultValue="see you soon"
      onKeyDown={(event) => {
        if (event.key !== 'Enter') return
        dissolve(event.currentTarget)
        onSend(event.currentTarget.value)
        event.currentTarget.value = ''
      }}
    />
  )
}

describe('useDissolve', () => {
  it('lays a ghost of the words over the field, which is empty at once, and removes it after', async () => {
    const end = stubAnimate()
    const onSend = vi.fn()
    render(<Field onSend={onSend} />)
    const field = screen.getByRole('textbox', { name: 'Message' }) as HTMLInputElement
    act(() => {
      field.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
    })
    expect(onSend).toHaveBeenCalledWith('see you soon')
    expect(field.value).toBe('')
    expect(field.placeholder).toBe('')
    const ghost = document.body.querySelector('body > [aria-hidden=true]') as HTMLElement
    expect(Array.from(ghost.querySelectorAll('span')).map((s) => s.textContent)).toEqual([
      'see',
      'you',
      'soon',
    ])
    expect(ghost.textContent).toBe('see you soon')
    await end()
    expect(ghost.isConnected).toBe(false)
    expect(field.placeholder).toBe('Say something')
  })
})

describe('Dissolve', () => {
  it('renders its content, and makes it inert and calls onDone once dissolving', async () => {
    const end = stubAnimate()
    const onDone = vi.fn()
    const { rerender } = render(
      <Dissolve onDone={onDone}>
        <button type="button">Delete</button>
      </Dissolve>,
    )
    const root = screen.getByRole('button').parentElement as HTMLElement
    expect(root.hasAttribute('inert')).toBe(false)
    rerender(
      <Dissolve dissolving onDone={onDone}>
        <button type="button">Delete</button>
      </Dissolve>,
    )
    expect(root.hasAttribute('inert')).toBe(true)
    expect(root.hasAttribute('data-dissolving')).toBe(true)
    // jsdom has no canvas, so it fades instead.
    expect(onDone).not.toHaveBeenCalled()
    await end()
    expect(onDone).toHaveBeenCalledTimes(1)
    expect(root.style.opacity).toBe('0')
  })

  it('calls onDone at once where nothing can animate', () => {
    Element.prototype.animate = undefined as unknown as typeof realAnimate
    const onDone = vi.fn()
    render(<Dissolve dissolving onDone={onDone} />)
    expect(onDone).toHaveBeenCalledTimes(1)
  })
})
