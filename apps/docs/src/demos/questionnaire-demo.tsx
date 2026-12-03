import { useState } from 'react'
import { Button } from '@/components/ui/button'
import {
  Questionnaire,
  QuestionnaireActions,
  QuestionnaireChoice,
  QuestionnaireChoices,
  QuestionnaireDescription,
  QuestionnaireError,
  QuestionnaireInput,
  QuestionnaireItem,
  QuestionnaireNext,
  QuestionnairePrevious,
  QuestionnaireProgress,
  QuestionnaireSkip,
  QuestionnaireSubmit,
  QuestionnaireTitle,
  type QuestionnaireValues,
} from '@/components/ui/questionnaire'

export default function QuestionnaireDemo() {
  const [result, setResult] = useState<QuestionnaireValues | null>(null)

  if (result) {
    return (
      <div className="flex w-full max-w-md flex-col items-start gap-4">
        <p className="font-semibold text-lg">Thanks, that is all.</p>
        <pre className="w-full overflow-x-auto rounded-lg bg-muted p-3 text-xs">
          {JSON.stringify(result, null, 2)}
        </pre>
        <Button variant="outline" onClick={() => setResult(null)}>
          Start over
        </Button>
      </div>
    )
  }

  return (
    <Questionnaire onSubmit={setResult} className="w-full max-w-md">
      <QuestionnaireProgress />
      <QuestionnaireItem name="role" required>
        <QuestionnaireTitle>What best describes you?</QuestionnaireTitle>
        <QuestionnaireDescription>Press a letter to pick an answer.</QuestionnaireDescription>
        <QuestionnaireChoices>
          <QuestionnaireChoice value="design">Designer</QuestionnaireChoice>
          <QuestionnaireChoice value="engineering">Engineer</QuestionnaireChoice>
          <QuestionnaireChoice value="product">Product manager</QuestionnaireChoice>
        </QuestionnaireChoices>
        <QuestionnaireError />
      </QuestionnaireItem>
      <QuestionnaireItem name="goals" multiple required>
        <QuestionnaireTitle>What do you want to build?</QuestionnaireTitle>
        <QuestionnaireDescription>Pick all that apply.</QuestionnaireDescription>
        <QuestionnaireChoices>
          <QuestionnaireChoice value="marketing">A marketing site</QuestionnaireChoice>
          <QuestionnaireChoice value="dashboard">A dashboard</QuestionnaireChoice>
          <QuestionnaireChoice value="app">A mobile app</QuestionnaireChoice>
        </QuestionnaireChoices>
        <QuestionnaireError />
      </QuestionnaireItem>
      <QuestionnaireItem name="team">
        <QuestionnaireTitle>What is your team called?</QuestionnaireTitle>
        <QuestionnaireInput placeholder="Acme" />
      </QuestionnaireItem>
      <QuestionnaireActions>
        <QuestionnairePrevious />
        <div className="ml-auto flex gap-2">
          <QuestionnaireSkip />
          <QuestionnaireNext />
          <QuestionnaireSubmit />
        </div>
      </QuestionnaireActions>
    </Questionnaire>
  )
}
