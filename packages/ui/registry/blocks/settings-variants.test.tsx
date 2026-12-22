import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { Settings02 } from './settings-02'
import { Settings03 } from './settings-03'
import { Settings04 } from './settings-04'
import { maskKey, Settings05 } from './settings-05'

let dark = false
beforeAll(() => {
  window.matchMedia = ((query: string) => ({
    matches: query.includes('dark') && dark,
    media: query,
    onchange: null,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
    dispatchEvent: () => false,
  })) as typeof window.matchMedia
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver
})

describe('Settings02', () => {
  it('previews changes live and only saves them from the unsaved bar', async () => {
    const onSave = vi.fn()
    render(<Settings02 onSave={onSave} />)
    const preview = screen.getByRole('img', { name: /Preview/ })
    expect(preview.dataset.theme).toBe('light')
    expect(screen.queryByText('You have unsaved changes')).toBeNull()

    await userEvent.click(screen.getByRole('radio', { name: 'Dark' }))
    expect(preview.dataset.theme).toBe('dark')
    await userEvent.click(screen.getByRole('radio', { name: 'Rose' }))
    expect(preview.style.getPropertyValue('--pv-accent')).toBe('#e11d48')

    screen.getByText('You have unsaved changes')
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(onSave).toHaveBeenCalledWith({
      theme: 'dark',
      accent: 'rose',
      density: 'comfortable',
      fontSize: 14,
    })
    await screen.findByText('Appearance saved')
    expect(screen.queryByText('You have unsaved changes')).toBeNull()
  })

  it('resets to what was saved', async () => {
    render(<Settings02 />)
    await userEvent.click(screen.getByRole('radio', { name: 'Compact' }))
    await userEvent.click(screen.getByRole('button', { name: 'Reset' }))
    expect(screen.getByRole('radio', { name: 'Comfortable' }).getAttribute('aria-checked')).toBe(
      'true',
    )
    expect(screen.queryByText('You have unsaved changes')).toBeNull()
  })

  it('follows the system theme on System', () => {
    dark = true
    render(<Settings02 />)
    expect(screen.getByRole('img', { name: /Preview/ }).dataset.theme).toBe('dark')
    dark = false
  })
})

describe('Settings03', () => {
  it('toggles a cell and saves the matrix', async () => {
    const onSave = vi.fn()
    render(<Settings03 onSave={onSave} />)
    const cell = screen.getByRole('checkbox', { name: 'Comments by Email' })
    expect(cell.getAttribute('aria-checked')).toBe('false')
    await userEvent.click(cell)
    expect(cell.getAttribute('aria-checked')).toBe('true')
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(onSave.mock.calls[0]?.[0].matrix.comments).toEqual(['push', 'email'])
  })

  it('pauses a channel without losing its choices, and keeps required ones on', async () => {
    render(<Settings03 />)
    const sms = screen.getByRole('switch', { name: 'Send by SMS' })
    expect(screen.getByRole('checkbox', { name: 'Mentions by SMS' })).toHaveProperty(
      'disabled',
      true,
    )
    await userEvent.click(sms)
    expect(screen.getByRole('checkbox', { name: 'Mentions by SMS' })).toHaveProperty(
      'disabled',
      false,
    )

    await userEvent.click(screen.getByRole('switch', { name: 'Mute all' }))
    screen.getByRole('status')
    const mentions = screen.getByRole('checkbox', { name: 'Mentions by Email' })
    expect(mentions).toHaveProperty('disabled', true)
    expect(mentions.getAttribute('aria-checked')).toBe('true')
    // Security email is required: on, and not something you can turn off.
    const security = screen.getByRole('checkbox', { name: 'Security alerts by Email' })
    expect(security.getAttribute('aria-checked')).toBe('true')
    expect(security).toHaveProperty('disabled', true)
  })

  it('hides the bar again once changes are undone by hand', async () => {
    render(<Settings03 />)
    const cell = screen.getByRole('checkbox', { name: 'Billing by Push' })
    await userEvent.click(cell)
    screen.getByText('You have unsaved changes')
    await userEvent.click(cell)
    expect(screen.queryByText('You have unsaved changes')).toBeNull()
  })
})

describe('Settings04', () => {
  it('shows the plan period, meters, card and invoices', () => {
    render(<Settings04 />)
    const progress = screen.getByRole('progressbar', { name: /Renews on/ })
    expect(progress.getAttribute('aria-valuetext')).toBe('Day 22 of 31')
    screen.getByText('Seats')
    screen.getByRole('img', { name: /ending in 4242/ })
    const rows = within(screen.getByRole('table')).getAllByRole('row')
    expect(rows).toHaveLength(5)
    screen.getByText('Failed')
  })

  it('keeps an invoice busy while it downloads', async () => {
    let finish = () => {}
    const onDownloadInvoice = vi.fn(() => new Promise<void>((r) => (finish = r)))
    render(<Settings04 onDownloadInvoice={onDownloadInvoice} card={null} />)
    const button = screen.getByRole('button', { name: 'Download the invoice of Nov 14, 2026' })
    await userEvent.click(button)
    expect(onDownloadInvoice).toHaveBeenCalledWith('inv-11')
    expect(button.getAttribute('aria-busy')).toBe('true')
    finish()
    await waitFor(() => expect(button.getAttribute('aria-busy')).toBeNull())
    expect(screen.queryByText('Payment method')).toBeNull()
  })
})

describe('Settings05', () => {
  it('sets up two-factor: a wrong code is rejected, the right one turns it on', async () => {
    const onVerify = vi.fn((code: string) => code === '123456')
    render(<Settings05 onVerifyTwoFactor={onVerify} />)
    await userEvent.click(screen.getByRole('button', { name: 'Set up' }))
    screen.getByRole('img', { name: /Scan this code/ })
    const otp = screen.getByRole('textbox', { name: 'Verification code' })
    await userEvent.type(otp, '000000')
    await screen.findByRole('alert')
    await userEvent.type(otp, '123456')
    await screen.findByRole('button', { name: 'Turn off' })
    screen.getByText('On')
  })

  it('signs out other sessions', async () => {
    const onRevokeSession = vi.fn()
    render(<Settings05 onRevokeSession={onRevokeSession} />)
    await userEvent.click(screen.getByRole('button', { name: 'Sign out of all other sessions' }))
    expect(onRevokeSession.mock.calls.map((c) => c[0])).toEqual(['s2', 's3'])
    screen.getByText('This device')
  })

  it('reveals, creates and revokes keys', async () => {
    const onRevokeKey = vi.fn()
    render(
      <Settings05
        onRevokeKey={onRevokeKey}
        onCreateKey={(name) => ({ id: 'new', name, key: 'sk_newkey1234', created: 'now' })}
      />,
    )
    expect(screen.queryByText('sk_7f3a91c0e2b84d6fa5c1e9087b2d4f61')).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Show Production' }))
    screen.getByText('sk_7f3a91c0e2b84d6fa5c1e9087b2d4f61')

    await userEvent.type(screen.getByLabelText('Key name'), 'Staging')
    await userEvent.click(screen.getByRole('button', { name: 'Create key' }))
    // A new key shows in full, once.
    await screen.findByText('sk_newkey1234')

    await userEvent.click(screen.getByRole('button', { name: 'Revoke CI' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Revoke' }))
    expect(onRevokeKey).toHaveBeenCalledWith('k2')
    expect(screen.queryByText('CI')).toBeNull()
  })

  it('masks keys to their start and last four', () => {
    expect(maskKey('sk_abcdef1234567890')).toBe(`sk_${'•'.repeat(12)}7890`)
    expect(maskKey('short')).toBe('•••••')
  })
})
