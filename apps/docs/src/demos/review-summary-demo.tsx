import { type Review, ReviewSummary } from '@/components/ui/review-summary'

const reviews: Review[] = [
  {
    id: '1',
    author: 'Lucía M.',
    rating: 5,
    date: '2026-12-12T12:00',
    title: 'Warm without the bulk',
    body: 'I wore it on a windy hike at four degrees and stayed warm the whole way up. The cuffs keep the cold out and it packs into its own pocket.',
    verified: true,
    helpful: 24,
    unhelpful: 1,
    photos: [
      { src: '/img/gallery-1.png', alt: 'Jacket on the trail' },
      { src: '/img/gallery-2.png', alt: 'Packed into its pocket' },
    ],
  },
  {
    id: '2',
    author: 'Tom R.',
    rating: 2,
    date: '2026-12-18T12:00',
    title: 'Runs small',
    body: 'The quality is good, but I usually wear a medium and this medium is tight across the shoulders. I had to send it back for a large, which took nine days to arrive. Once it came the fit was right, so check the size chart and go one up if you are between sizes. Taking off stars for the slow exchange more than the jacket itself, which is well made and warm enough for the city.',
    verified: true,
    helpful: 41,
    unhelpful: 3,
    reply: {
      author: 'Northwind Outfitters',
      date: '2026-12-19T12:00',
      body: 'Thanks, Tom. We added a note to the size chart and sped up exchanges over the holidays.',
    },
  },
  {
    id: '3',
    author: 'Mei',
    rating: 4,
    date: '2026-11-30T12:00',
    body: 'Great value for the price. The zipper is a little stiff at first.',
    helpful: 6,
  },
  {
    id: '4',
    author: 'Sam K.',
    rating: 5,
    date: '2026-12-02T12:00',
    title: 'Second one I bought',
    body: 'The first lasted three winters. Same quality as before.',
    verified: true,
    helpful: 12,
    photos: [{ src: '/img/gallery-3.png', alt: 'Two jackets side by side' }],
  },
  {
    id: '5',
    author: 'Priya',
    rating: 3,
    date: '2026-12-20T12:00',
    body: 'Fine for the city, not warm enough for real cold.',
    helpful: 3,
    unhelpful: 2,
  },
  {
    id: '6',
    author: 'Jonas',
    rating: 5,
    date: '2026-12-21T12:00',
    body: 'Light, warm, and the color is exactly like the photos.',
    verified: true,
    helpful: 2,
    photos: [{ src: '/img/gallery-4.png', alt: 'The jacket in green' }],
  },
  {
    id: '7',
    author: 'Ana P.',
    rating: 4,
    date: '2026-11-12T12:00',
    body: 'Comfortable and warm. Wish it had an inside pocket.',
    helpful: 8,
  },
]

export default function ReviewSummaryDemo() {
  return (
    <ReviewSummary
      className="w-full max-w-4xl"
      reviews={reviews}
      pageSize={4}
      aspects={[
        { label: 'Quality', value: 4.6 },
        { label: 'Value', value: 4.2 },
        { label: 'Fit', value: 3.4 },
      ]}
    />
  )
}
