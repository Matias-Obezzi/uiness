import { act, fireEvent, render, renderHook, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { CookieConsent, openConsentPreferences, useConsent } from './cookie-consent'

const stored = () => JSON.parse(window.localStorage.getItem('uiness-consent') ?? 'null')

describe('CookieConsent', () => {
  afterEach(() => {
    window.localStorage.clear()
  })

  it('records "Reject all" and does not ask again', () => {
    const onConsentChange = vi.fn()
    const { unmount } = render(<CookieConsent onConsentChange={onConsentChange} />)
    const banner = screen.getByRole('region', { name: 'Cookie consent' })
    fireEvent.click(screen.getByRole('button', { name: 'Reject all' }))
    expect(onConsentChange).toHaveBeenCalledWith({
      necessary: true,
      analytics: false,
      marketing: false,
    })
    expect(banner.isConnected).toBe(false)
    expect(stored()).toMatchObject({ version: 1, consent: { analytics: false } })
    unmount()

    render(<CookieConsent />)
    expect(screen.queryByRole('region')).toBeNull()
  })

  // Accepting and rejecting look the same, so neither is the easy way out.
  it('gives "Accept all" and "Reject all" the same weight', () => {
    render(<CookieConsent />)
    const accept = screen.getByRole('button', { name: 'Accept all' })
    const reject = screen.getByRole('button', { name: 'Reject all' })
    expect(accept.className).toBe(reject.className)
  })

  it('saves a custom choice from the preferences dialog', () => {
    const onConsentChange = vi.fn()
    render(<CookieConsent onConsentChange={onConsentChange} />)
    fireEvent.click(screen.getByRole('button', { name: 'Customize' }))
    const dialog = screen.getByRole('dialog', { name: 'Cookie preferences' })
    const necessary = screen.getByRole('switch', { name: 'Necessary' })
    expect(necessary.getAttribute('aria-checked')).toBe('true')
    expect(necessary.hasAttribute('disabled')).toBe(true)
    fireEvent.click(screen.getByRole('switch', { name: 'Analytics' }))
    fireEvent.click(screen.getByRole('button', { name: 'Save preferences' }))
    expect(onConsentChange).toHaveBeenCalledWith({
      necessary: true,
      analytics: true,
      marketing: false,
    })
    expect(dialog.isConnected).toBe(false)
  })

  it('reopens the preferences with the saved choice', () => {
    render(<CookieConsent />)
    fireEvent.click(screen.getByRole('button', { name: 'Accept all' }))
    act(() => openConsentPreferences())
    expect(screen.getByRole('switch', { name: 'Marketing' }).getAttribute('aria-checked')).toBe(
      'true',
    )
  })

  it('asks again when the version changes', () => {
    window.localStorage.setItem(
      'uiness-consent',
      JSON.stringify({ version: 1, consent: { necessary: true, analytics: true }, date: '' }),
    )
    const { result } = renderHook(() => useConsent())
    expect(result.current).toMatchObject({ analytics: true })
    render(<CookieConsent version={2} />)
    expect(screen.getByRole('region', { name: 'Cookie consent' })).toBeTruthy()
    expect(result.current).toBeNull()
  })

  it('updates useConsent when the person decides', () => {
    const { result } = renderHook(() => useConsent())
    expect(result.current).toBeNull()
    render(<CookieConsent categories={[{ id: 'video', title: 'Videos' }]} />)
    fireEvent.click(screen.getByRole('button', { name: 'Accept all' }))
    expect(result.current).toEqual({ necessary: true, video: true })
  })
})
