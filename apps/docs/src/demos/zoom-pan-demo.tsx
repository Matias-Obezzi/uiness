import { ZoomPan } from '@/components/ui/zoom-pan'

const NOTES = [
  { title: 'Moodboard', x: 40, y: 40, image: '/img/gallery-1.png' },
  { title: 'Palette', x: 320, y: 80, image: '/img/gallery-2.png' },
  { title: 'Type', x: 120, y: 300, image: '/img/gallery-3.png' },
  { title: 'Layout', x: 560, y: 260, image: '/img/gallery-4.png' },
  { title: 'Final', x: 860, y: 120, image: '/img/gallery-5.png' },
]

export default function ZoomPanDemo() {
  return (
    <ZoomPan minimap defaultViewport={{ x: 0, y: 0, zoom: 0.6 }} className="h-96 w-full">
      {NOTES.map((note) => (
        <figure
          key={note.title}
          className="absolute w-56 overflow-hidden rounded-lg border bg-card shadow-sm"
          style={{ left: note.x, top: note.y }}
        >
          <img
            src={note.image}
            alt=""
            draggable={false}
            className="aspect-video w-full object-cover"
          />
          <figcaption className="px-3 py-2 font-medium text-sm">{note.title}</figcaption>
        </figure>
      ))}
    </ZoomPan>
  )
}
