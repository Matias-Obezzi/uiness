import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ToolCallCard } from './tool-call-card'

const trigger = () => screen.getAllByRole('button')[0] as HTMLElement

describe('ToolCallCard', () => {
  it('shows the name, the arguments on one line and the time, folded', () => {
    render(
      <ToolCallCard
        name="search_files"
        status="done"
        duration={1240}
        args={{ query: 'auth', limit: 5 }}
        result={['src/auth.ts']}
      />,
    )
    expect(trigger().getAttribute('aria-expanded')).toBe('false')
    expect(trigger().textContent).toContain('search_files')
    expect(trigger().textContent).toContain('{"query":"auth","limit":5}')
    expect(trigger().textContent).toContain('Done')
    expect(trigger().textContent).toContain('1.2s')
  })

  it('opens to indented arguments and the result, each with a copy button', () => {
    render(
      <ToolCallCard
        name="read"
        status="done"
        args={{ path: 'a.ts' }}
        result="export const a = 1"
      />,
    )
    fireEvent.click(trigger())
    expect(trigger().getAttribute('aria-expanded')).toBe('true')
    expect(screen.getByRole('region', { name: 'Arguments' }).textContent).toContain(
      '{\n  "path": "a.ts"\n}',
    )
    expect(screen.getByRole('region', { name: 'Result' }).textContent).toContain(
      'export const a = 1',
    )
    expect(screen.getByRole('button', { name: 'Copy arguments' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Copy result' })).toBeTruthy()
  })

  it('cuts long output to a few lines until "Show all"', () => {
    const result = Array.from({ length: 30 }, (_, i) => `line ${i + 1}`).join('\n')
    render(<ToolCallCard name="ls" status="done" result={result} maxLines={5} defaultOpen />)
    const pre = () => screen.getByRole('region', { name: 'Result' }).querySelector('pre')
    expect(pre()?.textContent).toBe('line 1\nline 2\nline 3\nline 4\nline 5…')
    fireEvent.click(screen.getByRole('button', { name: 'Show all' }))
    expect(pre()?.textContent).toBe(result)
    expect(screen.getByRole('button', { name: 'Show less' })).toBeTruthy()
  })

  it('shows the error of a failed call and announces when a call ends', () => {
    const { rerender } = render(<ToolCallCard name="fetch" status="running" defaultOpen />)
    expect(trigger().textContent).toContain('Running')
    rerender(<ToolCallCard name="fetch" status="error" error="Timed out" defaultOpen />)
    expect(screen.getByRole('region', { name: 'Error' }).textContent).toContain('Timed out')
    expect(screen.getByText('fetch: Failed', { selector: '[aria-live]' })).toBeTruthy()
  })
})
