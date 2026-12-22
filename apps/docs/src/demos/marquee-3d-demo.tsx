import { Marquee3D } from '@/components/ui/marquee-3d'

const images = [1, 2, 3, 4, 5, 6, 1, 2, 3, 4, 5, 6].map((n, i) => ({
  key: i,
  src: `/img/gallery-${n}.png`,
}))

export default function Marquee3DDemo() {
  return (
    <Marquee3D className="h-[28rem] rounded-xl border bg-background">
      {images.map((image) => (
        <img
          key={image.key}
          src={image.src}
          alt=""
          className="aspect-[4/3] w-full rounded-xl border object-cover shadow-md"
        />
      ))}
    </Marquee3D>
  )
}
