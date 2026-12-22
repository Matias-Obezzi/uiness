import { useState } from 'react'
import { MindMap, type MindMapNode } from '@/components/ui/mind-map'

const START: MindMapNode = {
  id: 'root',
  label: 'Product launch',
  children: [
    {
      id: 'design',
      label: 'Design',
      children: [
        { id: 'logo', label: 'Logo' },
        { id: 'site', label: 'Landing page' },
      ],
    },
    {
      id: 'build',
      label: 'Build',
      children: [
        { id: 'api', label: 'API' },
        { id: 'app', label: 'Mobile app' },
      ],
    },
    { id: 'pricing', label: 'Pricing' },
    {
      id: 'market',
      label: 'Marketing',
      children: [
        { id: 'ads', label: 'Ads' },
        { id: 'press', label: 'Press kit' },
        { id: 'social', label: 'Social posts' },
      ],
    },
    { id: 'support', label: 'Support', children: [{ id: 'docs', label: 'Docs' }] },
  ],
}

export default function MindMapDemo() {
  const [tree, setTree] = useState(START)
  return <MindMap value={tree} onChange={setTree} className="h-[28rem] w-full" />
}
