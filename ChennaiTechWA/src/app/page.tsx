import Link from 'next/link'
import { ArrowRight, MessageSquare, ShieldCheck, Webhook, Zap } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

export default function HomePage() {
  return (
    <div className="min-h-screen bg-bg text-text flex flex-col">
      <header className="border-b border-border bg-surface/80 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5 font-semibold text-lg">
            <img
              src="/ChennaiTechLogo.jpeg"
              alt="ChennaiTechWA logo"
              className="h-9 w-9 rounded-lg object-cover border border-border bg-white"
            />
            <span>ChennaiTechWA</span>
          </Link>
          <div className="flex items-center gap-3">
            <Button variant="ghost" asChild>
              <Link href="/auth/login">Sign in</Link>
            </Button>
            <Button asChild>
              <Link href="/auth/register">Get started</Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl mx-auto w-full px-6 py-16 space-y-16">
        <section className="max-w-3xl space-y-6">
          <div className="inline-flex items-center rounded-full bg-accent-light px-3 py-1 text-xs font-medium text-accent">
            WhatsApp API Gateway Console
          </div>
          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight">
            Manage WhatsApp API instances, webhooks, and chats in one console.
          </h1>
          <p className="text-lg text-text-muted">
            Provision instances, pair devices via QR or phone code, monitor delivery journals and queues, and manage billing or partner clients.
          </p>
          <div className="flex flex-wrap gap-3">
            <Button size="lg" asChild>
              <Link href="/dashboard">
                Open Console
                <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <Link href="/auth/login">Sign in</Link>
            </Button>
          </div>
        </section>

        <section className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader>
              <Zap className="h-6 w-6 text-accent mb-2" aria-hidden="true" />
              <CardTitle className="text-lg">Instance Lifecycle</CardTitle>
              <CardDescription>Create, pair via QR or phone code, reboot, and rotate tokens.</CardDescription>
            </CardHeader>
            <CardContent />
          </Card>
          <Card>
            <CardHeader>
              <MessageSquare className="h-6 w-6 text-accent mb-2" aria-hidden="true" />
              <CardTitle className="text-lg">Chats & Groups</CardTitle>
              <CardDescription>Inspect conversations, send messages, and manage WhatsApp groups.</CardDescription>
            </CardHeader>
            <CardContent />
          </Card>
          <Card>
            <CardHeader>
              <Webhook className="h-6 w-6 text-accent mb-2" aria-hidden="true" />
              <CardTitle className="text-lg">Journals & Queues</CardTitle>
              <CardDescription>Audit incoming/outgoing logs and retry or clear delivery queues.</CardDescription>
            </CardHeader>
            <CardContent />
          </Card>
          <Card>
            <CardHeader>
              <ShieldCheck className="h-6 w-6 text-accent mb-2" aria-hidden="true" />
              <CardTitle className="text-lg">Billing & Partner</CardTitle>
              <CardDescription>Track usage meters, invoices, plan upgrades, and partner clients.</CardDescription>
            </CardHeader>
            <CardContent />
          </Card>
        </section>
      </main>
    </div>
  )
}
