import { Activity } from 'lucide-react';
import { ScenarioForm } from '@/components/scenario-form';
import { RunHistory } from '@/components/run-history';
import { ObsLinks } from '@/components/obs-links';

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-950 dark:to-slate-900">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b bg-background/80 backdrop-blur-sm">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4">
          <div className="flex items-center gap-2">
            <Activity className="h-5 w-5 text-primary" />
            <span className="font-semibold">Signal Lab</span>
            <span className="rounded border px-1.5 py-0.5 text-[10px] text-muted-foreground">
              OBSERVABILITY PLAYGROUND
            </span>
          </div>
          <nav className="flex items-center gap-4 text-sm">
            <a
              href="http://localhost:3001/api/docs"
              target="_blank"
              rel="noopener noreferrer"
              className="text-muted-foreground hover:text-foreground transition-colors"
            >
              API Docs
            </a>
            <a
              href="/grafana"
              className="text-muted-foreground hover:text-foreground transition-colors"
            >
              Grafana
            </a>
          </nav>
        </div>
      </header>

      {/* Hero */}
      <div className="border-b bg-background">
        <div className="mx-auto max-w-7xl px-4 py-8">
          <h1 className="text-2xl font-bold tracking-tight">
            Generate real observability signals
          </h1>
          <p className="mt-1 text-muted-foreground">
            Pick a scenario → execute → watch signals propagate to{' '}
            <span className="font-medium text-orange-500">Grafana</span>,{' '}
            <span className="font-medium text-red-500">Prometheus</span>,{' '}
            <span className="font-medium text-blue-500">Loki</span>, and{' '}
            <span className="font-medium text-purple-500">Sentry</span>.
          </p>

          {/* Quick-status strip */}
          <div className="mt-4 flex flex-wrap gap-2">
            {[
              { label: 'NestJS API', port: 3001, path: '/health' },
              { label: 'Prometheus', port: 9090, path: '' },
              { label: 'Grafana', port: null, path: '/grafana' },
              { label: 'Loki', port: 3100, path: '' },
            ].map((s) => (
              <a
                key={s.label}
                href={
                  s.port
                    ? `http://localhost:${s.port}${s.path}`
                    : s.path
                }
                target={s.port ? '_blank' : undefined}
                rel="noopener noreferrer"
                className="rounded-full border bg-muted px-3 py-1 text-xs font-medium hover:bg-muted/70 transition-colors"
              >
                {s.label} ↗
              </a>
            ))}
          </div>
        </div>
      </div>

      {/* Main grid */}
      <main className="mx-auto max-w-7xl px-4 py-6">
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Left column: form + obs links */}
          <div className="space-y-6">
            <ScenarioForm />
            <ObsLinks />
          </div>

          {/* Right column: run history (2/3 width) */}
          <div className="lg:col-span-2">
            <RunHistory />
          </div>
        </div>
      </main>

      <footer className="mt-auto border-t py-4">
        <div className="mx-auto max-w-7xl px-4 text-center text-xs text-muted-foreground">
          Signal Lab · NestJS + Next.js + Prisma · Observability via Prometheus / Grafana / Loki / Sentry
        </div>
      </footer>
    </div>
  );
}
