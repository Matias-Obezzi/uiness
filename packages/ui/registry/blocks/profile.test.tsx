import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { Profile01 } from './profile-01'
import { Profile02 } from './profile-02'
import { Profile03 } from './profile-03'
import { Profile04 } from './profile-04'
import { Profile05 } from './profile-05'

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
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('Profile01', () => {
  it('shows the person, pinned projects, contributions and languages', () => {
    render(<Profile01 locale="en-US" />)
    expect(screen.getByRole('region', { name: 'Inés Duarte' })).toBeTruthy()
    const pinned = screen.getByRole('list', { name: 'Pinned' })
    expect(within(pinned).getAllByRole('listitem')).toHaveLength(4)
    expect(within(pinned).getByRole('link', { name: 'quill' })).toBeTruthy()
    expect(within(pinned).getByText(/2\.5K/)).toBeTruthy()
    expect(screen.getByRole('heading', { name: /contributions in the last year/ })).toBeTruthy()
    expect(screen.getByRole('grid')).toBeTruthy()
    const languages = screen.getByRole('list', { name: 'Languages' })
    expect(within(languages).getByText('48.2%')).toBeTruthy()
    expect(screen.getByText('Pull Shark: Merged 100 pull requests, ×3')).toBeTruthy()
  })

  it('totals the contributions it is given and follows with one more follower', async () => {
    const onFollowChange = vi.fn()
    render(
      <Profile01
        locale="en-US"
        followers={10}
        contributions={{ '2026-12-01': 4, '2026-12-02': 3 }}
        onFollowChange={onFollowChange}
      />,
    )
    expect(screen.getByRole('heading', { name: /^7 contributions/ })).toBeTruthy()
    const follow = screen.getByRole('button', { name: 'Follow' })
    await userEvent.click(follow)
    expect(follow.getAttribute('aria-pressed')).toBe('true')
    expect(follow.textContent).toBe('Following')
    expect(screen.getByText('11')).toBeTruthy()
    expect(onFollowChange).toHaveBeenCalledWith(true)
  })
})

describe('Profile02', () => {
  it('lays out counts, mutuals, highlights and a grid of posts', () => {
    render(<Profile02 locale="en-US" />)
    expect(screen.getByRole('region', { name: 'Inés Duarte' })).toBeTruthy()
    expect(screen.getByRole('img', { name: 'Verified' })).toBeTruthy()
    expect(screen.getByText('Followed by Ana Ruiz, Tom Becker and 16 others')).toBeTruthy()
    expect(screen.getByRole('list', { name: 'Stories' })).toBeTruthy()
    expect(screen.getByRole('button', { name: /^Kiln day/ })).toBeTruthy()
    const panel = screen.getByRole('tabpanel')
    expect(within(panel).getAllByRole('link')).toHaveLength(9)
    expect(
      within(panel).getByRole('link', { name: 'Stoneware piece 1, 3.1K likes, 84 comments' }),
    ).toBeTruthy()
  })

  it('switches to reels and rolls the follower count when following', async () => {
    render(<Profile02 locale="en-US" followers={999} />)
    await userEvent.click(screen.getByRole('tab', { name: 'Reels' }))
    const panel = screen.getByRole('tabpanel')
    expect(within(panel).getAllByRole('link')).toHaveLength(6)
    expect(within(panel).getAllByRole('link')[0]?.getAttribute('aria-label')).toMatch(
      /48\.2K plays/,
    )
    const follow = screen.getByRole('button', { name: 'Follow' })
    await userEvent.click(follow)
    expect(follow.getAttribute('aria-pressed')).toBe('true')
    const counts = screen.getByText('followers').parentElement
    expect(counts?.querySelector('[data-slot=odometer] > .sr-only')?.textContent).toBe('1,000')
  })
})

describe('Profile03', () => {
  it('renders experience, skills, recommendations and the contact card', () => {
    render(<Profile03 />)
    expect(screen.getByRole('region', { name: 'Inés Duarte' })).toBeTruthy()
    expect(screen.getByText('Open to work')).toBeTruthy()
    expect(screen.getByText('500+ connections')).toBeTruthy()
    const experience = screen.getByRole('region', { name: 'Experience' })
    expect(within(experience).getAllByRole('listitem')).toHaveLength(3)
    expect(screen.getAllByRole('blockquote')).toHaveLength(2)
    const contact = screen.getByRole('complementary', { name: 'Contact' })
    expect(
      within(contact).getByRole('link', { name: 'ines@example.com' }).getAttribute('href'),
    ).toBe('mailto:ines@example.com')
    expect(
      within(contact).getByRole('link', { name: '+351 912 345 678' }).getAttribute('href'),
    ).toBe('tel:+351912345678')
    expect(within(contact).getByRole('button', { name: 'Copy email address' })).toBeTruthy()
  })

  it('endorses a skill and connects', async () => {
    const onEndorse = vi.fn()
    const onConnect = vi.fn()
    render(<Profile03 onEndorse={onEndorse} onConnect={onConnect} />)
    const endorse = screen.getByRole('button', { name: 'Endorse Accessibility' })
    await userEvent.click(endorse)
    expect(endorse.getAttribute('aria-pressed')).toBe('true')
    expect(screen.getByText('13 endorsements')).toBeTruthy()
    expect(onEndorse).toHaveBeenCalledWith('Accessibility', true)
    await userEvent.click(endorse)
    expect(screen.getByText('12 endorsements')).toBeTruthy()
    expect(onEndorse).toHaveBeenLastCalledWith('Accessibility', false)
    const connect = screen.getByRole('button', { name: 'Connect' })
    await userEvent.click(connect)
    expect(connect.textContent).toBe('Pending')
    expect(onConnect).toHaveBeenCalledWith(true)
  })

  it('hides the contact card with null', () => {
    render(<Profile03 contact={null} />)
    expect(screen.queryByRole('complementary')).toBeNull()
  })
})

describe('Profile04', () => {
  it('lists links, a featured card and the social row', () => {
    render(<Profile04 />)
    expect(screen.getByRole('region', { name: 'Inés Duarte' })).toBeTruthy()
    const links = screen.getByRole('list', { name: 'Links' })
    expect(within(links).getAllByRole('link')).toHaveLength(5)
    expect(
      within(links)
        .getByRole('link', { name: /Winter batch is live/ })
        .querySelector('img'),
    ).toBeTruthy()
    const socials = screen.getByRole('list', { name: 'Elsewhere' })
    expect(within(socials).getByRole('link', { name: 'Email' }).getAttribute('href')).toBe(
      'mailto:hello@example.com',
    )
    expect(screen.getByRole('button', { name: 'Copy link to this page' })).toBeTruthy()
  })

  it('reports clicks, animates the press and takes a theme', () => {
    const onLinkClick = vi.fn()
    const animate = vi.fn()
    HTMLElement.prototype.animate = animate as unknown as typeof HTMLElement.prototype.animate
    const { container } = render(
      <Profile04 theme="sunset" buttonStyle="outline" shareUrl={null} onLinkClick={onLinkClick} />,
    )
    const section = container.querySelector('[data-slot=block-profile-04]') as HTMLElement
    expect(section.dataset.theme).toBe('sunset')
    expect(section.style.getPropertyValue('--lb-fg')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Copy link to this page' })).toBeNull()
    const link = screen.getByRole('link', { name: /Shop the studio/ })
    expect(link.className).toContain('border-2')
    fireEvent.click(link, { clientX: 10, clientY: 10, detail: 1 })
    expect(onLinkClick).toHaveBeenCalledWith(expect.objectContaining({ label: 'Shop the studio' }))
    // The squeeze on the link and the ripple inside it.
    expect(animate).toHaveBeenCalledTimes(2)
    // @ts-expect-error cleaning up the stub
    delete HTMLElement.prototype.animate
  })
})

describe('Profile05', () => {
  it('edits a line in place, keeps it with Enter and returns focus to the pencil', async () => {
    const user = userEvent.setup()
    render(<Profile05 />)
    expect(screen.queryByRole('region', { name: 'You have unsaved changes' })).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Edit Location' }))
    const input = screen.getByLabelText('Location')
    await waitFor(() => expect(document.activeElement).toBe(input))
    await user.clear(input)
    await user.type(input, 'Porto{Enter}')
    expect(screen.getByText('Porto')).toBeTruthy()
    await waitFor(() =>
      expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Edit Location' })),
    )
    expect(screen.getByRole('region', { name: 'You have unsaved changes' })).toBeTruthy()
  })

  it('puts a line back with Escape and Discard', async () => {
    const user = userEvent.setup()
    render(<Profile05 />)
    await user.click(screen.getByRole('button', { name: 'Edit Name' }))
    await user.type(screen.getByLabelText('Name'), 'XYZ{Escape}')
    expect(screen.getByText('Ana Ruiz')).toBeTruthy()
    expect(screen.queryByRole('region', { name: 'You have unsaved changes' })).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Show Pronouns on your profile' }))
    expect(screen.getAllByText('Only you')).toHaveLength(2)
    await user.click(screen.getByRole('button', { name: 'Discard' }))
    expect(
      screen
        .getByRole('button', { name: 'Show Pronouns on your profile' })
        .getAttribute('aria-pressed'),
    ).toBe('true')
  })

  it('saves values, visibility and a removed photo together', async () => {
    const user = userEvent.setup()
    const onSave = vi.fn()
    render(<Profile05 onSave={onSave} />)
    await user.click(screen.getByRole('button', { name: 'Show Email on your profile' }))
    await user.click(screen.getByRole('button', { name: 'Remove' }))
    await user.click(screen.getByRole('button', { name: 'Save changes' }))
    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({
        values: expect.objectContaining({ name: 'Ana Ruiz' }),
        visibility: expect.objectContaining({ email: true, pronouns: true }),
        avatar: null,
      }),
    )
    await waitFor(() => expect(screen.getByRole('status').textContent).toBe('Profile saved'))
    expect(screen.queryByRole('region', { name: 'You have unsaved changes' })).toBeNull()
  })

  it('opens a round cropper for a new photo', async () => {
    const user = userEvent.setup()
    vi.stubGlobal(
      'URL',
      Object.assign(URL, { createObjectURL: () => 'blob:photo', revokeObjectURL: () => {} }),
    )
    const { container } = render(<Profile05 />)
    const input = container.querySelector('[data-slot=profile-photo-input]') as HTMLInputElement
    await user.upload(input, new File(['x'], 'me.png', { type: 'image/png' }))
    const dialog = await screen.findByRole('dialog', { name: 'Crop your photo' })
    expect(within(dialog).getByRole('img', { name: 'Your new photo' })).toBeTruthy()
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  })
})
