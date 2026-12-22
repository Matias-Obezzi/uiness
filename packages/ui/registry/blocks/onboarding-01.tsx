'use client'

import {
  BarChart3Icon,
  CodeIcon,
  GlobeIcon,
  type LucideIcon,
  MegaphoneIcon,
  PaletteIcon,
  PartyPopperIcon,
  RocketIcon,
  UsersIcon,
  WorkflowIcon,
} from 'lucide-react'
import * as React from 'react'
import { AvatarPicker, GeneratedAvatar } from '@/components/ui/avatar-picker'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { confetti } from '@/components/ui/confetti'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  RadioCards,
  RadioCardsDescription,
  RadioCardsIcon,
  RadioCardsItem,
  RadioCardsTitle,
} from '@/components/ui/radio-cards'
import { Stepper } from '@/components/ui/stepper'
import { TagInput } from '@/components/ui/tag-input'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { cn } from '@/lib/utils'

export type OnboardingStepId = 'profile' | 'workspace' | 'role' | 'invite'

export interface OnboardingValues {
  name: string
  /** Which of the name's generated avatars was picked. */
  avatarSeed: number
  workspace: string
  /** The workspace's address, after `urlPrefix`. */
  slug: string
  role: string
  goals: string[]
  /** Emails to invite. */
  invites: string[]
}

export interface OnboardingOption {
  value: string
  label: string
  description?: string
  icon?: LucideIcon
}

export interface Onboarding01Labels {
  profile: string
  profileTitle: string
  profileDescription: string
  workspace: string
  workspaceTitle: string
  workspaceDescription: string
  workspaceName: string
  workspaceUrl: string
  role: string
  roleTitle: string
  roleDescription: string
  goals: string
  goalsHint: string
  invite: string
  inviteTitle: string
  inviteDescription: string
  emails: string
  back: string
  next: string
  finish: string
  nameRequired: string
  workspaceRequired: string
  slugInvalid: string
  roleRequired: string
  emailInvalid: string
  doneTitle: string
  doneDescription: string
  invited: string
}

export interface Onboarding01Props extends Omit<React.ComponentProps<'section'>, 'onSubmit'> {
  /** Which steps to show, in order. The "all set" screen always comes last. */
  steps?: OnboardingStepId[]
  /** Values to start from, like a name you already know. */
  defaultValues?: Partial<OnboardingValues>
  /** The role cards. */
  roles?: OnboardingOption[]
  /** The goal cards, any number of which can be picked. */
  goals?: OnboardingOption[]
  /** Shown before the slug, like `app.example.com/`. */
  urlPrefix?: string
  /** Called with every value on the last step. Return a promise to keep the button busy. */
  onComplete?: (values: OnboardingValues) => unknown
  labels?: Partial<Onboarding01Labels>
}

const allSteps: OnboardingStepId[] = ['profile', 'workspace', 'role', 'invite']

const defaultRoles: OnboardingOption[] = [
  { value: 'engineering', label: 'Engineering', description: 'Ship and fix', icon: CodeIcon },
  { value: 'design', label: 'Design', description: 'Shape the product', icon: PaletteIcon },
  { value: 'product', label: 'Product', description: 'Decide what is next', icon: RocketIcon },
  { value: 'marketing', label: 'Marketing', description: 'Tell the world', icon: MegaphoneIcon },
]

const defaultGoals: OnboardingOption[] = [
  {
    value: 'plan',
    label: 'Plan projects',
    description: 'Roadmaps and sprints',
    icon: WorkflowIcon,
  },
  {
    value: 'track',
    label: 'Track metrics',
    description: 'Dashboards and goals',
    icon: BarChart3Icon,
  },
  { value: 'team', label: 'Work with my team', description: 'Docs and comments', icon: UsersIcon },
]

const defaultLabels: Onboarding01Labels = {
  profile: 'Profile',
  profileTitle: 'Tell us about you',
  profileDescription: 'Pick an avatar and the name your team will see.',
  workspace: 'Workspace',
  workspaceTitle: 'Name your workspace',
  workspaceDescription: 'You can change both later in settings.',
  workspaceName: 'Workspace name',
  workspaceUrl: 'Workspace URL',
  role: 'Role',
  roleTitle: 'What do you do?',
  roleDescription: 'We use this to set up your first views.',
  goals: 'What do you want to do first?',
  goalsHint: 'Pick any.',
  invite: 'Invite',
  inviteTitle: 'Invite your team',
  inviteDescription: 'Type or paste emails. You can skip this and invite people later.',
  emails: 'Emails',
  back: 'Back',
  next: 'Next',
  finish: 'Finish',
  nameRequired: 'Enter your name.',
  workspaceRequired: 'Enter a workspace name.',
  slugInvalid: 'Use at least 3 lowercase letters, numbers or dashes.',
  roleRequired: 'Pick a role.',
  emailInvalid: 'That does not look like an email address.',
  doneTitle: 'You are all set',
  doneDescription: 'Your workspace is ready. Here is what we set up.',
  invited: 'Invites sent',
}

/** "Acme Studio!" → "acme-studio": accents dropped, anything else becomes one dash. */
export function slugify(text: string) {
  return text
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
}

const SLUG = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

type Errors = Partial<Record<'name' | 'workspace' | 'slug' | 'role', string>>

function validate(step: OnboardingStepId, v: OnboardingValues, labels: Onboarding01Labels) {
  const errors: Errors = {}
  if (step === 'profile' && !v.name.trim()) errors.name = labels.nameRequired
  if (step === 'workspace') {
    if (!v.workspace.trim()) errors.workspace = labels.workspaceRequired
    if (v.slug.length < 3 || !SLUG.test(v.slug)) errors.slug = labels.slugInvalid
  }
  if (step === 'role' && !v.role) errors.role = labels.roleRequired
  return errors
}

/**
 * A signup wizard: a profile with a generated avatar, a workspace whose address follows its
 * name, a role and goals picked from cards, teammates to invite, and an "all set" screen with a
 * burst of confetti. Each step checks itself before Next, Back keeps what was typed, and steps
 * slide in from the side they come from (a fade with reduced motion).
 */
function Onboarding01({
  steps = allSteps,
  defaultValues,
  roles = defaultRoles,
  goals = defaultGoals,
  urlPrefix = 'app.example.com/',
  onComplete,
  labels: labelsProp,
  className,
  ...props
}: Onboarding01Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const id = React.useId()
  const reduced = useReducedMotion()
  const [values, setValues] = React.useState<OnboardingValues>(() => {
    const workspace = defaultValues?.workspace ?? ''
    return {
      name: '',
      avatarSeed: 0,
      slug: slugify(workspace),
      role: '',
      goals: [],
      invites: [],
      ...defaultValues,
      workspace,
    }
  })
  // The slug follows the workspace name until someone edits it by hand.
  const [slugTouched, setSlugTouched] = React.useState(Boolean(defaultValues?.slug))
  const [index, setIndex] = React.useState(0)
  const [tried, setTried] = React.useState(false)
  const [busy, setBusy] = React.useState(false)
  const done = index >= steps.length
  const step = steps[index]
  const errors = step && tried ? validate(step, values, labels) : {}

  const panel = React.useRef<HTMLDivElement>(null)
  const heading = React.useRef<HTMLHeadingElement>(null)
  const celebrate = React.useRef<HTMLSpanElement>(null)
  const previous = React.useRef(index)

  // The new step slides in from the side it comes from, and takes focus so it is read out.
  React.useLayoutEffect(() => {
    const from = previous.current
    previous.current = index
    if (from === index) return
    heading.current?.focus({ preventScroll: true })
    const el = panel.current
    if (!el || typeof el.animate !== 'function') return
    const dx = (index > from ? 1 : -1) * 32
    el.animate(
      reduced
        ? [{ opacity: 0 }, { opacity: 1 }]
        : [
            { opacity: 0, transform: `translateX(${dx}px)` },
            { opacity: 1, transform: 'none' },
          ],
      { duration: reduced ? 150 : 320, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' },
    )
  }, [index, reduced])

  React.useEffect(() => {
    if (done) confetti({ element: celebrate.current, particleCount: 90, spread: 80 })
  }, [done])

  const set = (patch: Partial<OnboardingValues>) => setValues((v) => ({ ...v, ...patch }))

  const goTo = (next: number) => {
    setTried(false)
    setIndex(next)
  }

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!step) return
    const found = validate(step, values, labels)
    const first = Object.keys(found)[0]
    if (first) {
      setTried(true)
      // The avatar picker draws its own name field, so it is found by tag.
      const field =
        first === 'name'
          ? event.currentTarget.querySelector<HTMLElement>('[data-slot=avatar-picker] input')
          : event.currentTarget.querySelector<HTMLElement>(`[data-field=${first}]`)
      field?.focus()
      return
    }
    if (index < steps.length - 1) return goTo(index + 1)
    setBusy(true)
    try {
      await onComplete?.(values)
      goTo(steps.length)
    } finally {
      setBusy(false)
    }
  }

  const error = (key: keyof Errors) =>
    errors[key] ? (
      <p id={`${id}-${key}-error`} className="text-destructive text-sm">
        {errors[key]}
      </p>
    ) : null
  const invalid = (key: keyof Errors) =>
    errors[key] ? { 'aria-invalid': true as const, 'aria-describedby': `${id}-${key}-error` } : {}

  const titles: Record<OnboardingStepId, [string, string, string]> = {
    profile: [labels.profile, labels.profileTitle, labels.profileDescription],
    workspace: [labels.workspace, labels.workspaceTitle, labels.workspaceDescription],
    role: [labels.role, labels.roleTitle, labels.roleDescription],
    invite: [labels.invite, labels.inviteTitle, labels.inviteDescription],
  }

  const fields: Record<OnboardingStepId, () => React.ReactNode> = {
    profile: () => (
      <div className="flex flex-col items-center gap-2">
        <AvatarPicker
          value={{ name: values.name, seed: values.avatarSeed }}
          onValueChange={(v) => set({ name: v.name, avatarSeed: v.seed })}
        />
        <div role="alert">{error('name')}</div>
      </div>
    ),
    workspace: () => (
      <div className="flex flex-col gap-5">
        <div className="grid gap-2">
          <Label htmlFor={`${id}-workspace`}>{labels.workspaceName}</Label>
          <Input
            id={`${id}-workspace`}
            data-field="workspace"
            value={values.workspace}
            maxLength={60}
            autoComplete="organization"
            onChange={(e) => {
              const workspace = e.target.value
              set(slugTouched ? { workspace } : { workspace, slug: slugify(workspace) })
            }}
            {...invalid('workspace')}
          />
          {error('workspace')}
        </div>
        <div className="grid gap-2">
          <Label htmlFor={`${id}-slug`}>{labels.workspaceUrl}</Label>
          <div
            className={cn(
              'flex h-9 items-center rounded-md border border-input text-sm shadow-xs focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/50 pointer-coarse:h-11 dark:bg-input/30',
              errors.slug && 'border-destructive',
            )}
          >
            <span className="flex h-full items-center gap-1.5 border-e bg-muted/50 px-3 text-muted-foreground">
              <GlobeIcon aria-hidden className="size-3.5" />
              {urlPrefix}
            </span>
            <input
              id={`${id}-slug`}
              data-field="slug"
              value={values.slug}
              maxLength={40}
              spellCheck={false}
              autoCapitalize="none"
              onChange={(e) => {
                setSlugTouched(true)
                set({ slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-') })
              }}
              className="h-full min-w-0 flex-1 bg-transparent px-3 font-medium outline-none"
              {...invalid('slug')}
            />
          </div>
          {error('slug')}
        </div>
      </div>
    ),
    role: () => (
      <div className="flex flex-col gap-6">
        <div className="grid gap-2">
          <span id={`${id}-role-label`} className="font-medium text-sm">
            {labels.role}
          </span>
          <RadioCards
            value={values.role}
            onValueChange={(role) => set({ role })}
            aria-labelledby={`${id}-role-label`}
            className="grid-cols-[repeat(auto-fit,minmax(min(100%,7.5rem),1fr))]"
            {...invalid('role')}
          >
            {roles.map((role, i) => (
              <RadioCardsItem
                key={role.value}
                value={role.value}
                // The first card takes focus when the step asks for a role.
                data-field={i === 0 ? 'role' : undefined}
              >
                {role.icon && (
                  <RadioCardsIcon>
                    <role.icon />
                  </RadioCardsIcon>
                )}
                <RadioCardsTitle>{role.label}</RadioCardsTitle>
                {role.description && (
                  <RadioCardsDescription>{role.description}</RadioCardsDescription>
                )}
              </RadioCardsItem>
            ))}
          </RadioCards>
          {error('role')}
        </div>
        <fieldset className="grid gap-2">
          <legend className="mb-2 font-medium text-sm">
            {labels.goals}{' '}
            <span className="font-normal text-muted-foreground">{labels.goalsHint}</span>
          </legend>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,11rem),1fr))] gap-3">
            {goals.map((goal) => {
              const checked = values.goals.includes(goal.value)
              return (
                <label
                  key={goal.value}
                  htmlFor={`${id}-goal-${goal.value}`}
                  data-checked={checked || undefined}
                  className="flex cursor-pointer items-start gap-3 rounded-xl border bg-card p-4 shadow-xs transition-colors duration-(--duration-fast,150ms) hover:bg-accent/50 has-focus-visible:ring-[3px] has-focus-visible:ring-ring/50 data-checked:border-primary data-checked:bg-primary/5 motion-reduce:transition-none"
                >
                  <Checkbox
                    id={`${id}-goal-${goal.value}`}
                    checked={checked}
                    onCheckedChange={(on) =>
                      set({
                        goals: on
                          ? [...values.goals, goal.value]
                          : values.goals.filter((g) => g !== goal.value),
                      })
                    }
                    className="mt-0.5"
                  />
                  <span className="flex min-w-0 flex-col gap-0.5">
                    <span className="flex items-start gap-1.5 font-medium text-sm">
                      {goal.icon && (
                        <goal.icon
                          aria-hidden
                          className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                        />
                      )}
                      {goal.label}
                    </span>
                    {goal.description && (
                      <span className="text-muted-foreground text-sm">{goal.description}</span>
                    )}
                  </span>
                </label>
              )
            })}
          </div>
        </fieldset>
      </div>
    ),
    invite: () => (
      <div className="grid gap-2">
        <Label htmlFor={`${id}-invites`}>{labels.emails}</Label>
        <TagInput
          id={`${id}-invites`}
          value={values.invites}
          onValueChange={(invites) => set({ invites })}
          transform={(tag) => tag.trim().toLowerCase()}
          validate={(tag) => EMAIL.test(tag) || labels.emailInvalid}
          placeholder="ana@example.com, li@example.com"
        />
      </div>
    ),
  }

  return (
    <section
      data-slot="block-onboarding-01"
      aria-labelledby={`${id}-heading`}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto max-w-2xl px-4 py-12 @md:px-6 @3xl:py-16">
        <div className="overflow-hidden rounded-3xl border bg-card p-5 shadow-sm @md:p-8">
          <Stepper
            value={index}
            // Once everything is set, the earlier steps are no longer a way back.
            onValueChange={done ? undefined : goTo}
            steps={steps.map((s) => ({ title: titles[s][0] }))}
            className="mb-8"
          />
          <div ref={panel}>
            {done ? (
              <div className="flex flex-col items-center py-6 text-center">
                <span
                  ref={celebrate}
                  className="mb-5 flex size-16 items-center justify-center rounded-full bg-primary text-primary-foreground duration-(--duration-slow,300ms) animate-in zoom-in-50 motion-reduce:animate-none"
                >
                  <PartyPopperIcon aria-hidden className="size-7" />
                </span>
                <h2
                  ref={heading}
                  id={`${id}-heading`}
                  tabIndex={-1}
                  className="text-heading outline-none"
                >
                  {labels.doneTitle}
                </h2>
                <p className="mt-2 text-muted-foreground">{labels.doneDescription}</p>
                <dl className="mt-6 grid w-full max-w-sm gap-2 text-left text-sm">
                  {steps.includes('profile') && (
                    <div className="flex items-center gap-3 rounded-xl border p-3">
                      <span className="size-9 shrink-0 overflow-hidden rounded-full">
                        <GeneratedAvatar name={values.name} seed={values.avatarSeed} aria-hidden />
                      </span>
                      <dt className="sr-only">{labels.profile}</dt>
                      <dd className="truncate font-medium">{values.name}</dd>
                    </div>
                  )}
                  {steps.includes('workspace') && (
                    <div className="flex items-center justify-between gap-3 rounded-xl border p-3">
                      <dt className="text-muted-foreground">{labels.workspaceUrl}</dt>
                      <dd className="truncate font-medium">
                        {urlPrefix}
                        {values.slug}
                      </dd>
                    </div>
                  )}
                  {steps.includes('role') && values.role && (
                    <div className="flex items-center justify-between gap-3 rounded-xl border p-3">
                      <dt className="text-muted-foreground">{labels.role}</dt>
                      <dd className="font-medium">
                        {roles.find((r) => r.value === values.role)?.label ?? values.role}
                      </dd>
                    </div>
                  )}
                  {steps.includes('invite') && values.invites.length > 0 && (
                    <div className="flex items-center justify-between gap-3 rounded-xl border p-3">
                      <dt className="text-muted-foreground">{labels.invited}</dt>
                      <dd className="font-medium tabular-nums">{values.invites.length}</dd>
                    </div>
                  )}
                </dl>
              </div>
            ) : (
              step && (
                <form noValidate onSubmit={submit} aria-labelledby={`${id}-heading`}>
                  <h2
                    ref={heading}
                    id={`${id}-heading`}
                    tabIndex={-1}
                    className="text-heading outline-none"
                  >
                    {titles[step][1]}
                  </h2>
                  <p className="mt-1 text-muted-foreground">{titles[step][2]}</p>
                  <div className="mt-6">{fields[step]()}</div>
                  <div className="mt-8 flex items-center justify-between gap-3 border-t pt-5">
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => goTo(index - 1)}
                      className={cn(index === 0 && 'invisible')}
                    >
                      {labels.back}
                    </Button>
                    <Button type="submit" loading={busy}>
                      {index === steps.length - 1 ? labels.finish : labels.next}
                    </Button>
                  </div>
                </form>
              )
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

export { Onboarding01 }
