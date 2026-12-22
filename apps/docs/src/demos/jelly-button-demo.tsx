import { HeartIcon } from 'lucide-react'
import { JellyButton } from '@/components/ui/jelly-button'

export default function JellyButtonDemo() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-4">
      <JellyButton>Press and hold</JellyButton>
      <JellyButton className="text-white [--jelly:var(--color-rose-500)]">
        <HeartIcon /> Like
      </JellyButton>
    </div>
  )
}
