import { render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { VoiceOrb } from './voice-orb'

const realMatchMedia = window.matchMedia
afterEach(() => {
  window.matchMedia = realMatchMedia
})

describe('VoiceOrb', () => {
  it('is an image named after its state', () => {
    const { rerender } = render(<VoiceOrb />)
    expect(screen.getByRole('img').getAttribute('aria-label')).toBe('Voice assistant, idle')
    rerender(<VoiceOrb state="thinking" labels={{ thinking: 'Pensando' }} />)
    const orb = screen.getByRole('img', { name: 'Pensando' })
    expect(orb.dataset.state).toBe('thinking')
    expect(orb.querySelector('canvas')).toBeTruthy()
  })

  it('is a still gradient with reduced motion', () => {
    window.matchMedia = ((query: string) => ({
      matches: query.includes('reduce'),
      addEventListener() {},
      removeEventListener() {},
    })) as unknown as typeof window.matchMedia
    render(<VoiceOrb state="speaking" level={0.8} />)
    const orb = screen.getByRole('img', { name: 'Voice assistant, speaking' })
    expect(orb.querySelector('canvas')).toBeNull()
    expect(orb.querySelector('[data-slot=voice-orb-still]')).toBeTruthy()
  })
})
