import { ThinkingLoader } from '@/components/ui/thinking-loader'

export default function ThinkingLoaderDemo() {
  return (
    <div className="flex w-full max-w-sm flex-col gap-5">
      <ThinkingLoader />
      <ThinkingLoader
        phrases={['Reading files…', 'Searching the codebase…', 'Drafting a plan…']}
        elapsed
      />
    </div>
  )
}
