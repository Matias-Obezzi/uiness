import { PixelImage } from '@/components/ui/pixel-image'

export default function PixelImageDemo() {
  return (
    <div className="grid w-full max-w-xl gap-4 sm:grid-cols-2">
      <PixelImage
        src="/img/gallery-2.png"
        alt="A gallery photo that sharpens as it scrolls in"
        pixelateOnHover
        className="aspect-[4/3] rounded-xl border"
      />
      <PixelImage
        src="/img/gallery-4.png"
        alt="A gallery photo that sharpens on hover"
        trigger="hover"
        className="aspect-[4/3] rounded-xl border"
      />
    </div>
  )
}
