import { useState } from 'react'
import { type GraphEdge, type GraphNode, NodeGraph } from '@/components/ui/node-graph'

const NODES: GraphNode[] = [
  {
    id: 'webhook',
    label: 'Webhook',
    content: 'POST /orders',
    position: { x: 20, y: 60 },
    inputs: [],
  },
  {
    id: 'check',
    label: 'Check stock',
    content: 'In stock or not',
    position: { x: 260, y: 40 },
    outputs: ['yes', 'no'],
  },
  { id: 'ship', label: 'Ship', content: 'Book a courier', position: { x: 520, y: 0 }, outputs: [] },
  {
    id: 'notify',
    label: 'Email customer',
    content: 'Back in a week',
    position: { x: 520, y: 140 },
  },
]

const EDGES: GraphEdge[] = [
  { id: 'webhook-check', source: 'webhook', target: 'check' },
  { id: 'check-ship', source: 'check', sourcePort: 'yes', target: 'ship' },
]

export default function NodeGraphDemo() {
  const [nodes, setNodes] = useState(NODES)
  const [edges, setEdges] = useState(EDGES)

  return (
    <NodeGraph
      nodes={nodes}
      edges={edges}
      onNodesChange={setNodes}
      onEdgesChange={setEdges}
      onConnect={(connection) =>
        setEdges((current) =>
          current.some((e) => e.source === connection.source && e.target === connection.target)
            ? current
            : [
                ...current,
                {
                  id: `${connection.source}-${connection.sourcePort}-${connection.target}`,
                  ...connection,
                },
              ],
        )
      }
      defaultViewport={{ x: 16, y: 40, zoom: 0.9 }}
      className="h-96 w-full"
    />
  )
}
