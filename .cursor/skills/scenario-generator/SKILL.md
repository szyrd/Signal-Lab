# Scenario Generator Skill

## When to Use
Use this skill when you need to:
- Add a new scenario type to Signal Lab end-to-end.
- Understand the full change surface for a new scenario.
- Ensure all four observability pillars are wired for the new scenario.

This skill implements the **Observability Guardrails** rule (`observability.mdc`) as an actionable checklist.

## Instructions

### Information to Gather First
Before generating code, ask for or determine:
1. **Scenario name** (snake_case, e.g. `memory_leak`)
2. **Human label** (e.g. `Memory Leak`)
3. **Description** (1 sentence for the UI tooltip)
4. **Behavior**: what the scenario *does* (throws, delays, generates load, etc.)
5. **Error type**: does it throw (→ Sentry) or just warn?
6. **UI color**: pick one of `text-red-500 | text-orange-500 | text-yellow-500 | text-amber-500 | text-purple-500 | text-cyan-500`

### Files to Modify

#### 1. `backend/src/scenario/dto/run-scenario.dto.ts`
Add to `ScenarioType` enum:
```typescript
MEMORY_LEAK = 'memory_leak',
```

#### 2. `backend/src/scenario/scenario.service.ts`
Add a `case` to `executeScenario()` switch and implement `runMemoryLeak()` private method.

The method template:
```typescript
private async runMemoryLeak(meta: Record<string, unknown>): Promise<Record<string, unknown>> {
  await this.loki.info('memory_leak scenario started', { scenarioType: ScenarioType.MEMORY_LEAK });
  
  // ... scenario logic ...
  
  // For error scenarios, throw — ScenarioService.run() handles Sentry + error counter.
  // For warn scenarios, call this.loki.warn() and increment errorCounter manually.
  
  return { /* result metadata */ };
}
```

#### 3. `backend/src/metrics/metrics.service.ts`
Pre-initialise at zero in `onModuleInit()`:
```typescript
this.scenarioRunsTotal.inc({ scenario_type: 'memory_leak', status: 'success' }, 0);
this.scenarioRunsTotal.inc({ scenario_type: 'memory_leak', status: 'error' }, 0);
this.scenarioErrorsTotal.inc({ scenario_type: 'memory_leak', error_type: 'exception' }, 0);
```

#### 4. `frontend/src/components/scenario-form.tsx`
Add to `SCENARIOS` array:
```typescript
{
  value: 'memory_leak',
  label: 'Memory Leak',
  description: '...your description...',
  color: 'text-cyan-500',
},
```

#### 5. `frontend/src/components/run-history.tsx`
Add to `SCENARIO_COLORS` map:
```typescript
memory_leak: 'bg-cyan-100 text-cyan-800 dark:bg-cyan-900 dark:text-cyan-200',
```

### Verification
After implementing, run the Observability Check skill to confirm all pillars receive the new scenario's signals.
