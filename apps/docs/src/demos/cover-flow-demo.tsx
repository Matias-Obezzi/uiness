import { CoverFlow } from '@/components/ui/cover-flow'

const albums = [
  { title: 'Harbor Lights', image: '/img/gallery-1.png' },
  { title: 'Low Tide', image: '/img/gallery-2.png' },
  { title: 'Northern Static', image: '/img/gallery-3.png' },
  { title: 'Paper Moons', image: '/img/gallery-4.png' },
  { title: 'Slow Weather', image: '/img/gallery-5.png' },
  { title: 'Glass Garden', image: '/img/gallery-1.png' },
  { title: 'Late Bloom', image: '/img/gallery-2.png' },
]

export default function CoverFlowDemo() {
  return (
    <CoverFlow aria-label="Albums" reflection className="w-full pb-28">
      {albums.map((album) => (
        <figure key={album.title} className="w-36 sm:w-44">
          <img
            src={album.image}
            alt={album.title}
            draggable={false}
            className="aspect-square w-full rounded-lg object-cover shadow-lg"
          />
        </figure>
      ))}
    </CoverFlow>
  )
}
