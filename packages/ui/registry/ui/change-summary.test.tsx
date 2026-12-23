import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { ChangeSummary } from './change-summary'

describe('ChangeSummary', () => {
  it('shows the stats, grouped changes with diffs and values, and the actions', () => {
    const onAcceptAll = vi.fn()
    const onRevertChange = vi.fn()
    render(
      <ChangeSummary
        headline="Added tax to the cart total."
        stats={{
          files: 3,
          added: 12,
          removed: 4,
          tests: { passed: 47, total: 48 },
          duration: 134000,
        }}
        groups={[
          {
            id: 'files',
            label: 'Files',
            changes: [
              { id: 'a', name: 'src/total.ts', type: 'modified', before: 'a\nb', after: 'a\nc' },
              { id: 'b', name: 'src/tax.ts', type: 'renamed', from: 'src/vat.ts' },
            ],
          },
          {
            id: 'settings',
            label: 'Settings',
            changes: [
              {
                id: 'c',
                name: 'tax.rate',
                type: 'modified',
                before: '0',
                after: '0.21',
                warning: 'Applies to every order',
              },
            ],
          },
        ]}
        onAcceptAll={onAcceptAll}
        onRevertChange={onRevertChange}
      />,
    )
    expect(screen.getByRole('region', { name: 'Run summary' })).toBeTruthy()
    expect(screen.getByText('12 added, 4 removed')).toBeTruthy()
    expect(screen.getByText('47 of 48')).toBeTruthy()
    expect(screen.getByText('2.2m')).toBeTruthy()
    expect(screen.getByText('1 change needs review')).toBeTruthy()
    expect(screen.getByText('Applies to every order')).toBeTruthy()
    expect(screen.getByText('from src/vat.ts')).toBeTruthy()
    expect(screen.getByText('c')).toBeTruthy()
    expect(screen.getByText('0.21').closest('ins')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Revert tax.rate' }))
    expect(onRevertChange).toHaveBeenCalledWith('c')
    fireEvent.click(screen.getByRole('button', { name: 'Accept all' }))
    expect(onAcceptAll).toHaveBeenCalled()
    expect(screen.queryByRole('button', { name: 'Review' })).toBeNull()
  })
})
