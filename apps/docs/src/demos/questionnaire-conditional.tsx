import { useState } from 'react'
import {
  Questionnaire,
  QuestionnaireActions,
  QuestionnaireChoice,
  QuestionnaireChoices,
  QuestionnaireError,
  QuestionnaireInput,
  QuestionnaireItem,
  QuestionnaireNext,
  QuestionnairePrevious,
  QuestionnaireProgress,
  QuestionnaireSubmit,
  QuestionnaireTitle,
  type QuestionnaireValues,
} from '@/components/ui/questionnaire'

export default function QuestionnaireConditional() {
  const [result, setResult] = useState<QuestionnaireValues | null>(null)

  return (
    <div className="flex w-full max-w-md flex-col gap-6">
      <Questionnaire onSubmit={setResult}>
        <QuestionnaireProgress />
        <QuestionnaireItem name="rating" required>
          <QuestionnaireTitle>How was your order?</QuestionnaireTitle>
          <QuestionnaireChoices>
            <QuestionnaireChoice value="good">Good</QuestionnaireChoice>
            <QuestionnaireChoice value="bad">Not great</QuestionnaireChoice>
          </QuestionnaireChoices>
          <QuestionnaireError />
        </QuestionnaireItem>
        <QuestionnaireItem name="problem" required when={(values) => values.rating === 'bad'}>
          <QuestionnaireTitle>What went wrong?</QuestionnaireTitle>
          <QuestionnaireChoices>
            <QuestionnaireChoice value="late">It came late</QuestionnaireChoice>
            <QuestionnaireChoice value="damaged">It was damaged</QuestionnaireChoice>
            <QuestionnaireChoice value="wrong">It was the wrong item</QuestionnaireChoice>
          </QuestionnaireChoices>
          <QuestionnaireError />
        </QuestionnaireItem>
        <QuestionnaireItem name="comment">
          <QuestionnaireTitle>Anything else?</QuestionnaireTitle>
          <QuestionnaireInput />
        </QuestionnaireItem>
        <QuestionnaireActions>
          <QuestionnairePrevious />
          <QuestionnaireNext className="ml-auto" />
          <QuestionnaireSubmit className="ml-auto" />
        </QuestionnaireActions>
      </Questionnaire>
      {result && (
        <pre className="overflow-x-auto rounded-lg bg-muted p-3 text-xs">
          {JSON.stringify(result, null, 2)}
        </pre>
      )}
    </div>
  )
}
