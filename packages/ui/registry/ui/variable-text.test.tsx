import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { proximity, VariableText } from './variable-text'

describe('VariableText', () => {
  it('reads the text once and splits the letters by word', () => {
    const { container } = render(<VariableText text="Hello world" />)
    const root = container.querySelector('[data-slot=variable-text]') as HTMLElement
    expect(root.querySelector('.sr-only')?.textContent).toBe('Hello world')
    const hidden = root.querySelector('[aria-hidden=true]') as HTMLElement
    expect(hidden.textContent).toBe('Hello world')
    expect(hidden.querySelectorAll('.whitespace-nowrap')).toHaveLength(2)
    expect(hidden.querySelectorAll('.whitespace-nowrap > span')).toHaveLength(10)
  })

  it('responds most under the pointer and not at all past the radius', () => {
    expect(proximity(0, 100)).toBe(1)
    expect(proximity(50, 100)).toBe(0.5)
    expect(proximity(100, 100)).toBe(0)
    expect(proximity(300, 100)).toBe(0)
  })
})
