'use client'

import {
  EyeIcon,
  EyeOffIcon,
  KeyRoundIcon,
  LaptopIcon,
  ShieldCheckIcon,
  SmartphoneIcon,
} from 'lucide-react'
import * as React from 'react'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { CopyButton } from '@/components/ui/copy-button'
import { Input } from '@/components/ui/input'
import { InputOTP, InputOTPGroup, InputOTPSeparator, InputOTPSlot } from '@/components/ui/input-otp'
import { Label } from '@/components/ui/label'
import { QRCode } from '@/components/ui/qr-code'
import { cn } from '@/lib/utils'

export interface SecuritySession {
  id: string
  /** Such as "Chrome on macOS". */
  device: string
  kind?: 'desktop' | 'mobile'
  location: string
  /** Already formatted, such as "2 hours ago". */
  lastActive: string
  current?: boolean
}

export interface SecurityApiKey {
  id: string
  name: string
  key: string
  /** Already formatted. */
  created: string
}

export interface Settings05Labels {
  description: string
  twoFactor: string
  twoFactorDescription: string
  on: string
  setUp: string
  turnOff: string
  scan: string
  secret: string
  enterCode: string
  code: string
  verify: string
  cancel: string
  wrongCode: string
  sessions: string
  sessionsDescription: string
  thisDevice: string
  signOut: (device: string) => string
  signOutShort: string
  signOutOthers: string
  apiKeys: string
  apiKeysDescription: string
  keyName: string
  create: string
  newKeyHint: string
  created: (date: string) => string
  show: (name: string) => string
  copy: (name: string) => string
  revoke: (name: string) => string
  revokeShort: string
  revokeTitle: (name: string) => string
  revokeDescription: string
  noKeys: string
}

export interface Settings05Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  title?: React.ReactNode
  /** Whether two-factor sign-in is on at first. */
  twoFactor?: boolean
  /** The `otpauth://` URI the authenticator app scans, and its secret for typing by hand. */
  otpUri?: string
  otpSecret?: string
  /** Checks the code from the app. Resolve `false` to reject it. Defaults to accepting any. */
  onVerifyTwoFactor?: (code: string) => boolean | Promise<boolean>
  onDisableTwoFactor?: () => void
  sessions?: SecuritySession[]
  /** Called with the session id when it is signed out. */
  onRevokeSession?: (id: string) => void
  apiKeys?: SecurityApiKey[]
  /** Makes a key with the given name. Defaults to a random one made in the browser, for demos. */
  onCreateKey?: (name: string) => SecurityApiKey | Promise<SecurityApiKey>
  onRevokeKey?: (id: string) => void
  labels?: Partial<Settings05Labels>
}

const defaultLabels: Settings05Labels = {
  description:
    'Keep your account yours: a second step at sign-in, where you are signed in, and keys.',
  twoFactor: 'Two-factor authentication',
  twoFactorDescription: 'Ask for a code from your authenticator app each time you sign in.',
  on: 'On',
  setUp: 'Set up',
  turnOff: 'Turn off',
  scan: 'Scan this code with your authenticator app, or type the key below.',
  secret: 'Setup key',
  enterCode: 'Then enter the 6-digit code it shows.',
  code: 'Verification code',
  verify: 'Verify',
  cancel: 'Cancel',
  wrongCode: 'That code did not match. Try the newest one.',
  sessions: 'Sessions',
  sessionsDescription: 'Devices signed in to your account.',
  thisDevice: 'This device',
  signOut: (device) => `Sign out of ${device}`,
  signOutShort: 'Sign out',
  signOutOthers: 'Sign out of all other sessions',
  apiKeys: 'API keys',
  apiKeysDescription: 'Keys act as you. Revoke any you no longer use.',
  keyName: 'Key name',
  create: 'Create key',
  newKeyHint: 'Copy it now: it will be hidden when you leave.',
  created: (date) => `Created ${date}`,
  show: (name) => `Show ${name}`,
  copy: (name) => `Copy ${name}`,
  revoke: (name) => `Revoke ${name}`,
  revokeShort: 'Revoke',
  revokeTitle: (name) => `Revoke ${name}?`,
  revokeDescription: 'Anything using this key stops working at once. This cannot be undone.',
  noKeys: 'No keys yet.',
}

const defaultSecret = 'JBSWY3DPEHPK3PXP'

const defaultSessions: SecuritySession[] = [
  {
    id: 's1',
    device: 'Chrome on macOS',
    kind: 'desktop',
    location: 'Buenos Aires, AR',
    lastActive: 'Active now',
    current: true,
  },
  {
    id: 's2',
    device: 'Safari on iPhone',
    kind: 'mobile',
    location: 'Buenos Aires, AR',
    lastActive: '2 hours ago',
  },
  { id: 's3', device: 'Firefox on Windows', location: 'Madrid, ES', lastActive: '6 days ago' },
]

const defaultKeys: SecurityApiKey[] = [
  {
    id: 'k1',
    name: 'Production',
    key: 'sk_7f3a91c0e2b84d6fa5c1e9087b2d4f61',
    created: 'Nov 2, 2026',
  },
  { id: 'k2', name: 'CI', key: 'sk_0b9e4d72a1c6f3e85d2a7c4b9e10f3a8', created: 'Dec 1, 2026' },
]

const randomKey = (name: string): SecurityApiKey => {
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
  return { id: hex.slice(0, 8), name, key: `sk_${hex}`, created: 'Just now' }
}

/** The start and the last four, so keys can be told apart without showing them. */
export const maskKey = (key: string) =>
  key.length <= 8 ? '•'.repeat(key.length) : `${key.slice(0, 3)}${'•'.repeat(12)}${key.slice(-4)}`

/**
 * A security page: two-factor setup that walks from a QR code to a verified code, the devices
 * signed in with a way to sign each out, and API keys you can reveal, copy and revoke. A new key
 * shows in full until you leave, since that is the moment people copy it.
 */
function Settings05({
  title = 'Security',
  twoFactor: initialTwoFactor = false,
  otpSecret = defaultSecret,
  otpUri = `otpauth://totp/Acme:ana@example.com?secret=${otpSecret}&issuer=Acme`,
  onVerifyTwoFactor = () => true,
  onDisableTwoFactor,
  sessions: initialSessions = defaultSessions,
  onRevokeSession,
  apiKeys: initialKeys = defaultKeys,
  onCreateKey = randomKey,
  onRevokeKey,
  labels: labelsProp,
  className,
  ...props
}: Settings05Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const id = React.useId()
  const [twoFactor, setTwoFactor] = React.useState<'off' | 'setup' | 'on'>(
    initialTwoFactor ? 'on' : 'off',
  )
  const [code, setCode] = React.useState('')
  const [verifying, setVerifying] = React.useState(false)
  const [wrong, setWrong] = React.useState(false)
  const [sessions, setSessions] = React.useState(initialSessions)
  const [keys, setKeys] = React.useState(initialKeys)
  const [revealed, setRevealed] = React.useState<string[]>([])
  const [fresh, setFresh] = React.useState<string | null>(null)
  const [keyName, setKeyName] = React.useState('')
  const [creating, setCreating] = React.useState(false)

  const verify = async (value: string) => {
    if (value.length < 6 || verifying) return
    setVerifying(true)
    try {
      if (await onVerifyTwoFactor(value)) {
        setTwoFactor('on')
        setCode('')
      } else {
        setWrong(true)
        setCode('')
      }
    } finally {
      setVerifying(false)
    }
  }

  const signOut = (ids: string[]) => {
    setSessions((list) => list.filter((s) => !ids.includes(s.id)))
    for (const s of ids) onRevokeSession?.(s)
  }

  const create = async (e: React.FormEvent) => {
    e.preventDefault()
    const name = keyName.trim()
    if (!name) return
    setCreating(true)
    try {
      const key = await onCreateKey(name)
      setKeys((list) => [key, ...list])
      setFresh(key.id)
      setKeyName('')
    } finally {
      setCreating(false)
    }
  }

  const revoke = (key: string) => {
    setKeys((list) => list.filter((k) => k.id !== key))
    onRevokeKey?.(key)
  }

  const others = sessions.filter((s) => !s.current)

  return (
    <section
      data-slot="block-settings-05"
      aria-labelledby={`${id}-title`}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto max-w-5xl px-4 py-10 @xl:px-6">
        <h2 id={`${id}-title`} className="text-heading">
          {title}
        </h2>
        <p className="mt-1 text-muted-foreground text-sm">{labels.description}</p>

        <div className="mt-8 grid grid-cols-1 gap-6 @3xl:grid-cols-2">
          <section aria-labelledby={`${id}-2fa`} className="rounded-xl border bg-card p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 id={`${id}-2fa`} className="flex items-center gap-2 text-subheading">
                  {labels.twoFactor}
                  {twoFactor === 'on' && (
                    <Badge variant="secondary">
                      <ShieldCheckIcon aria-hidden />
                      {labels.on}
                    </Badge>
                  )}
                </h3>
                <p className="mt-1 text-muted-foreground text-sm">{labels.twoFactorDescription}</p>
              </div>
            </div>

            {twoFactor === 'off' && (
              <Button className="mt-4" onClick={() => setTwoFactor('setup')}>
                {labels.setUp}
              </Button>
            )}
            {twoFactor === 'on' && (
              <Button
                className="mt-4"
                variant="outline"
                onClick={() => {
                  setTwoFactor('off')
                  onDisableTwoFactor?.()
                }}
              >
                {labels.turnOff}
              </Button>
            )}
            {twoFactor === 'setup' && (
              <div className="mt-5 flex flex-col gap-5 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-2">
                <div className="flex flex-col gap-4 @md:flex-row @md:items-center">
                  <QRCode
                    value={otpUri}
                    label={labels.scan}
                    size={128}
                    // Dark on white with a quiet zone, which every scanner reads, in either theme.
                    className="box-content shrink-0 self-start rounded-lg bg-white p-3 text-black"
                  />
                  <div className="min-w-0">
                    <p aria-hidden className="text-muted-foreground text-sm">
                      {labels.scan}
                    </p>
                    <p className="mt-3 text-muted-foreground text-xs">{labels.secret}</p>
                    <div className="mt-1 flex items-center gap-1">
                      <code className="truncate rounded bg-muted px-2 py-1 font-mono text-sm">
                        {otpSecret}
                      </code>
                      <CopyButton
                        value={otpSecret}
                        size="icon"
                        label={labels.copy(labels.secret)}
                      />
                    </div>
                  </div>
                </div>
                <form
                  onSubmit={(e) => {
                    e.preventDefault()
                    void verify(code)
                  }}
                >
                  <p id={`${id}-code-hint`} className="text-sm">
                    {labels.enterCode}
                  </p>
                  <InputOTP
                    maxLength={6}
                    value={code}
                    onValueChange={(v) => {
                      setCode(v)
                      setWrong(false)
                    }}
                    onComplete={(v) => void verify(v)}
                    disabled={verifying}
                    aria-label={labels.code}
                    aria-invalid={wrong || undefined}
                    aria-describedby={wrong ? `${id}-code-error` : `${id}-code-hint`}
                    containerClassName="mt-3"
                  >
                    <InputOTPGroup>
                      {[0, 1, 2].map((i) => (
                        <InputOTPSlot
                          key={i}
                          index={i}
                          className={cn(wrong && 'border-destructive/60')}
                        />
                      ))}
                    </InputOTPGroup>
                    <InputOTPSeparator />
                    <InputOTPGroup>
                      {[3, 4, 5].map((i) => (
                        <InputOTPSlot
                          key={i}
                          index={i}
                          className={cn(wrong && 'border-destructive/60')}
                        />
                      ))}
                    </InputOTPGroup>
                  </InputOTP>
                  {wrong && (
                    <p
                      id={`${id}-code-error`}
                      role="alert"
                      className="mt-2 text-destructive text-sm"
                    >
                      {labels.wrongCode}
                    </p>
                  )}
                  <div className="mt-4 flex gap-2">
                    <Button type="submit" loading={verifying} disabled={code.length < 6}>
                      {labels.verify}
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => {
                        setTwoFactor('off')
                        setCode('')
                        setWrong(false)
                      }}
                    >
                      {labels.cancel}
                    </Button>
                  </div>
                </form>
              </div>
            )}
          </section>

          <section aria-labelledby={`${id}-sessions`} className="rounded-xl border bg-card p-6">
            <h3 id={`${id}-sessions`} className="text-subheading">
              {labels.sessions}
            </h3>
            <p className="mt-1 text-muted-foreground text-sm">{labels.sessionsDescription}</p>
            <ul className="mt-4 divide-y">
              {sessions.map((s) => {
                const Icon = s.kind === 'mobile' ? SmartphoneIcon : LaptopIcon
                return (
                  <li key={s.id} className="flex items-center gap-3 py-3">
                    <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-muted">
                      <Icon className="size-4" aria-hidden />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="flex flex-wrap items-center gap-2 font-medium text-sm">
                        {s.device}
                        {s.current && <Badge variant="outline">{labels.thisDevice}</Badge>}
                      </p>
                      <p className="truncate text-muted-foreground text-xs">
                        {s.location} · {s.lastActive}
                      </p>
                    </div>
                    {!s.current && (
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label={labels.signOut(s.device)}
                        onClick={() => signOut([s.id])}
                      >
                        {labels.signOutShort}
                      </Button>
                    )}
                  </li>
                )
              })}
            </ul>
            {others.length > 1 && (
              <Button
                variant="outline"
                className="mt-2"
                onClick={() => signOut(others.map((s) => s.id))}
              >
                {labels.signOutOthers}
              </Button>
            )}
          </section>

          <section
            aria-labelledby={`${id}-keys`}
            className="rounded-xl border bg-card p-6 @3xl:col-span-2"
          >
            <h3 id={`${id}-keys`} className="text-subheading">
              {labels.apiKeys}
            </h3>
            <p className="mt-1 text-muted-foreground text-sm">{labels.apiKeysDescription}</p>
            <form onSubmit={create} className="mt-4 flex flex-col gap-2 @md:flex-row @md:items-end">
              <div className="grid flex-1 gap-2">
                <Label htmlFor={`${id}-key-name`}>{labels.keyName}</Label>
                <Input
                  id={`${id}-key-name`}
                  value={keyName}
                  onChange={(e) => setKeyName(e.target.value)}
                  placeholder="Staging"
                  autoComplete="off"
                />
              </div>
              <Button type="submit" loading={creating} disabled={!keyName.trim()}>
                <KeyRoundIcon aria-hidden />
                {labels.create}
              </Button>
            </form>
            {keys.length === 0 ? (
              <p className="mt-4 text-muted-foreground text-sm">{labels.noKeys}</p>
            ) : (
              <ul className="mt-4 divide-y rounded-lg border">
                {keys.map((k) => {
                  const shown = fresh === k.id || revealed.includes(k.id)
                  return (
                    <li
                      key={k.id}
                      className={cn(
                        'flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3',
                        fresh === k.id &&
                          'bg-primary/5 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-1',
                      )}
                    >
                      <div className="min-w-0 flex-1 basis-48">
                        <p className="font-medium text-sm">{k.name}</p>
                        <p className="text-muted-foreground text-xs">
                          {fresh === k.id ? labels.newKeyHint : labels.created(k.created)}
                        </p>
                      </div>
                      <code
                        className="min-w-0 max-w-full truncate rounded bg-muted px-2 py-1 font-mono text-xs"
                        aria-live="polite"
                      >
                        {shown ? k.key : maskKey(k.key)}
                      </code>
                      <div className="flex items-center">
                        {fresh !== k.id && (
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={labels.show(k.name)}
                            aria-pressed={shown}
                            onClick={() =>
                              setRevealed((list) =>
                                shown ? list.filter((x) => x !== k.id) : [...list, k.id],
                              )
                            }
                          >
                            {shown ? <EyeOffIcon /> : <EyeIcon />}
                          </Button>
                        )}
                        <CopyButton value={k.key} size="icon" label={labels.copy(k.name)} />
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-destructive hover:text-destructive"
                              aria-label={labels.revoke(k.name)}
                            >
                              {labels.revokeShort}
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>{labels.revokeTitle(k.name)}</AlertDialogTitle>
                              <AlertDialogDescription>
                                {labels.revokeDescription}
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>{labels.cancel}</AlertDialogCancel>
                              <AlertDialogAction variant="destructive" onClick={() => revoke(k.id)}>
                                {labels.revokeShort}
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>
        </div>
      </div>
    </section>
  )
}

export { Settings05 }
