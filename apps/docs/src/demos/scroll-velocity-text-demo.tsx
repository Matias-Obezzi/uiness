import { ScrollVelocityText } from '@/components/ui/scroll-velocity-text'

export default function ScrollVelocityTextDemo() {
  return (
    <div className="flex flex-col items-center gap-2 py-8 text-center">
      <ScrollVelocityText asChild>
        <h3 className="font-black text-5xl uppercase tracking-tighter sm:text-7xl">Scroll</h3>
      </ScrollVelocityText>
      <ScrollVelocityText asChild intensity={1.6}>
        <p className="font-black text-5xl text-muted-foreground uppercase tracking-tighter sm:text-7xl">
          Faster
        </p>
      </ScrollVelocityText>
      <p className="mt-4 text-muted-foreground text-sm">
        Scroll the page and watch the words lean.
      </p>
    </div>
  )
}
