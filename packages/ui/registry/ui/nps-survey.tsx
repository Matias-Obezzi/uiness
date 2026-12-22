'use client'

import { RadioGroup as RadioGroupPrimitive } from 'radix-ui'
import * as React from 'react'
import { flushSync } from 'react-dom'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { useLabels } from '@/lib/labels'
import { cn } from '@/lib/utils'

export interface NpsSurveyLabels {
  question: string
  /** Under 0. */
  low: string
  /** Under 10. */
  high: string
  /** The follow-up question, picked by the score. */
  followUp: (score: number) => string
  submit: string
  /** Replaces the survey once it is sent. */
  thanks: string
}

export const defaultNpsSurveyLabels: NpsSurveyLabels = {
  question: 'How likely are you to recommend us to a friend or colleague?',
  low: 'Not at all likely',
  high: 'Extremely likely',
  followUp: (score) =>
    score <= 6
      ? 'What is the main thing we should improve?'
      : score <= 8
        ? 'What would make it a 10?'
        : 'What do you like most?',
  submit: 'Send',
  thanks: 'Thanks for your feedback!',
}

export type NpsCategory = 'detractor' | 'passive' | 'promoter'

/** The Net Promoter groups: 0 to 6 detract, 7 and 8 are passive, 9 and 10 promote. */
export const npsCategory = (score: number): NpsCategory =>
  score <= 6 ? 'detractor' : score <= 8 ? 'passive' : 'promoter'

const tone: Record<NpsCategory, string> = {
  detractor: 'border-b-red-500 data-[state=checked]:bg-red-600 data-[state=checked]:text-white',
  passive:
    'border-b-amber-400 data-[state=checked]:bg-amber-400 data-[state=checked]:text-amber-950',
  promoter:
    'border-b-emerald-500 data-[state=checked]:bg-emerald-700 data-[state=checked]:text-white',
}

export interface NpsSurveyProps extends Omit<React.ComponentProps<'form'>, 'onSubmit'> {
  /** Called with the score and the answer to the follow-up, which may be empty. */
  onSubmit?: (response: { score: number; comment: string }) => void
  /** Called as the score changes, before it is sent. */
  onScoreChange?: (score: number) => void
  /** Words to use instead of the English ones. A `LabelsProvider` sets them for the whole app. */
  labels?: Partial<NpsSurveyLabels>
}

/**
 * The "how likely are you to recommend us" question: eleven boxes from 0 to 10, tinted by the
 * group they fall in. Picking one opens a follow-up whose question fits the score, and sending
 * it swaps the survey for a thank-you.
 */
function NpsSurvey({
  onSubmit,
  onScoreChange,
  labels: labelsProp,
  className,
  ...props
}: NpsSurveyProps) {
  const labels = useLabels('nps-survey', defaultNpsSurveyLabels, labelsProp)
  const id = React.useId()
  const [score, setScore] = React.useState<number | null>(null)
  const [comment, setComment] = React.useState('')
  const [sent, setSent] = React.useState(false)
  const thanks = React.useRef<HTMLParagraphElement>(null)

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (score === null) return
    flushSync(() => setSent(true))
    // The form is gone, so focus lands on the thank-you that replaced it.
    thanks.current?.focus()
    onSubmit?.({ score, comment })
  }

  return (
    <form
      data-slot="nps-survey"
      data-state={sent ? 'sent' : score === null ? 'idle' : 'scored'}
      data-category={score === null ? undefined : npsCategory(score)}
      aria-labelledby={`${id}-question`}
      onSubmit={submit}
      className={cn(
        '@container flex flex-col gap-4 rounded-xl border bg-card p-4 text-card-foreground',
        className,
      )}
      {...props}
    >
      {sent ? (
        <p
          ref={thanks}
          tabIndex={-1}
          role="status"
          className="py-6 text-center font-medium outline-none"
        >
          {labels.thanks}
        </p>
      ) : (
        <>
          <div className="flex flex-col gap-3">
            <p id={`${id}-question`} className="font-medium leading-snug">
              {labels.question}
            </p>
            <RadioGroupPrimitive.Root
              data-slot="nps-survey-scale"
              aria-labelledby={`${id}-question`}
              aria-describedby={`${id}-ends`}
              value={score === null ? '' : String(score)}
              onValueChange={(v) => {
                setScore(Number(v))
                onScoreChange?.(Number(v))
              }}
              // Two rows, six and five, until one row leaves each box 44px wide for a finger.
              className="grid grid-cols-6 gap-1 @xl:grid-cols-11 pointer-fine:@md:grid-cols-11"
            >
              {Array.from({ length: 11 }, (_, n) => (
                <RadioGroupPrimitive.Item
                  // biome-ignore lint/suspicious/noArrayIndexKey: the scale is fixed
                  key={n}
                  value={String(n)}
                  data-category={npsCategory(n)}
                  className={cn(
                    'flex h-9 items-center justify-center rounded-md border border-b-[3px] font-medium text-sm tabular-nums outline-none transition-colors hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 pointer-coarse:h-11',
                    tone[npsCategory(n)],
                  )}
                >
                  {n}
                </RadioGroupPrimitive.Item>
              ))}
            </RadioGroupPrimitive.Root>
            <p
              id={`${id}-ends`}
              className="flex justify-between gap-4 text-muted-foreground text-xs"
            >
              <span>
                <span className="sr-only">0: </span>
                {labels.low}
              </span>
              <span className="text-end">
                <span className="sr-only">10: </span>
                {labels.high}
              </span>
            </p>
          </div>
          {score !== null && (
            <div className="flex flex-col gap-2 transition-[opacity,translate] duration-(--duration-normal,200ms) starting:translate-y-1 starting:opacity-0 motion-reduce:transition-none">
              <label htmlFor={`${id}-comment`} className="font-medium text-sm">
                {labels.followUp(score)}
              </label>
              <Textarea
                id={`${id}-comment`}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
              />
              <Button type="submit" className="self-end">
                {labels.submit}
              </Button>
            </div>
          )}
        </>
      )}
    </form>
  )
}

export { NpsSurvey }
