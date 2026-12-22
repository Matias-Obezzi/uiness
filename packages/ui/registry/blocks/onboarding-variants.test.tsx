import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { Onboarding02 } from './onboarding-02'
import { Onboarding03 } from './onboarding-03'
import { featuresFor, Onboarding04 } from './onboarding-04'
import { Onboarding05 } from './onboarding-05'

let reduce = false
let frames: Keyframe[][] = []

beforeAll(() => {
  window.matchMedia = ((query: string) => ({
    matches: reduce && query.includes('reduce'),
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
  Element.prototype.scrollIntoView ??= () => {}
  Element.prototype.hasPointerCapture ??= () => false
})

beforeEach(() => {
  reduce = false
  frames = []
  Element.prototype.animate = (keyframes) => {
    frames.push(keyframes as Keyframe[])
    return { cancel() {}, pause() {}, finish() {} } as unknown as Animation
  }
})

describe('Onboarding02', () => {
  it('marks a task done, counts it and opens the next one', async () => {
    const onTaskAction = vi.fn()
    render(<Onboarding02 onTaskAction={onTaskAction} />)
    expect(screen.getByRole('status').textContent).toContain('0 of 5 done')
    await userEvent.click(screen.getByRole('button', { name: 'New project' }))
    expect(onTaskAction).toHaveBeenCalledWith('project')
    expect(screen.getByRole('status').textContent).toContain('1 of 5 done')
    expect(
      screen.getByRole('button', { name: /Invite your team/ }).getAttribute('aria-expanded'),
    ).toBe('true')
    expect(screen.getByRole('button', { name: 'Invite people' })).toBeTruthy()
    expect(screen.getByText('20%')).toBeTruthy()
  })

  it('celebrates the last task and can then be dismissed', async () => {
    reduce = true
    const onDismiss = vi.fn()
    render(
      <Onboarding02
        defaultDone={['project', 'invite', 'connect', 'theme']}
        onDismiss={onDismiss}
      />,
    )
    await userEvent.click(screen.getByRole('button', { name: 'Send me a link' }))
    expect(screen.getByRole('heading', { name: 'You are all set' })).toBeTruthy()
    await userEvent.click(screen.getByRole('button', { name: 'Dismiss' }))
    expect(onDismiss).toHaveBeenCalled()
    expect(document.querySelector('[data-slot=block-onboarding-02]')).toBeNull()
  })
})

describe('Onboarding03', () => {
  it('moves with buttons, arrow keys and dots, and ends on Get started', async () => {
    const onComplete = vi.fn()
    render(<Onboarding03 onComplete={onComplete} />)
    expect(screen.getByRole('heading', { name: 'Welcome to Acme' })).toBeTruthy()
    await userEvent.click(screen.getByRole('button', { name: 'Next' }))
    expect(screen.getByRole('heading', { name: 'Plan together' })).toBeTruthy()
    expect(frames.some((f) => String(f[0]?.transform).includes('translateX'))).toBe(true)

    await userEvent.keyboard('{ArrowLeft}')
    expect(screen.getByRole('heading', { name: 'Welcome to Acme' })).toBeTruthy()

    await userEvent.click(screen.getByRole('button', { name: '4 of 4' }))
    expect(screen.getByRole('button', { name: '4 of 4' }).getAttribute('aria-current')).toBe('step')
    await userEvent.click(screen.getByRole('button', { name: 'Get started' }))
    expect(onComplete).toHaveBeenCalled()

    await userEvent.click(screen.getByRole('button', { name: 'Show the welcome again' }))
    expect(screen.getByRole('heading', { name: 'Welcome to Acme' })).toBeTruthy()
  })

  it('skips with the slide it was on, and only fades with reduced motion', async () => {
    reduce = true
    const onSkip = vi.fn()
    render(<Onboarding03 onSkip={onSkip} />)
    await userEvent.click(screen.getByRole('button', { name: 'Next' }))
    expect(frames.length).toBeGreaterThan(0)
    expect(frames.every((f) => f.every((k) => k.transform === undefined))).toBe(true)
    await userEvent.click(screen.getByRole('button', { name: 'Skip welcome' }))
    expect(onSkip).toHaveBeenCalledWith(1)
  })
})

describe('Onboarding04', () => {
  it('builds the preview from the answers as they are picked', async () => {
    const onComplete = vi.fn()
    render(<Onboarding04 onComplete={onComplete} />)
    const preview = screen.getByRole('navigation', { name: 'Acme' })
    expect(within(preview).queryByText('Issues')).toBeNull()

    await userEvent.click(screen.getByText('Engineer'))
    expect(within(preview).getByText('Issues')).toBeTruthy()
    await userEvent.click(screen.getByRole('button', { name: 'Next' }))

    // Required: Next stays until a goal is picked.
    await userEvent.click(screen.getByRole('button', { name: 'Next' }))
    expect(screen.getByText('Please answer this question.')).toBeTruthy()
    await userEvent.click(screen.getByText('Write docs'))
    await userEvent.click(screen.getByText('Track numbers'))
    expect(within(preview).getByText('Wiki')).toBeTruthy()
    expect(within(preview).getByText('Metrics')).toBeTruthy()
    await userEvent.click(screen.getByRole('button', { name: 'Next' }))

    await userEvent.click(screen.getByText('More than 10'))
    await userEvent.click(screen.getByRole('button', { name: 'Submit' }))
    expect(onComplete).toHaveBeenCalledWith({
      role: 'engineering',
      goals: ['docs', 'track'],
      size: 'large',
    })
    const done = screen.getByRole('heading', { name: 'Your workspace is ready' })
    expect(document.activeElement).toBe(done)
    expect(within(preview).getByText('Permissions')).toBeTruthy()

    await userEvent.click(screen.getByRole('button', { name: 'Start over' }))
    expect(within(preview).queryByText('Issues')).toBeNull()
  })

  it('adds each feature once', () => {
    const features = featuresFor(
      [
        {
          name: 'a',
          multiple: true,
          title: 'A',
          options: [
            { value: 'x', label: 'X', adds: [{ label: 'Team' }] },
            { value: 'y', label: 'Y', adds: [{ label: 'Team' }, { label: 'Wiki' }] },
          ],
        },
      ],
      { a: ['x', 'y'] },
    )
    expect(features.map((f) => f.label)).toEqual(['Team', 'Wiki'])
  })
})

describe('Onboarding05', () => {
  it('filters the sample projects with search', async () => {
    render(<Onboarding05 />)
    await userEvent.type(screen.getByRole('searchbox', { name: 'Search projects' }), 'site')
    expect(screen.getByText('Site search')).toBeTruthy()
    expect(screen.queryByText('Billing migration')).toBeNull()
    await userEvent.clear(screen.getByRole('searchbox'))
    await userEvent.type(screen.getByRole('searchbox'), 'zzz')
    expect(screen.getByText('No projects match your search.')).toBeTruthy()
  })

  it('runs the tour over the app and marks it complete', async () => {
    const onComplete = vi.fn()
    render(
      <Onboarding05
        onComplete={onComplete}
        steps={[{ title: 'Hello' }, { target: 'create', title: 'Create things' }]}
      />,
    )
    await userEvent.click(screen.getByRole('button', { name: 'Start the tour' }))
    expect(await screen.findByRole('dialog', { name: 'Hello' })).toBeTruthy()
    await userEvent.click(screen.getByRole('button', { name: 'Next' }))
    expect(await screen.findByRole('dialog', { name: 'Create things' })).toBeTruthy()
    await userEvent.click(screen.getByRole('button', { name: 'Done' }))
    await act(async () => {})
    expect(onComplete).toHaveBeenCalled()
    expect(screen.getByRole('heading', { name: 'Tour complete' })).toBeTruthy()
  })
})
