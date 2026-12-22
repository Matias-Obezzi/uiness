import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { Auth02 } from './auth-02'
import { Auth03 } from './auth-03'
import { Auth04 } from './auth-04'

beforeAll(() => {
  window.matchMedia ??= ((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
    dispatchEvent: () => false,
  })) as typeof window.matchMedia
})

afterEach(() => {
  vi.useRealTimers()
})

const slot = (name: string) => document.querySelector<HTMLElement>(`[data-slot=block-${name}]`)

describe('Auth02', () => {
  it('holds the account back until the password meets every rule and the terms are accepted', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()
    render(<Auth02 onSubmit={onSubmit} />)
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Create your account')
    expect(screen.getByRole('button', { name: 'Continue with Google' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Terms' }).getAttribute('href')).toBe('#terms')

    await user.type(screen.getByLabelText('Full name'), 'Ada Lovelace')
    await user.type(screen.getByLabelText('Work email'), 'ada@example.com')
    const password = screen.getByLabelText('Password')
    await user.type(password, 'short')
    expect(screen.getByRole('meter').getAttribute('aria-valuetext')).toBe('Weak')
    await user.click(screen.getByRole('button', { name: 'Create account' }))
    expect(screen.getByRole('alert').textContent).toMatch(/every rule/)
    expect(password.getAttribute('aria-invalid')).toBe('true')

    await user.clear(password)
    await user.type(password, 'Tide-Water-42!')
    expect(screen.queryByRole('alert')).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Create account' }))
    expect(screen.getByRole('alert').textContent).toMatch(/Accept the terms/)
    expect(onSubmit).not.toHaveBeenCalled()

    await user.click(screen.getByRole('checkbox'))
    await user.click(screen.getByRole('button', { name: 'Create account' }))
    expect(onSubmit).toHaveBeenCalledWith({
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      password: 'Tide-Water-42!',
    })
  })

  it('shows the message a failed submit throws, and hides the panel with null', async () => {
    const user = userEvent.setup()
    render(
      <Auth02
        panel={null}
        providers={[]}
        onSubmit={() => Promise.reject(new Error('That email is taken.'))}
      />,
    )
    expect(slot('auth-02')?.querySelector('[data-slot=mesh-gradient]')).toBeNull()
    expect(screen.queryByRole('button', { name: /Continue with/ })).toBeNull()
    await user.type(screen.getByLabelText('Full name'), 'Ada')
    await user.type(screen.getByLabelText('Work email'), 'ada@example.com')
    await user.type(screen.getByLabelText('Password'), 'Tide-Water-42!')
    await user.click(screen.getByRole('checkbox'))
    await user.click(screen.getByRole('button', { name: 'Create account' }))
    expect((await screen.findByRole('alert')).textContent).toBe('That email is taken.')
  })
})

describe('Auth03', () => {
  it('tries the passkey and offers email when it fails', async () => {
    const user = userEvent.setup()
    let fail: (err: Error) => void = () => {}
    const onPasskey = vi.fn(() => new Promise<void>((_, reject) => (fail = reject)))
    render(<Auth03 onPasskey={onPasskey} />)
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Sign in to Acme')
    await user.click(screen.getByRole('button', { name: 'Sign in with a passkey' }))
    expect(onPasskey).toHaveBeenCalled()
    expect(screen.getByRole('button', { name: /Waiting for your device/ })).toBeTruthy()
    expect(slot('auth-03')?.getAttribute('aria-busy')).toBe('true')
    await act(async () => fail(new Error('')))
    expect(screen.getByRole('alert').textContent).toMatch(/get a link by email/)

    await user.click(screen.getByRole('button', { name: 'Email me a sign in link instead' }))
    expect(slot('auth-03')?.dataset.step).toBe('email')
    expect(document.activeElement).toBe(screen.getByLabelText('Email'))
  })

  it('sends a link, lands on check your inbox, and waits before a resend', async () => {
    vi.useFakeTimers()
    const onSendLink = vi.fn()
    render(<Auth03 defaultStep="email" onSendLink={onSendLink} resendAfter={2} />)
    const input = screen.getByLabelText('Email')
    fireEvent.change(input, { target: { value: 'ada@' } })
    fireEvent.submit(input.closest('form') as HTMLFormElement)
    expect(screen.getByRole('alert').textContent).toMatch(/Enter an email address/)

    fireEvent.change(input, { target: { value: ' ada@example.com ' } })
    await act(async () => {
      fireEvent.submit(input.closest('form') as HTMLFormElement)
    })
    expect(onSendLink).toHaveBeenCalledWith('ada@example.com')
    expect(screen.getByRole('heading', { name: 'Check your inbox' })).toBeTruthy()
    expect(screen.getByText(/sign in link to ada@example.com/)).toBeTruthy()
    const gmail = screen.getByRole('link', { name: /Open Gmail/ })
    expect(gmail.getAttribute('rel')).toContain('noopener')

    const resend = screen.getByRole('button', { name: 'Send again in 2s' }) as HTMLButtonElement
    expect(resend.disabled).toBe(true)
    await act(async () => vi.advanceTimersByTime(1000))
    await act(async () => vi.advanceTimersByTime(1000))
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Send it again' }))
    })
    expect(onSendLink).toHaveBeenCalledTimes(2)
    expect(screen.getByText('A new link is on its way.')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Use a different email' }))
    expect(slot('auth-03')?.dataset.step).toBe('email')
  })
})

describe('Auth04', () => {
  it('checks the authenticator code on the last digit and shakes off a wrong one', async () => {
    const user = userEvent.setup()
    const onVerify = vi.fn(async ({ code }: { code: string }) => {
      if (code !== '424242') throw new Error('Wrong code.')
    })
    render(<Auth04 email="ada@example.com" onVerify={onVerify} continueHref="/app" />)
    expect(screen.getByText('Signing in as ada@example.com')).toBeTruthy()
    expect(screen.getByText(/New code in \d+s/)).toBeTruthy()

    const code = screen.getByLabelText('Authenticator code')
    await user.type(code, '111111')
    expect(onVerify).toHaveBeenLastCalledWith({ method: 'app', code: '111111', trust: false })
    expect((await screen.findByRole('alert')).textContent).toBe('Wrong code.')
    const fresh = screen.getByLabelText('Authenticator code') as HTMLInputElement
    expect(fresh.value).toBe('')
    expect(document.activeElement).toBe(fresh)

    await user.click(screen.getByRole('checkbox', { name: 'Trust this device for 30 days' }))
    await user.type(fresh, '424242')
    expect(onVerify).toHaveBeenLastCalledWith({ method: 'app', code: '424242', trust: true })
    expect(await screen.findByRole('heading', { name: 'Verified' })).toBeTruthy()
    expect(slot('auth-04')?.dataset.state).toBe('done')
    expect(screen.getByRole('link', { name: /Continue/ }).getAttribute('href')).toBe('/app')
  })

  it('switches to an eight character backup code, uppercased', async () => {
    const user = userEvent.setup()
    const onVerify = vi.fn()
    render(<Auth04 onVerify={onVerify} />)
    await user.click(screen.getByRole('radio', { name: 'Backup code' }))
    expect(slot('auth-04')?.dataset.state).toBe('backup')
    expect(screen.queryByText(/New code in/)).toBeNull()
    await user.type(screen.getByLabelText('Backup code'), 'ab12cd34')
    expect(onVerify).toHaveBeenCalledWith({ method: 'backup', code: 'AB12CD34', trust: false })
  })

  it('skips the shake when reduced motion is asked for', async () => {
    const user = userEvent.setup()
    const original = window.matchMedia
    window.matchMedia = ((query: string) => ({
      ...original(query),
      matches: query.includes('reduce'),
    })) as typeof window.matchMedia
    const animate = vi.fn()
    HTMLElement.prototype.animate = animate as unknown as HTMLElement['animate']
    render(<Auth04 onVerify={() => Promise.reject(new Error('No.'))} />)
    await user.type(screen.getByLabelText('Authenticator code'), '111111')
    await screen.findByRole('alert')
    expect(animate).not.toHaveBeenCalled()
    window.matchMedia = original
    Reflect.deleteProperty(HTMLElement.prototype, 'animate')
  })
})
