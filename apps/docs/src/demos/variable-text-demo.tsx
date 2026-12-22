import { VariableText } from '@/components/ui/variable-text'

export default function VariableTextDemo() {
  return (
    <div className="flex flex-col items-center gap-4 py-6">
      <h3 className="text-center text-5xl tracking-tight sm:text-6xl">
        <VariableText text="Weight of words" weight={[300, 900]} />
      </h3>
      <p className="text-muted-foreground text-sm">Move the pointer over the letters.</p>
    </div>
  )
}
