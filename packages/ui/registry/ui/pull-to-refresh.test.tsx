import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { PullToRefresh } from './pull-to-refresh'

function setup() {
  let settle = () => {}
  const onRefresh = vi.fn(
    () =>
      new Promise<void>((resolve) => {
        settle = resolve
      }),
  )
  render(
    <PullToRefresh onRefresh={onRefresh}>
      <p>Feed</p>
    </PullToRefresh>,
  )
  const root = document.querySelector('[data-slot=pull-to-refresh]') as HTMLElement
  return { root, onRefresh, settle: () => act(async () => settle()) }
}

const touchPull = (el: HTMLElement, distance: number) => {
  fireEvent.touchStart(el, { touches: [{ clientY: 100 }] })
  for (let i = 1; i <= 6; i++) {
    fireEvent.touchMove(el, { touches: [{ clientY: 100 + (distance * i) / 6 }] })
  }
  fireEvent.touchEnd(el, { touches: [] })
}

const pulled = (root: HTMLElement) => root.style.getPropertyValue('--pull-y')

describe('PullToRefresh', () => {
  it('refreshes past the threshold and holds until the promise settles', async () => {
    const { root, onRefresh, settle } = setup()
    // 300px of finger, less the first few that pick the pull, is past 72px after resistance.
    touchPull(root, 300)
    expect(onRefresh).toHaveBeenCalledTimes(1)
    expect(pulled(root)).toBe('72px')
    expect(root.getAttribute('aria-busy')).toBe('true')
    expect(screen.getByRole('status').textContent).toBe('Refreshing')
    // A second pull while it refreshes does nothing.
    touchPull(root, 300)
    expect(onRefresh).toHaveBeenCalledTimes(1)
    await settle()
    expect(pulled(root)).toBe('0px')
    expect(root.hasAttribute('aria-busy')).toBe(false)
    expect(screen.getByRole('status').textContent).toBe('Up to date')
  })

  it('meets resistance and springs back from a short pull', () => {
    const { root, onRefresh } = setup()
    fireEvent.touchStart(root, { touches: [{ clientY: 100 }] })
    fireEvent.touchMove(root, { touches: [{ clientY: 110 }] })
    fireEvent.touchMove(root, { touches: [{ clientY: 210 }] })
    // 100px past the start of the pull comes down 144 * 100 / 244, about 59px.
    expect(Number.parseFloat(pulled(root))).toBeCloseTo(59.02, 1)
    fireEvent.touchEnd(root, { touches: [] })
    expect(onRefresh).not.toHaveBeenCalled()
    expect(pulled(root)).toBe('0px')
  })

  it('leaves a scrolled list to scroll', () => {
    const { root, onRefresh } = setup()
    root.scrollTop = 40
    touchPull(root, 300)
    expect(onRefresh).not.toHaveBeenCalled()
    expect(pulled(root)).toBe('')
  })

  it('pulls with a mouse drag too', () => {
    const { root, onRefresh } = setup()
    fireEvent.pointerDown(root, { pointerId: 1, pointerType: 'mouse', button: 0, clientY: 0 })
    for (const y of [10, 100, 200, 300]) {
      fireEvent.pointerMove(root, { pointerId: 1, pointerType: 'mouse', clientY: y })
    }
    fireEvent.pointerUp(root, { pointerId: 1, pointerType: 'mouse', clientY: 300 })
    expect(onRefresh).toHaveBeenCalledTimes(1)
  })

  it('offers a Refresh button, out of sight until it has focus', async () => {
    const user = userEvent.setup()
    const { onRefresh, settle } = setup()
    const button = screen.getByRole('button', { name: 'Refresh' })
    expect(button.className).toContain('not-focus:sr-only')
    await user.click(button)
    expect(onRefresh).toHaveBeenCalledTimes(1)
    await settle()
    await waitFor(() => expect(screen.getByRole('status').textContent).toBe('Up to date'))
  })

  it('reports a failed refresh and lets the user try again', async () => {
    const user = userEvent.setup()
    const error = new Error('offline')
    const report = vi.fn()
    vi.stubGlobal('reportError', report)
    const onRefresh = vi.fn().mockRejectedValueOnce(error).mockResolvedValueOnce(undefined)
    render(
      <PullToRefresh onRefresh={onRefresh}>
        <p>Inbox</p>
      </PullToRefresh>,
    )
    const button = screen.getByRole('button', { name: 'Refresh' })
    await user.click(button)
    await waitFor(() => expect(report).toHaveBeenCalledWith(error))
    await user.click(button)
    expect(onRefresh).toHaveBeenCalledTimes(2)
    vi.unstubAllGlobals()
  })
})
