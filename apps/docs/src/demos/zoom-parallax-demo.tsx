import { ZoomParallax } from '@/components/ui/zoom-parallax'

const images = [1, 2, 3, 4, 5, 6, 1].map((n) => `/img/gallery-${n}.png`)

export default function ZoomParallaxDemo() {
  return (
    <div className="w-full">
      <p className="py-10 text-center text-muted-foreground text-sm">Scroll down the page.</p>
      <ZoomParallax images={images} className="h-[250vh]" imageClassName="rounded-sm" />
      <p className="py-10 text-center text-muted-foreground text-sm">That was the whole zoom.</p>
    </div>
  )
}
