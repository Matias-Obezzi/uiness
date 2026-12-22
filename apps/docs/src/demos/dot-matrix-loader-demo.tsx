import { DotMatrixLoader } from '@/components/ui/dot-matrix-loader'

export default function DotMatrixLoaderDemo() {
  return (
    <div className="flex flex-wrap items-end justify-center gap-10">
      {(['wave', 'spiral', 'rain', 'random'] as const).map((pattern) => (
        <figure key={pattern} className="flex flex-col items-center gap-3">
          <DotMatrixLoader pattern={pattern} size={pattern === 'rain' ? 5 : 4} />
          <figcaption className="text-muted-foreground text-xs">{pattern}</figcaption>
        </figure>
      ))}
      <figure className="flex flex-col items-center gap-3">
        <DotMatrixLoader size={6} pattern="spiral" className="gap-1.5 text-primary *:size-2" />
        <figcaption className="text-muted-foreground text-xs">6 × 6, larger</figcaption>
      </figure>
    </div>
  )
}
