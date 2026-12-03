import { AspectRatio } from '@/components/ui/aspect-ratio'

export default function AspectRatioDemo() {
  return (
    <div className="w-full max-w-sm">
      <AspectRatio ratio={16 / 9} className="rounded-lg bg-muted">
        <img
          src="/img/gallery-1.png"
          alt="A landscape cropped to 16 by 9"
          className="size-full object-cover"
        />
      </AspectRatio>
    </div>
  )
}
