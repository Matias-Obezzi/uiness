import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { CookieConsent, openConsentPreferences, useConsent } from '@/components/ui/cookie-consent'

const storageKey = 'uiness-docs-consent'

export default function CookieConsentDemo() {
  // Raising the version is how a policy change asks everyone again.
  const [version, setVersion] = useState(1)
  const consent = useConsent(storageKey)

  return (
    <div className="relative flex h-80 w-full max-w-2xl flex-col items-center justify-center gap-3 overflow-hidden rounded-lg border bg-background p-4 text-sm">
      <p className="text-muted-foreground">
        {consent
          ? `Allowed: ${Object.keys(consent)
              .filter((key) => consent[key])
              .join(', ')}`
          : 'No choice yet'}
      </p>
      <div className="flex gap-2">
        <Button variant="outline" size="sm" onClick={openConsentPreferences}>
          Cookie settings
        </Button>
        <Button variant="outline" size="sm" onClick={() => setVersion(version + 1)}>
          Ask again
        </Button>
      </div>
      <CookieConsent
        storageKey={storageKey}
        version={version}
        className="absolute"
        message={
          <>
            We use cookies to run this site and, if you allow it, to measure traffic.{' '}
            <a href="#privacy">Privacy policy</a>
          </>
        }
      />
    </div>
  )
}
