import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-bg px-4 py-12">
      <div className="max-w-3xl mx-auto space-y-6">
        <Link href="/auth/register" className="text-sm text-accent hover:underline">
          &larr; Back to registration
        </Link>
        <Card>
          <CardHeader>
            <CardTitle>Terms of Service</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm text-text-muted">
            <p>
              ChennaiTechWA provides programmatic WhatsApp messaging and instance management tools. You are responsible for ensuring all messages sent through your instances comply with applicable anti-spam laws and messaging platform policies.
            </p>
            <p>
              Accounts found sending unsolicited bulk messages or abusing API rate limits may be suspended without notice.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
