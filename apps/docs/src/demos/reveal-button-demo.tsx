import { RevealButton } from '@/components/ui/reveal-button'

export default function RevealButtonDemo() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-4">
      <RevealButton reveal="splice" revealLabel="Let's go">
        Get started
      </RevealButton>
      <RevealButton reveal="curtain" variant="outline" revealLabel="It's free">
        Sign up
      </RevealButton>
      <RevealButton reveal="iris" variant="secondary" revealLabel="Say hi">
        Contact us
      </RevealButton>
    </div>
  )
}
