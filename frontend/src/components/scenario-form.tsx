'use client';

import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Loader2, Play, Zap } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { toast } from '@/lib/use-toast';
import { runScenario, type ScenarioRun, type ScenarioType } from '@/lib/api';

const SCENARIOS: { value: ScenarioType; label: string; description: string; color: string }[] = [
  {
    value: 'system_error',
    label: 'System Error',
    description: 'Throws a critical exception → Sentry + error counter',
    color: 'text-red-500',
  },
  {
    value: 'high_load',
    label: 'High Load',
    description: 'CPU spike simulation → latency histogram burst',
    color: 'text-orange-500',
  },
  {
    value: 'slow_query',
    label: 'Slow Query',
    description: 'Artificial DB delay → P95/P99 duration spike',
    color: 'text-yellow-500',
  },
  {
    value: 'payment_failed',
    label: 'Payment Failed',
    description: 'Business-level warn log → Loki + error counter',
    color: 'text-amber-500',
  },
  {
    value: 'cascade_failure',
    label: '⚡ Cascade Failure',
    description: 'BONUS: multi-subsystem outage → Sentry + burst metrics',
    color: 'text-purple-500',
  },
];

const schema = z.object({
  scenarioType: z.enum([
    'system_error',
    'high_load',
    'slow_query',
    'payment_failed',
    'cascade_failure',
  ] as const),
});

type FormValues = z.infer<typeof schema>;

interface Props {
  onSuccess?: (run: ScenarioRun) => void;
}

export function ScenarioForm({ onSuccess }: Props) {
  const queryClient = useQueryClient();

  const {
    control,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { scenarioType: 'system_error' },
  });

  const selectedScenario = SCENARIOS.find((s) => s.value === watch('scenarioType'));

  const mutation = useMutation({
    mutationFn: (values: FormValues) =>
      runScenario({ scenarioType: values.scenarioType, metadata: { triggered_by: 'ui' } }),
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ['scenarios'] });

      const isError = result.status === 'error';
      toast({
        title: isError ? `Scenario failed: ${result.scenarioType}` : `Scenario complete: ${result.scenarioType}`,
        description: isError
          ? result.errorMessage ?? 'Unknown error'
          : `Finished in ${result.durationMs}ms`,
        variant: isError ? 'destructive' : 'success',
      });

      onSuccess?.(result);
    },
    onError: (err: Error) => {
      toast({
        title: 'API error',
        description: err.message,
        variant: 'destructive',
      });
    },
  });

  const onSubmit = (values: FormValues) => mutation.mutate(values);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Play className="h-5 w-5 text-primary" />
          Run Scenario
        </CardTitle>
        <CardDescription>
          Select a scenario to generate metrics, logs, and errors across the observability stack.
        </CardDescription>
      </CardHeader>

      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="scenarioType">Scenario</Label>
            <Controller
              name="scenarioType"
              control={control}
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger id="scenarioType" className="w-full">
                    <SelectValue placeholder="Choose a scenario…" />
                  </SelectTrigger>
                  <SelectContent>
                    {SCENARIOS.map((s) => (
                      <SelectItem key={s.value} value={s.value}>
                        <span className={s.color}>{s.label}</span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            {errors.scenarioType && (
              <p className="text-xs text-destructive">{errors.scenarioType.message}</p>
            )}
          </div>

          {selectedScenario && (
            <p className="rounded-md bg-muted px-3 py-2 text-sm text-muted-foreground">
              {selectedScenario.description}
            </p>
          )}

          <Button
            type="submit"
            className="w-full"
            disabled={mutation.isPending}
          >
            {mutation.isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Running…
              </>
            ) : (
              <>
                <Zap className="h-4 w-4" />
                Execute Scenario
              </>
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
