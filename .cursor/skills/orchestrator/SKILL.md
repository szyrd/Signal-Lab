# Signal Lab Orchestrator Skill

## What This Is
A **small-model orchestrator** that decomposes large feature requests into atomic, independently executable tasks — each assigned to the appropriate model tier (fast vs default). Designed to minimise context window usage while maintaining coherent progress tracking.

## When to Use
Use this skill when:
- A feature request spans >3 files or >2 layers (frontend + backend + infra).
- You need reproducible, resumable progress on a multi-step implementation.
- You want to delegate boilerplate tasks to a fast model to preserve expensive context for complex decisions.
- A previous session was interrupted and you need to resume from a known checkpoint.

## Core Principles

1. **Atomic decomposition** — each task has a single, verifiable completion criterion.
2. **Model selection** — tasks with clear mechanical requirements go to `fast`; tasks requiring system-level reasoning go to `default`.
3. **Context economy** — the orchestrator maintains a `context.json` state file so each sub-agent gets only what it needs, not the full history.
4. **Resume capability** — any failed or interrupted session can be resumed by reading `context.json`.

## Instructions

### Phase 0 — Read Context File
```
Read .cursor/orchestrator-context.json (if it exists).
If it exists, resume from the first task with status != "done".
If it does not exist, proceed to Phase 1.
```

### Phase 1 — Decompose
Parse the user's request into this structure and write `.cursor/orchestrator-context.json`:

```json
{
  "session_id": "<timestamp>",
  "goal": "<one-sentence description of the full feature>",
  "status": "in_progress",
  "tasks": [
    {
      "id": "T01",
      "title": "<task title>",
      "layer": "backend|frontend|infra|db|cursor",
      "model": "fast|default",
      "reason_for_model": "<why this model tier>",
      "files": ["<file paths to read/edit>"],
      "depends_on": [],
      "acceptance_criteria": "<one sentence — how to verify done>",
      "status": "pending|in_progress|done|failed",
      "output": null
    }
  ],
  "final_report": null
}
```

### Phase 2 — Model Selection Rules

| Assign `fast` when...                             | Assign `default` when...                        |
|---------------------------------------------------|-------------------------------------------------|
| Adding an enum value (mechanical)                 | Designing a new module architecture             |
| Updating a color map / label array                | Writing complex Prometheus metric logic         |
| Writing a new DTO with obvious fields             | Designing Loki label schema                     |
| Copying a proven boilerplate pattern              | Writing the orchestrator plan itself            |
| Updating package.json dependency versions         | Debugging unexpected runtime behaviour          |
| Pre-initialising Prometheus counters              | Writing Grafana dashboard panel JSON            |

### Phase 3 — Execute Tasks Sequentially

For each task (respecting `depends_on`):

1. Set task `status: "in_progress"` in context.json.
2. Provide the sub-agent with:
   - Task title and acceptance criteria
   - File paths to read (no more than needed)
   - Relevant rule from `.cursor/rules/` (not the whole file — just the relevant section)
3. Execute the task.
4. Verify acceptance criteria.
5. Set `status: "done"` and write a one-line `output` summary.
6. Update `context.json` after each task.

### Phase 4 — Final Report

After all tasks are `done`, write the final report to `context.json`:

```json
{
  "final_report": {
    "completed_tasks": 7,
    "fast_model_tasks": 4,
    "default_model_tasks": 3,
    "context_saved_estimate": "~40% vs single-prompt approach",
    "verification_steps": [
      "docker compose up -d",
      "curl -X POST http://localhost:3001/api/scenarios -d '{...}'",
      "open http://localhost:3000/grafana"
    ]
  }
}
```

Then print the report to the user.

## Example Decomposition

**Request**: "Add a `memory_leak` scenario to Signal Lab"

**Decomposed tasks**:
```json
[
  {"id":"T01","title":"Add MEMORY_LEAK to ScenarioType enum","model":"fast","layer":"backend","files":["backend/src/scenario/dto/run-scenario.dto.ts"]},
  {"id":"T02","title":"Implement runMemoryLeak() in ScenarioService","model":"default","layer":"backend","files":["backend/src/scenario/scenario.service.ts"],"depends_on":["T01"]},
  {"id":"T03","title":"Pre-initialise memory_leak counters in MetricsService","model":"fast","layer":"backend","files":["backend/src/metrics/metrics.service.ts"],"depends_on":["T01"]},
  {"id":"T04","title":"Add memory_leak to frontend SCENARIOS array","model":"fast","layer":"frontend","files":["frontend/src/components/scenario-form.tsx"],"depends_on":["T01"]},
  {"id":"T05","title":"Add memory_leak color to SCENARIO_COLORS","model":"fast","layer":"frontend","files":["frontend/src/components/run-history.tsx"],"depends_on":["T01"]},
  {"id":"T06","title":"Verify all four observability pillars","model":"default","layer":"all","depends_on":["T02","T03","T04","T05"]}
]
```

**Context savings**: T01, T03, T04, T05 → `fast` (4 of 6 tasks = ~67% of tasks need only cheap model context)

## Resume a Failed Session

```
Read .cursor/orchestrator-context.json.
Find first task where status = "failed" or "in_progress".
Re-execute from that task.
```
