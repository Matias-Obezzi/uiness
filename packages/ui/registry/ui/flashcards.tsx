'use client'

import * as React from 'react'
import { flushSync } from 'react-dom'
import { Button } from '@/components/ui/button'
import { FlipCard, FlipCardBack, FlipCardFront } from '@/components/ui/flip-card'
import { Kbd, KbdGroup } from '@/components/ui/kbd'
import { Progress } from '@/components/ui/progress'
import { useLabels } from '@/lib/labels'
import { cn } from '@/lib/utils'

export type FlashcardGrade = 'again' | 'hard' | 'good' | 'easy'

export interface FlashcardsLabels {
  /** Names the deck. */
  deck: string
  /** Small caption on the front face. */
  question: string
  /** Small caption on the back face. */
  answer: string
  showAnswer: string
  again: string
  hard: string
  good: string
  easy: string
  /** Above the bar: cards out of the queue so far. */
  progress: (done: number, total: number) => string
  /** Heads the summary. */
  complete: string
  /** Under the summary heading. */
  summary: (cards: number, reviews: number) => string
  restart: string
}

export const defaultFlashcardsLabels: FlashcardsLabels = {
  deck: 'Flashcards',
  question: 'Question',
  answer: 'Answer',
  showAnswer: 'Show answer',
  again: 'Again',
  hard: 'Hard',
  good: 'Good',
  easy: 'Easy',
  progress: (done, total) => `${done} of ${total} done`,
  complete: 'Session complete',
  summary: (cards, reviews) =>
    `${cards} ${cards === 1 ? 'card' : 'cards'} in ${reviews} ${reviews === 1 ? 'review' : 'reviews'}`,
  restart: 'Study again',
}

export interface Flashcard {
  id: string
  front: React.ReactNode
  back: React.ReactNode
}

const GRADES: FlashcardGrade[] = ['again', 'hard', 'good', 'easy']
/** How many cards come before a card graded again or hard shows up once more. Good and easy end it. */
const AHEAD: Partial<Record<FlashcardGrade, number>> = { again: 2, hard: 4 }

/** The queue after grading its first card: put back a few places in, or gone. */
export function requeue(queue: string[], grade: FlashcardGrade): string[] {
  const [card, ...rest] = queue
  const ahead = AHEAD[grade]
  if (card === undefined || ahead === undefined) return rest
  rest.splice(Math.min(ahead, rest.length), 0, card)
  return rest
}

export interface FlashcardsProps extends Omit<React.ComponentProps<'section'>, 'children'> {
  /** The deck, in the order to study it. Change the `key` to start a new deck. */
  cards: Flashcard[]
  /** Called on every grade, to keep long term intervals where you store the deck. */
  onGrade?: (card: Flashcard, grade: FlashcardGrade) => void
  /** Words to use instead of the English ones. A `LabelsProvider` sets them for the whole app. */
  labels?: Partial<FlashcardsLabels>
}

const inTextField = (el: EventTarget) =>
  el instanceof Element && !!el.closest('input, textarea, select, [contenteditable=true]')

/**
 * A study session. Each card turns over to its answer with Space or the button, then you grade
 * yourself with Again, Hard, Good or Easy, or the keys 1 to 4. Again puts the card back two
 * places in and Hard four, so it comes round once more this session; Good and Easy take it out.
 * A bar counts the cards done, and a summary of the grades ends the session.
 */
function Flashcards({ cards, onGrade, labels: labelsProp, className, ...props }: FlashcardsProps) {
  const labels = useLabels('flashcards', defaultFlashcardsLabels, labelsProp)
  const id = React.useId()
  const [queue, setQueue] = React.useState(() => cards.map((c) => c.id))
  const [reviews, setReviews] = React.useState<FlashcardGrade[]>([])
  const [flipped, setFlipped] = React.useState(false)
  const front = React.useRef<HTMLDivElement>(null)
  const back = React.useRef<HTMLDivElement>(null)
  const summary = React.useRef<HTMLHeadingElement>(null)

  const card = cards.find((c) => c.id === queue[0])
  const done = cards.length - new Set(queue).size

  // Focus follows the face in view, so screen readers read it and Space and 1 to 4 keep working.
  const flip = (next: boolean) => {
    flushSync(() => setFlipped(next))
    ;(next ? back : front).current?.focus()
  }

  const grade = (g: FlashcardGrade) => {
    if (!card || !flipped) return
    flushSync(() => {
      setQueue((q) => requeue(q, g))
      setReviews((r) => [...r, g])
      setFlipped(false)
    })
    ;(front.current ?? summary.current)?.focus()
    onGrade?.(card, g)
  }

  const restart = () => {
    flushSync(() => {
      setQueue(cards.map((c) => c.id))
      setReviews([])
    })
    front.current?.focus()
  }

  const keyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    if (!card || e.altKey || e.ctrlKey || e.metaKey || inTextField(e.target)) return
    const target = e.target as Element
    if (e.key === ' ' && !target.closest('button, a[href]')) {
      e.preventDefault()
      flip(!flipped)
    }
    const g = GRADES[Number(e.key) - 1]
    if (flipped && g) {
      e.preventDefault()
      grade(g)
    }
  }

  const face =
    'flex min-h-48 flex-col gap-2 p-5 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50'
  const caption = 'text-muted-foreground text-xs uppercase tracking-wide'

  return (
    <section
      data-slot="flashcards"
      data-state={card ? (flipped ? 'answer' : 'question') : 'complete'}
      aria-label={labels.deck}
      onKeyDown={keyDown}
      className={cn('flex flex-col gap-4', className)}
      {...props}
    >
      <div className="flex flex-col gap-1.5">
        <p id={`${id}-progress`} className="text-muted-foreground text-xs tabular-nums">
          {labels.progress(done, cards.length)}
        </p>
        <Progress
          aria-labelledby={`${id}-progress`}
          value={cards.length ? (done / cards.length) * 100 : 0}
        />
      </div>

      {card ? (
        <>
          {/* A fresh card per review, so the next card never shows its answer while turning back. */}
          <FlipCard key={reviews.length} trigger="manual" flipped={flipped}>
            <FlipCardFront ref={front} tabIndex={-1} className={face}>
              <span className={caption}>{labels.question}</span>
              <div className="flex flex-1 items-center justify-center text-center text-lg">
                {card.front}
              </div>
            </FlipCardFront>
            <FlipCardBack ref={back} tabIndex={-1} className={face}>
              <span className={caption}>{labels.answer}</span>
              <div className="flex flex-1 items-center justify-center text-center">{card.back}</div>
            </FlipCardBack>
          </FlipCard>

          {flipped ? (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {GRADES.map((g, i) => (
                <Button
                  key={g}
                  variant="outline"
                  data-grade={g}
                  aria-keyshortcuts={String(i + 1)}
                  onClick={() => grade(g)}
                >
                  {labels[g]}
                  <Kbd aria-hidden="true" className="pointer-coarse:hidden">
                    {i + 1}
                  </Kbd>
                </Button>
              ))}
            </div>
          ) : (
            <Button aria-keyshortcuts="Space" onClick={() => flip(true)} className="self-center">
              {labels.showAnswer}
              <KbdGroup
                keys="space"
                aria-hidden="true"
                className="pointer-coarse:hidden [&_[data-slot=kbd]]:bg-primary-foreground/15 [&_[data-slot=kbd]]:text-primary-foreground"
              />
            </Button>
          )}
        </>
      ) : (
        <div
          data-slot="flashcards-summary"
          className="flex flex-col items-center gap-3 rounded-xl border p-6 text-center"
        >
          <h3 ref={summary} tabIndex={-1} className="font-medium text-lg outline-none">
            {labels.complete}
          </h3>
          <p className="text-muted-foreground text-sm">
            {labels.summary(cards.length, reviews.length)}
          </p>
          <dl className="grid w-full max-w-sm grid-cols-4 gap-2">
            {GRADES.map((g) => (
              <div key={g} className="flex flex-col-reverse gap-0.5">
                <dt className="text-muted-foreground text-xs">{labels[g]}</dt>
                <dd className="font-semibold text-xl tabular-nums">
                  {reviews.filter((r) => r === g).length}
                </dd>
              </div>
            ))}
          </dl>
          <Button variant="outline" onClick={restart}>
            {labels.restart}
          </Button>
        </div>
      )}
    </section>
  )
}

export { Flashcards }
