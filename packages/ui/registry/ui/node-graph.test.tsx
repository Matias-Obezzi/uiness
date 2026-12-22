import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { type Connection, type GraphEdge, type GraphNode, NodeGraph } from './node-graph'

const startNodes: GraphNode[] = [
  { id: 'a', label: 'Fetch', position: { x: 0, y: 0 }, inputs: [] },
  { id: 'b', label: 'Parse', position: { x: 200, y: 0 } },
  { id: 'c', label: 'Store', position: { x: 400, y: 0 }, outputs: [] },
]
const startEdges: GraphEdge[] = [{ id: 'a-b', source: 'a', target: 'b' }]

function Graph({ onConnect }: { onConnect?: (connection: Connection) => void }) {
  const [nodes, setNodes] = useState(startNodes)
  const [edges, setEdges] = useState(startEdges)
  return (
    <NodeGraph
      nodes={nodes}
      edges={edges}
      onNodesChange={setNodes}
      onEdgesChange={setEdges}
      onConnect={(connection) => {
        onConnect?.(connection)
        setEdges((e) => [...e, { id: `${connection.source}-${connection.target}`, ...connection }])
      }}
    />
  )
}

const node = (name: string) => screen.getByRole('group', { name })

describe('NodeGraph', () => {
  it('draws the nodes, their ports and the edges', () => {
    render(<Graph />)
    expect(node('Fetch').getAttribute('aria-roledescription')).toBe('node')
    expect(screen.getByRole('button', { name: 'Output out of Fetch' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Input in of Fetch' })).toBeNull()
    const edge = screen.getByRole('button', { name: 'Connection from Fetch to Parse' })
    expect(edge.querySelector('path')?.getAttribute('d')).toMatch(/^M 0,0 C /)
  })

  it('moves the focused node with the arrow keys', async () => {
    const user = userEvent.setup()
    render(<Graph />)
    node('Parse').focus()
    await user.keyboard('{ArrowRight}{ArrowDown}{ArrowDown}')
    expect(node('Parse').style.left).toBe('210px')
    expect(node('Parse').style.top).toBe('20px')
    expect(node('Parse').hasAttribute('data-selected')).toBe(true)
  })

  it('deletes a node and its edges with Delete', async () => {
    const user = userEvent.setup()
    render(<Graph />)
    node('Fetch').focus()
    await user.keyboard('{Delete}')
    expect(screen.queryByRole('group', { name: 'Fetch' })).toBeNull()
    expect(screen.queryByRole('button', { name: /^Connection/ })).toBeNull()
    // The canvas keeps the focus instead of dropping it on the page.
    expect(document.activeElement?.getAttribute('data-slot')).toBe('node-graph')
  })

  it('deletes a selected edge with Backspace', async () => {
    const user = userEvent.setup()
    render(<Graph />)
    screen.getByRole('button', { name: 'Connection from Fetch to Parse' }).focus()
    await user.keyboard('{Backspace}')
    expect(screen.queryByRole('button', { name: /^Connection/ })).toBeNull()
    expect(node('Fetch')).toBeTruthy()
  })

  it('connects an output to an input from the keyboard', async () => {
    const user = userEvent.setup()
    const onConnect = vi.fn()
    render(<Graph onConnect={onConnect} />)

    const output = screen.getByRole('button', { name: 'Output out of Parse' })
    output.focus()
    await user.keyboard('{Enter}')
    expect(output.getAttribute('aria-pressed')).toBe('true')

    screen.getByRole('button', { name: 'Input in of Store' }).focus()
    await user.keyboard('{Enter}')
    expect(onConnect).toHaveBeenCalledWith({
      source: 'b',
      sourcePort: 'out',
      target: 'c',
      targetPort: 'in',
    })
    expect(screen.getByRole('button', { name: 'Connection from Parse to Store' })).toBeTruthy()
    expect(output.getAttribute('aria-pressed')).toBe('false')
  })

  it('cancels a pending connection with Escape', async () => {
    const user = userEvent.setup()
    const onConnect = vi.fn()
    render(<Graph onConnect={onConnect} />)
    const output = screen.getByRole('button', { name: 'Output out of Fetch' })
    output.focus()
    await user.keyboard('{Enter}{Escape}')
    expect(output.getAttribute('aria-pressed')).toBe('false')
    await user.click(screen.getByRole('button', { name: 'Input in of Parse' }))
    expect(onConnect).not.toHaveBeenCalled()
  })
})
