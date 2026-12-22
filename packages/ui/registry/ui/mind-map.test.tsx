import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { layoutMindMap, MindMap, type MindMapNode } from './mind-map'

const tree: MindMapNode = {
  id: 'root',
  label: 'Launch',
  children: [
    { id: 'a', label: 'Design', children: [{ id: 'a1', label: 'Logo' }] },
    { id: 'b', label: 'Build' },
    { id: 'c', label: 'Market', children: [{ id: 'c1', label: 'Ads' }] },
  ],
}

const item = (name: string) => screen.getByRole('treeitem', { name })
const lastTree = (fn: ReturnType<typeof vi.fn>) => fn.mock.lastCall?.[0] as MindMapNode

describe('layoutMindMap', () => {
  it('splits the branches to both sides and keeps subtrees apart', () => {
    const placed = layoutMindMap(tree)
    const at = (id: string) => placed.find((p) => p.node.id === id)
    expect(at('root')?.side).toBe(0)
    expect(at('a')?.side).toBe(1)
    expect(at('b')?.side).toBe(1)
    expect(at('c')?.side).toBe(-1)
    expect(at('a1')?.x).toBeGreaterThan(at('a')?.x ?? 0)
    expect(at('c1')?.x).toBeLessThan(at('c')?.x ?? 0)
    expect(at('a1')?.branch).toBe(0)
    expect(at('c1')?.branch).toBe(2)
    expect(at('a')?.y).toBeLessThan(at('b')?.y ?? 0)
  })

  it('leaves out the children of a collapsed node', () => {
    const collapsed = { ...tree, children: tree.children?.map((c) => ({ ...c, collapsed: true })) }
    expect(layoutMindMap(collapsed).map((p) => p.node.id)).toEqual(['root', 'a', 'b', 'c'])
  })
})

describe('MindMap', () => {
  it('draws the tree with levels, sizes and connectors', () => {
    render(<MindMap defaultValue={tree} />)
    expect(screen.getByRole('tree', { name: 'Mind map' })).toBeTruthy()
    expect(item('Launch').getAttribute('aria-level')).toBe('1')
    expect(item('Design').getAttribute('aria-expanded')).toBe('true')
    expect(item('Build').getAttribute('aria-posinset')).toBe('2')
    expect(item('Build').getAttribute('aria-setsize')).toBe('3')
    expect(item('Logo').getAttribute('aria-level')).toBe('3')
    expect(document.querySelectorAll('[data-slot=mind-map-lines] path')).toHaveLength(5)
    expect(item('Launch').tabIndex).toBe(0)
    expect(item('Design').tabIndex).toBe(-1)
  })

  it('walks the map with the arrow keys', async () => {
    const user = userEvent.setup()
    render(<MindMap defaultValue={tree} />)
    item('Launch').focus()
    await user.keyboard('{ArrowRight}')
    await waitFor(() => expect(document.activeElement).toBe(item('Design')))
    await user.keyboard('{ArrowDown}')
    await waitFor(() => expect(document.activeElement).toBe(item('Build')))
    await user.keyboard('{ArrowUp}{ArrowRight}')
    await waitFor(() => expect(document.activeElement).toBe(item('Logo')))
    await user.keyboard('{ArrowLeft}{ArrowLeft}{ArrowLeft}')
    await waitFor(() => expect(document.activeElement).toBe(item('Market')))
    await user.keyboard('{ArrowLeft}')
    await waitFor(() => expect(document.activeElement).toBe(item('Ads')))
  })

  it('adds a child with Tab and names it', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<MindMap defaultValue={tree} onChange={onChange} />)
    item('Build').focus()
    await user.keyboard('{Tab}')
    const input = screen.getByRole('textbox', { name: 'Rename' }) as HTMLInputElement
    expect(document.activeElement).toBe(input)
    expect(lastTree(onChange).children?.[1]?.children?.[0]?.label).toBe('New idea')
    await user.keyboard('Testing{Enter}')
    expect(lastTree(onChange).children?.[1]?.children?.[0]?.label).toBe('Testing')
    await waitFor(() => expect(document.activeElement).toBe(item('Testing')))
  })

  it('adds a sibling with Enter right after the focused node', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<MindMap defaultValue={tree} onChange={onChange} />)
    item('Design').focus()
    await user.keyboard('{Enter}Research{Enter}')
    expect(lastTree(onChange).children?.map((c) => c.label)).toEqual([
      'Design',
      'Research',
      'Build',
      'Market',
    ])
  })

  it('renames with F2 and with a double click, and Escape keeps the name', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<MindMap defaultValue={tree} onChange={onChange} />)
    item('Build').focus()
    await user.keyboard('{F2}Ship{Enter}')
    expect(lastTree(onChange).children?.[1]?.label).toBe('Ship')
    fireEvent.doubleClick(item('Ship'))
    await user.keyboard('Nope{Escape}')
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(item('Ship')).toBeTruthy()
  })

  it('deletes a node and its children, and focuses a neighbor', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<MindMap defaultValue={tree} onChange={onChange} />)
    item('Design').focus()
    await user.keyboard('{Delete}')
    expect(lastTree(onChange).children?.map((c) => c.id)).toEqual(['b', 'c'])
    expect(screen.queryByRole('treeitem', { name: 'Logo' })).toBeNull()
    await waitFor(() => expect(document.activeElement).toBe(item('Build')))
    // The center stays.
    item('Launch').focus()
    await user.keyboard('{Delete}')
    expect(item('Launch')).toBeTruthy()
  })

  it('collapses and expands with Space and with the toggle', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<MindMap defaultValue={tree} onChange={onChange} />)
    item('Design').focus()
    await user.keyboard(' ')
    expect(lastTree(onChange).children?.[0]?.collapsed).toBe(true)
    expect(item('Design').getAttribute('aria-expanded')).toBe('false')
    expect(screen.queryByRole('treeitem', { name: 'Logo' })).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Expand Design' }))
    expect(item('Logo')).toBeTruthy()
  })

  it('follows a controlled tree', () => {
    const { rerender } = render(<MindMap value={tree} />)
    rerender(<MindMap value={{ id: 'root', label: 'Other' }} />)
    expect(item('Other')).toBeTruthy()
    expect(screen.queryByRole('treeitem', { name: 'Design' })).toBeNull()
  })
})
