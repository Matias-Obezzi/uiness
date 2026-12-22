import { type TraceSpan, TraceWaterfall } from '@/components/ui/trace-waterfall'

const spans: TraceSpan[] = [
  { id: 'run', name: 'agent.run', kind: 'custom', start: 0, end: 4200 },
  {
    id: 'plan',
    parentId: 'run',
    name: 'plan',
    kind: 'llm',
    start: 20,
    end: 900,
    attributes: { model: 'claude-sonnet-5-5', 'tokens.in': 1840, 'tokens.out': 212 },
  },
  {
    id: 'recall',
    parentId: 'run',
    name: 'vector.search',
    kind: 'retrieval',
    start: 950,
    end: 1280,
    attributes: { index: 'docs', k: 8 },
  },
  {
    id: 'web',
    parentId: 'run',
    name: 'web.search',
    kind: 'tool',
    start: 1300,
    end: 2600,
    attributes: { query: 'vendor pricing 2026' },
  },
  {
    id: 'api',
    parentId: 'web',
    name: 'GET /search',
    kind: 'http',
    start: 1340,
    end: 2080,
    attributes: { 'http.status': 200 },
  },
  {
    id: 'page',
    parentId: 'web',
    name: 'GET /pricing',
    kind: 'http',
    start: 2120,
    end: 2560,
    status: 'error',
    attributes: { 'http.status': 503, error: 'Service unavailable' },
  },
  {
    id: 'answer',
    parentId: 'run',
    name: 'answer',
    kind: 'llm',
    start: 2640,
    end: 4160,
    attributes: { model: 'claude-sonnet-5-5', 'tokens.in': 6120, 'tokens.out': 845 },
  },
]

export default function TraceWaterfallDemo() {
  return <TraceWaterfall className="w-full max-w-2xl" spans={spans} />
}
