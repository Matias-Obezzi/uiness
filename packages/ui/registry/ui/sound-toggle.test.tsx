import { act, fireEvent, render, screen } from '@testing-library/react'
import { isSoundEnabled, setSoundEnabled } from '@uiness/sound'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { SoundToggle } from './sound-toggle'

afterEach(() => {
  act(() => setSoundEnabled(false))
  localStorage.clear()
  vi.unstubAllGlobals()
})

describe('SoundToggle', () => {
  it('is a toggle button, off until pressed', () => {
    render(<SoundToggle />)
    const button = screen.getByRole('button', { name: 'Interface sounds' })
    expect(button.getAttribute('aria-pressed')).toBe('false')
    expect(button.dataset.slot).toBe('sound-toggle')
  })

  it('turns sounds on and off for the page and keeps the choice', () => {
    render(<SoundToggle />)
    const button = screen.getByRole('button')
    fireEvent.click(button)
    expect(button.getAttribute('aria-pressed')).toBe('true')
    expect(isSoundEnabled()).toBe(true)
    expect(localStorage.getItem('uiness:sound')).toBe('on')
    fireEvent.click(button)
    expect(button.getAttribute('aria-pressed')).toBe('false')
    expect(isSoundEnabled()).toBe(false)
  })

  it('answers with a sound when turned on, only then', () => {
    const made: unknown[] = []
    vi.stubGlobal(
      'AudioContext',
      class {
        state = 'running'
        currentTime = 0
        destination = {}
        constructor() {
          made.push(this)
        }
        createGain = () => ({
          connect() {},
          gain: {
            setValueAtTime() {},
            linearRampToValueAtTime() {},
            exponentialRampToValueAtTime() {},
          },
        })
        createOscillator = () => ({
          connect() {},
          start() {},
          stop() {},
          frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {} },
        })
      },
    )
    render(<SoundToggle />)
    fireEvent.click(screen.getByRole('button'))
    expect(made).toHaveLength(1)
  })

  it('follows changes made elsewhere', () => {
    render(<SoundToggle />)
    act(() => setSoundEnabled(true))
    expect(screen.getByRole('button').getAttribute('aria-pressed')).toBe('true')
  })

  it('takes a visible label and other words', () => {
    const { rerender } = render(<SoundToggle labels={{ sounds: 'Sonidos' }} />)
    expect(screen.getByRole('button', { name: 'Sonidos' })).toBeTruthy()
    rerender(<SoundToggle>Sounds</SoundToggle>)
    expect(screen.getByRole('button', { name: 'Sounds' })).toBeTruthy()
  })
})
