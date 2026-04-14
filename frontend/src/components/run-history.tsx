'use client';

import { useQuery } from '@tanstack/react-query';
import { RefreshCw, Clock, CheckCircle2, XCircle } from 'lucide-react';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { listScenarios, type ScenarioRun } from '@/lib/api';

const SCENARIO_COLORS: Record<string, string> = {
  system_error: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200',
  high_load: 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200',
  slow_query: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200',
  payment_failed: 'bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200',
  cascade_failure: 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200',
};

function formatDuration(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  return `${(ms / 1000).toFixed(2)}s`;
}

function formatRelativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  if (diff < 60_000) return 'just now';
  if (diff < 3_600_000) return `${Math.floor(diff / 60_000)}m ago`;
  return `${Math.floor(diff / 3_600_000)}h ago`;
}

export function RunHistory() {
  const {
    data: runs = [],
    isLoading,
    isFetching,
    refetch,
  } = useQuery<ScenarioRun[]>({
    queryKey: ['scenarios'],
    queryFn: () => listScenarios(50),
    refetchInterval: 15_000,
    staleTime: 10_000,
  });

  const errorCount = runs.filter((r) => r.status === 'error').length;
  const successCount = runs.filter((r) => r.status === 'success').length;

  return (
    <Card className="flex flex-col">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-primary" />
              Run History
            </CardTitle>
            <CardDescription>
              Last {runs.length} executions — auto-refreshes every 15s
            </CardDescription>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex gap-2 text-xs">
              <span className="flex items-center gap-1 text-emerald-600">
                <CheckCircle2 className="h-3.5 w-3.5" /> {successCount}
              </span>
              <span className="flex items-center gap-1 text-red-600">
                <XCircle className="h-3.5 w-3.5" /> {errorCount}
              </span>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => refetch()}
              disabled={isFetching}
              className="h-8 w-8"
            >
              <RefreshCw className={`h-4 w-4 ${isFetching ? 'animate-spin' : ''}`} />
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="flex-1 overflow-auto">
        {isLoading ? (
          <div className="space-y-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-12 animate-pulse rounded-md bg-muted" />
            ))}
          </div>
        ) : runs.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            No runs yet — execute a scenario above.
          </p>
        ) : (
          <div className="space-y-1.5">
            {runs.map((run) => (
              <RunRow key={run.id} run={run} />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function RunRow({ run }: { run: ScenarioRun }) {
  const colorClass = SCENARIO_COLORS[run.scenarioType] ?? 'bg-slate-100 text-slate-800';

  return (
    <div className="flex items-center gap-3 rounded-md border px-3 py-2 text-sm hover:bg-muted/50 transition-colors">
      <span className={`rounded px-2 py-0.5 text-xs font-medium ${colorClass} shrink-0`}>
        {run.scenarioType.replace(/_/g, ' ')}
      </span>

      <span className="flex-1 truncate text-muted-foreground text-xs">
        {run.errorMessage ?? (run.metadata?.transactionId as string) ?? run.id.slice(-8)}
      </span>

      <span className="text-xs text-muted-foreground shrink-0">
        {formatDuration(run.durationMs)}
      </span>

      <Badge
        variant={run.status === 'success' ? 'success' : 'destructive'}
        className="shrink-0 text-[10px] px-1.5 py-0"
      >
        {run.status}
      </Badge>

      <span className="text-xs text-muted-foreground shrink-0 min-w-[60px] text-right">
        {formatRelativeTime(run.createdAt)}
      </span>
    </div>
  );
}
