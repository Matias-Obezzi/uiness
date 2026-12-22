import { Flashcards } from '@/components/ui/flashcards'

const capitals = [
  ['Australia', 'Canberra'],
  ['Canada', 'Ottawa'],
  ['Brazil', 'Brasília'],
  ['Turkey', 'Ankara'],
  ['New Zealand', 'Wellington'],
  ['Switzerland', 'Bern'],
]

const cards = capitals.map(([country, capital]) => ({
  id: country as string,
  front: <span className="font-medium">What is the capital of {country}?</span>,
  back: <span className="font-semibold text-2xl">{capital}</span>,
}))

export default function FlashcardsDemo() {
  return <Flashcards cards={cards} className="w-full max-w-md" />
}
