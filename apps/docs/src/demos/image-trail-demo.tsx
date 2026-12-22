import { ImageTrail } from '@/components/ui/image-trail'

const images = [1, 2, 3, 4, 5, 6].map((n) => `/img/gallery-${n}.png`)

export default function ImageTrailDemo() {
  return (
    <ImageTrail
      images={images}
      className="flex h-80 w-full items-center justify-center rounded-xl border bg-background"
    >
      <p className="font-semibold text-3xl tracking-tight">Move the pointer here</p>
    </ImageTrail>
  )
}
