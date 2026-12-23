'use client'

import {
  AwardIcon,
  BookOpenIcon,
  CheckIcon,
  CopyIcon,
  FlameIcon,
  GraduationCapIcon,
  LockIcon,
  MoonIcon,
  PrinterIcon,
  RocketIcon,
  TargetIcon,
  ZapIcon,
} from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { QRCode } from '@/components/ui/qr-code'
import { cn } from '@/lib/utils'

export interface CertificateInfo {
  recipient: string
  course: string
  /** Who gives it: the school or platform. */
  issuer: string
  /** As already written text. */
  date: string
  instructor: string
  instructorRole?: string
  credentialId: string
  /** The public page that confirms the certificate; the QR code points here. */
  verifyUrl: string
  /** As already written text: `4.5 hours`. */
  length?: string
}

export interface LearningBadge {
  id: string
  name: string
  description: string
  icon?: React.ReactNode
  earned: boolean
  /** When it was earned, as already written text. */
  date?: string
  /** How far along a locked one is, 0 to 1. */
  progress?: number
}

export interface LearningSkill {
  name: string
  /** 0 to 1. */
  level: number
}

export interface Learning05Labels {
  certificate: string
  ofCompletion: string
  awardedTo: string
  forCompleting: string
  date: string
  instructor: string
  credential: string
  verify: string
  scanToVerify: string
  print: string
  copyLink: string
  copied: string
  badges: string
  earnedCount: (earned: number, total: number) => string
  earnedOn: (date: string) => string
  locked: string
  percentDone: (n: number) => string
  skills: string
  levels: string[]
}

export interface Learning05Props extends React.ComponentProps<'section'> {
  certificate?: CertificateInfo
  badges?: LearningBadge[]
  skills?: LearningSkill[]
  labels?: Partial<Learning05Labels>
}

const defaultLabels: Learning05Labels = {
  certificate: 'Certificate',
  ofCompletion: 'of completion',
  awardedTo: 'This certifies that',
  forCompleting: 'has successfully completed',
  date: 'Date',
  instructor: 'Instructor',
  credential: 'Credential ID',
  verify: 'Verify at',
  scanToVerify: 'Scan to verify this certificate',
  print: 'Print',
  copyLink: 'Copy verify link',
  copied: 'Link copied',
  badges: 'Badges',
  earnedCount: (earned, total) => `${earned} of ${total} earned`,
  earnedOn: (date) => `Earned ${date}`,
  locked: 'Locked',
  percentDone: (n) => `${n}% of the way there`,
  skills: 'Skills',
  levels: ['Beginner', 'Intermediate', 'Advanced', 'Expert'],
}

const defaultCertificate: CertificateInfo = {
  recipient: 'Sam Rivera',
  course: 'Interface design, from layout to launch',
  issuer: 'Northfield Academy',
  date: 'December 18, 2026',
  instructor: 'Lena Varga',
  instructorRole: 'Lead instructor',
  credentialId: 'NFA-UX-2026-48213',
  verifyUrl: 'https://example.com/verify/NFA-UX-2026-48213',
  length: '4.5 hours',
}

const defaultBadges: LearningBadge[] = [
  {
    id: 'first',
    name: 'First steps',
    description: 'Finish your first lesson.',
    icon: <BookOpenIcon />,
    earned: true,
    date: 'Oct 2',
  },
  {
    id: 'streak',
    name: 'On a roll',
    description: 'Study seven days in a row.',
    icon: <FlameIcon />,
    earned: true,
    date: 'Oct 9',
  },
  {
    id: 'quiz',
    name: 'Sharp',
    description: 'Score 100% on any quiz.',
    icon: <TargetIcon />,
    earned: true,
    date: 'Nov 3',
  },
  {
    id: 'grad',
    name: 'Graduate',
    description: 'Complete a whole course.',
    icon: <GraduationCapIcon />,
    earned: true,
    date: 'Dec 18',
  },
  {
    id: 'night',
    name: 'Night owl',
    description: 'Finish ten lessons after 10 pm.',
    icon: <MoonIcon />,
    earned: false,
    progress: 0.6,
  },
  {
    id: 'fast',
    name: 'Fast track',
    description: 'Finish a course within two weeks of starting.',
    icon: <ZapIcon />,
    earned: false,
    progress: 0.25,
  },
  {
    id: 'launch',
    name: 'Ship it',
    description: 'Submit three final projects.',
    icon: <RocketIcon />,
    earned: false,
    progress: 0.33,
  },
]

const defaultSkills: LearningSkill[] = [
  { name: 'Layout and grids', level: 0.85 },
  { name: 'Typography', level: 0.7 },
  { name: 'Color and contrast', level: 0.55 },
  { name: 'Design handoff', level: 0.3 },
]

/** A ring of short guilloche lines, the security print of real certificates. */
const guilloche =
  '[background:repeating-radial-gradient(circle_at_50%_120%,transparent_0_10px,color-mix(in_oklab,currentColor_7%,transparent)_10px_11px)]'

/**
 * A certificate and what led to it: a printable certificate with a QR code and a link to
 * verify it, the badges earned and the ones still locked with how close they are, and skill
 * levels. Print shows the certificate alone.
 */
function Learning05({
  certificate = defaultCertificate,
  badges = defaultBadges,
  skills = defaultSkills,
  labels: labelsProp,
  className,
  ...props
}: Learning05Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const id = React.useId()
  const [copied, setCopied] = React.useState(false)
  const [picked, setPicked] = React.useState(badges.find((b) => b.earned)?.id ?? badges[0]?.id)
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined)
  const earned = badges.filter((b) => b.earned).length
  const badge = badges.find((b) => b.id === picked)

  React.useEffect(() => () => clearTimeout(timer.current), [])

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(certificate.verifyUrl)
      setCopied(true)
      clearTimeout(timer.current)
      timer.current = setTimeout(() => setCopied(false), 2000)
    } catch {
      // Without clipboard access the link stays on the certificate to copy by hand.
    }
  }

  return (
    <section
      data-slot="block-learning-05"
      aria-labelledby={`${id}-title`}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto flex max-w-5xl flex-col gap-8 px-4 py-8 @md:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
          <h2 id={`${id}-title`} className="font-semibold text-2xl tracking-tight">
            {labels.certificate}: {certificate.course}
          </h2>
          <div className="flex gap-2">
            <Button variant="outline" onClick={copy}>
              {copied ? <CheckIcon aria-hidden="true" /> : <CopyIcon aria-hidden="true" />}
              {copied ? labels.copied : labels.copyLink}
            </Button>
            <Button onClick={() => window.print()}>
              <PrinterIcon aria-hidden="true" />
              {labels.print}
            </Button>
          </div>
          <span role="status" className="sr-only">
            {copied ? labels.copied : ''}
          </span>
        </div>

        {/* Paper is paper: light in any theme, and what the printer gets. */}
        <article
          aria-label={`${labels.certificate} ${labels.ofCompletion}`}
          className="@container/paper relative flex flex-col rounded-xl bg-[oklch(0.99_0.01_85)] p-3 text-zinc-900 shadow-lg ring-1 ring-black/5 print:rounded-none print:shadow-none print:ring-0 @3xl:aspect-[1.414/1]"
        >
          <div className="relative flex flex-1 flex-col items-center gap-5 border-2 border-[oklch(0.62_0.11_75)] p-6 text-center outline outline-1 outline-[oklch(0.62_0.11_75)] outline-offset-[-8px] @md:p-10">
            <div
              aria-hidden="true"
              className={cn('absolute inset-0 text-[oklch(0.62_0.11_75)]', guilloche)}
            />
            <div className="relative flex items-center gap-2 font-semibold text-sm uppercase tracking-[0.3em]">
              <AwardIcon aria-hidden="true" className="size-5 text-[oklch(0.55_0.12_75)]" />
              {certificate.issuer}
            </div>
            <div className="relative">
              <p className="font-serif text-4xl tracking-wide @md/paper:text-5xl">
                {labels.certificate}
              </p>
              <p className="mt-1 text-sm text-zinc-600 uppercase tracking-[0.35em]">
                {labels.ofCompletion}
              </p>
            </div>
            <p className="relative text-sm text-zinc-600">{labels.awardedTo}</p>
            <p className="relative border-[oklch(0.62_0.11_75)] border-b px-6 pb-2 font-serif text-3xl italic @md/paper:text-4xl">
              {certificate.recipient}
            </p>
            <p className="relative max-w-xl text-sm text-zinc-600">
              {labels.forCompleting}{' '}
              <strong className="font-semibold text-zinc-900">{certificate.course}</strong>
              {certificate.length && ` · ${certificate.length}`}
            </p>

            {/* The seal: a gold rosette, drawn, so it prints sharp. */}
            <div
              aria-hidden="true"
              className="relative my-auto grid size-20 place-items-center rounded-full bg-[radial-gradient(circle_at_35%_30%,oklch(0.86_0.12_85),oklch(0.62_0.12_70))] text-[oklch(0.99_0.01_85)] shadow-md ring-4 ring-[oklch(0.62_0.11_75)]/30 ring-offset-2 ring-offset-[oklch(0.99_0.01_85)] [&_svg]:size-9"
            >
              <span className="absolute inset-1.5 rounded-full border border-current border-dashed opacity-70" />
              <AwardIcon />
            </div>

            <div className="relative grid w-full items-end gap-6 text-left @xl/paper:grid-cols-[1fr_1fr_auto]">
              <div className="flex flex-col gap-1">
                <span className="font-serif text-xl italic">{certificate.instructor}</span>
                <span className="border-zinc-400 border-t pt-1 text-xs text-zinc-600">
                  {labels.instructor}
                  {certificate.instructorRole && ` · ${certificate.instructorRole}`}
                </span>
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-lg">{certificate.date}</span>
                <span className="border-zinc-400 border-t pt-1 text-xs text-zinc-600">
                  {labels.date}
                </span>
              </div>
              <div className="flex items-end gap-3">
                <div className="text-xs text-zinc-600 @xl/paper:text-right">
                  <p>{labels.credential}</p>
                  <p className="font-mono text-zinc-900">{certificate.credentialId}</p>
                  <p className="mt-1">
                    {labels.verify}{' '}
                    <a
                      href={certificate.verifyUrl}
                      className="break-all text-zinc-900 underline underline-offset-2"
                    >
                      {certificate.verifyUrl.replace(/^https?:\/\//, '')}
                    </a>
                  </p>
                </div>
                <QRCode
                  value={certificate.verifyUrl}
                  size={84}
                  label={labels.scanToVerify}
                  animate={false}
                  className="shrink-0 bg-white p-1"
                />
              </div>
            </div>
          </div>
        </article>

        <div className="grid gap-8 print:hidden @3xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          <div className="flex flex-col gap-4">
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="font-semibold text-lg">{labels.badges}</h3>
              <span className="text-muted-foreground text-sm">
                {labels.earnedCount(earned, badges.length)}
              </span>
            </div>
            <ul className="grid grid-cols-[repeat(auto-fill,minmax(5.5rem,1fr))] gap-3">
              {badges.map((b) => (
                <li key={b.id}>
                  <button
                    type="button"
                    aria-pressed={b.id === picked}
                    aria-controls={`${id}-badge`}
                    onClick={() => setPicked(b.id)}
                    className="flex w-full flex-col items-center gap-2 rounded-xl p-2 text-center text-xs outline-none transition-colors hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-pressed:bg-accent"
                  >
                    <span
                      className={cn(
                        'relative grid size-14 place-items-center rounded-full [&_svg]:size-6',
                        b.earned
                          ? 'bg-[conic-gradient(from_200deg,var(--chart-4),var(--chart-1),var(--chart-4))] text-white shadow-md'
                          : 'bg-muted text-muted-foreground',
                      )}
                    >
                      {b.earned ? (
                        <span aria-hidden="true">{b.icon}</span>
                      ) : (
                        <>
                          <span aria-hidden="true" className="opacity-40">
                            {b.icon}
                          </span>
                          <LockIcon
                            aria-hidden="true"
                            className="absolute -right-0.5 -bottom-0.5 !size-5 rounded-full bg-background p-1 text-foreground"
                          />
                        </>
                      )}
                      {!b.earned && b.progress !== undefined && (
                        <svg
                          aria-hidden="true"
                          viewBox="0 0 36 36"
                          className="absolute inset-0 !size-full -rotate-90"
                        >
                          <circle
                            cx="18"
                            cy="18"
                            r="17"
                            fill="none"
                            stroke="var(--primary)"
                            strokeWidth="2"
                            strokeLinecap="round"
                            pathLength={100}
                            strokeDasharray={`${b.progress * 100} 100`}
                          />
                        </svg>
                      )}
                    </span>
                    <span className={cn('font-medium', !b.earned && 'text-muted-foreground')}>
                      {b.name}
                    </span>
                    {!b.earned && <span className="sr-only">, {labels.locked}</span>}
                  </button>
                </li>
              ))}
            </ul>
            <div
              id={`${id}-badge`}
              aria-live="polite"
              className="rounded-xl border bg-card p-4 text-sm"
            >
              {badge && (
                <>
                  <p className="font-semibold">{badge.name}</p>
                  <p className="text-muted-foreground">{badge.description}</p>
                  <p className="mt-2 text-xs">
                    {badge.earned
                      ? badge.date && labels.earnedOn(badge.date)
                      : badge.progress !== undefined
                        ? labels.percentDone(Math.round(badge.progress * 100))
                        : labels.locked}
                  </p>
                </>
              )}
            </div>
          </div>

          {skills.length > 0 && (
            <div className="flex flex-col gap-4">
              <h3 className="font-semibold text-lg">{labels.skills}</h3>
              <ul className="flex flex-col gap-4">
                {skills.map((s) => {
                  const level =
                    labels.levels[
                      Math.min(labels.levels.length - 1, Math.floor(s.level * labels.levels.length))
                    ]
                  return (
                    <li key={s.name} className="flex flex-col gap-1.5">
                      <div className="flex justify-between gap-2 text-sm">
                        <span className="font-medium">{s.name}</span>
                        <span className="text-muted-foreground">{level}</span>
                      </div>
                      <Progress
                        value={s.level * 100}
                        aria-label={`${s.name}: ${level}`}
                        className="h-2"
                      />
                    </li>
                  )
                })}
              </ul>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

export { Learning05 }
