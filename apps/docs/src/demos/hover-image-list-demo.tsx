import { HoverImageList, HoverImageListItem } from '@/components/ui/hover-image-list'

const projects = [
  { name: 'Northwind', meta: 'Branding, 2025', image: '/img/gallery-1.png' },
  { name: 'Lumen', meta: 'Product, 2024', image: '/img/gallery-2.png' },
  { name: 'Harbor', meta: 'Web, 2024', image: '/img/gallery-3.png' },
  { name: 'Fieldnotes', meta: 'Editorial, 2023', image: '/img/gallery-4.png' },
]

export default function HoverImageListDemo() {
  return (
    <HoverImageList className="w-full max-w-2xl">
      {projects.map((p) => (
        <HoverImageListItem
          key={p.name}
          href="#"
          image={p.image}
          meta={p.meta}
          onClick={(e) => e.preventDefault()}
        >
          {p.name}
        </HoverImageListItem>
      ))}
    </HoverImageList>
  )
}
