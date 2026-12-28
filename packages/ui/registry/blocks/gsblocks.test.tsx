import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { Auth05 } from './auth-05'
import { Cta06 } from './cta-06'
import { Footer06 } from './footer-06'
import { Hero07 } from './hero-07'
import { Waitlist06 } from './waitlist-06'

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

const surface = (container: HTMLElement) =>
  container.querySelector<HTMLElement>('[data-shape]') as HTMLElement

describe('Hero07', () => {
  it('puts the words on the page and the ribbon under them, with the caption on a chip', () => {
    const { container } = render(<Hero07 />)
    const heading = screen.getByRole('heading', { level: 1 })
    expect(heading.textContent).toBe('Transcripts that never leave your laptop')
    expect(screen.getByRole('region', { name: heading.textContent ?? '' })).toBeTruthy()
    expect(screen.getByRole('link', { name: /Download for Mac/ }).getAttribute('href')).toBe('#')
    const band = surface(container)
    expect(band.dataset.slot).toBe('hero-07-band')
    expect(band.dataset.shape).toBe('ribbon')
    expect(band.dataset.surface).toBe('thread')
    // The canvas paints nothing in jsdom; the CSS gradient of the colors stands in.
    expect(band.style.backgroundImage).toContain('var(--chart-2)')
    expect(band.textContent).toBe('Interview with Dr. Okafor · 41:07')
    expect(heading.closest('[data-shape]')).toBeNull()
  })

  it('takes its words from props and hides what is not given', () => {
    const { container } = render(
      <Hero07 title="Ship it" secondaryAction={null} note={null} caption={null} />,
    )
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Ship it')
    expect(screen.getAllByRole('link')).toHaveLength(1)
    expect(surface(container).textContent).toBe('')
  })
})

describe('Cta06', () => {
  it('sets the words on a solid card inside a halftone band', () => {
    const { container } = render(<Cta06 />)
    const heading = screen.getByRole('heading', { level: 2 })
    expect(heading.textContent).toBe('Proofs on your desk by Thursday')
    expect(screen.getByRole('region', { name: heading.textContent ?? '' })).toBeTruthy()
    const band = surface(container)
    expect(band.dataset.surface).toBe('halftone')
    expect(heading.parentElement?.className).toContain('bg-background')
    expect(screen.getAllByRole('link').map((a) => a.textContent)).toEqual([
      'Upload a PDF',
      'Order paper samples',
    ])
  })

  it('hides the buttons and the note when they are null', () => {
    render(<Cta06 primaryAction={null} secondaryAction={null} note={null} />)
    expect(screen.queryAllByRole('link')).toHaveLength(0)
    expect(screen.queryByText(/reprint/)).toBeNull()
  })
})

describe('Auth05', () => {
  it('sends the email and password, and shows the error when sign in fails', async () => {
    const user = userEvent.setup()
    const onSubmit = vi
      .fn()
      .mockRejectedValueOnce(new Error('That email and password do not match.'))
      .mockResolvedValueOnce(undefined)
    const { container } = render(<Auth05 onSubmit={onSubmit} />)
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Welcome back')
    expect(surface(container).dataset.surface).toBe('ribbed')
    expect(screen.getByText('Sunset at 19:42, wind easing to 8 knots by dusk.')).toBeTruthy()

    await user.type(screen.getByLabelText('Email'), ' ada@example.com ')
    const password = screen.getByLabelText('Password')
    await user.type(password, 'tide-42')
    await user.click(screen.getByRole('button', { name: 'Show password' }))
    expect(password.getAttribute('type')).toBe('text')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(onSubmit).toHaveBeenCalledWith({ email: 'ada@example.com', password: 'tide-42' })
    expect(screen.getByRole('alert').textContent).toBe('That email and password do not match.')
    expect(password.getAttribute('aria-invalid')).toBe('true')

    await user.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('hides the line, the reset link and the sign up line when they are null', () => {
    render(
      <Auth05 brand={{ name: 'Beacon' }} tagline={null} forgotPasswordHref={null} signUp={null} />,
    )
    expect(screen.getByRole('link', { name: 'Beacon' }).getAttribute('href')).toBe('/')
    expect(screen.queryByText(/Sunset/)).toBeNull()
    expect(screen.queryByRole('link', { name: 'Forgot password?' })).toBeNull()
    expect(screen.queryByText(/New to/)).toBeNull()
  })
})

describe('Waitlist06', () => {
  it('checks the address, then thanks the reader in place of the form', async () => {
    const user = userEvent.setup()
    const onJoin = vi.fn()
    const { container } = render(<Waitlist06 onJoin={onJoin} />)
    const heading = screen.getByRole('heading', { level: 2 })
    expect(heading.textContent).toBe('Quire')
    expect(screen.getByRole('region', { name: 'Quire' })).toBeTruthy()
    const mesh = surface(container)
    expect(mesh.dataset.shape).toBe('mesh')
    expect(mesh.dataset.surface).toBe('grain')

    const field = screen.getByLabelText('Email address')
    await user.click(screen.getByRole('button', { name: 'Tell me first' }))
    expect(screen.getByRole('alert').textContent).toMatch(/like name@example.com/)
    expect(field.getAttribute('aria-invalid')).toBe('true')
    expect(onJoin).not.toHaveBeenCalled()

    await user.type(field, 'ada@example.com')
    expect(screen.queryByRole('alert')).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Tell me first' }))
    expect(onJoin).toHaveBeenCalledWith('ada@example.com')
    const thanks = await screen.findByText(/We’ll write to ada@example.com/)
    expect(document.activeElement).toBe(thanks)
    expect(screen.queryByRole('textbox')).toBeNull()
  })

  it('shows the error from onJoin', async () => {
    const user = userEvent.setup()
    render(<Waitlist06 onJoin={() => Promise.reject(new Error('Try later.'))} note={null} />)
    await user.type(screen.getByLabelText('Email address'), 'ada@example.com')
    await user.click(screen.getByRole('button', { name: 'Tell me first' }))
    expect((await screen.findByRole('alert')).textContent).toBe('Try later.')
    expect(screen.queryByText(/One email/)).toBeNull()
  })
})

describe('Footer06', () => {
  it('draws a dithered band over plain columns of links and the small print', () => {
    const { container } = render(<Footer06 />)
    const band = surface(container)
    expect(band.dataset.slot).toBe('footer-06-band')
    expect(band.dataset.surface).toBe('dither')
    expect(band.textContent).toBe('')
    const nav = screen.getByRole('navigation', { name: 'Footer' })
    expect(nav.querySelectorAll('h2')).toHaveLength(3)
    expect(screen.getByRole('link', { name: 'Tax calendar' })).toBeTruthy()
    expect(screen.getByRole('navigation', { name: 'Legal' }).querySelectorAll('a')).toHaveLength(3)
    expect(screen.getByText(/Tally Books, Lda\./).textContent).toMatch(/^© \d{4} /)
  })

  it('takes its columns, copyright and legal links from props', () => {
    render(
      <Footer06
        brand={{ name: 'Harbor' }}
        columns={[{ title: 'Docs', links: [{ label: 'API', href: '/api' }] }]}
        copyright="Harbor"
        legal={[]}
      />,
    )
    expect(screen.getByRole('link', { name: 'API' }).getAttribute('href')).toBe('/api')
    expect(screen.queryByRole('navigation', { name: 'Legal' })).toBeNull()
  })
})
