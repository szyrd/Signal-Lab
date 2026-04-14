# Signal Lab — Submission Checklist

---

## Repository

- **URL**: `https://github.com/<your-username>/signal-lab` *(update before submission)*
- **Branch**: `main`
- **Time spent**: ~8 hours

---

## Launch

```bash
# Start command
cp .env.example .env   # optionally add SENTRY_DSN
docker compose up -d

# Verify command
docker compose ps
curl http://localhost:3001/health
open http://localhost:3000

# Stop command
docker compose down
```

**Prerequisites**: Docker 24+ with Compose v2 plugin. No Node.js needed on host.

---

## Stack — Usage Confirmation

| Technology | Used? | Where to look |
|-----------|:-----:|----------------|
| Next.js (App Router) | ✅ | `frontend/src/app/` — layout.tsx, page.tsx, providers.tsx |
| shadcn/ui | ✅ | `frontend/src/components/ui/` — button, card, select, badge, label, toast, separator |
| Tailwind CSS | ✅ | `frontend/src/app/globals.css`, all component className strings |
| TanStack Query | ✅ | `frontend/src/components/run-history.tsx` (useQuery), `scenario-form.tsx` (useMutation) |
| React Hook Form | ✅ | `frontend/src/components/scenario-form.tsx` — useForm + Controller + zodResolver |
| NestJS | ✅ | `backend/src/` — modules, controllers, services, DTOs, global pipes |
| PostgreSQL | ✅ | `docker-compose.yml` postgres service; Prisma connected via DATABASE_URL |
| Prisma | ✅ | `backend/prisma/schema.prisma` + migrations; PrismaService in ScenarioModule |
| Sentry | ✅ | `backend/src/main.ts` (Sentry.init); `scenario.service.ts` (Sentry.captureException) |
| Prometheus | ✅ | `backend/src/metrics/` — MetricsService (prom-client); `/metrics` endpoint |
| Grafana | ✅ | `infra/grafana/` — provisioned datasources + 10-panel dashboard |
| Loki | ✅ | `backend/src/loki/LokiService` — HTTP push; Grafana Loki datasource + logs panel |

---

## Observability Verification

| Signal | How to reproduce | Where to check |
|--------|-----------------|----------------|
| **Prometheus metric** | `curl -X POST http://localhost:3001/api/scenarios -H "Content-Type: application/json" -d '{"scenarioType":"system_error"}'` | `curl http://localhost:3001/metrics \| grep signal_lab_scenario_runs_total` — should show `status="error"` counter ≥ 1 |
| **Grafana dashboard** | Run any scenario from the UI or curl | `http://localhost:3000/grafana/d/signal-lab-main/signal-lab-observability` — "Total Errors" stat + "Scenario Runs Rate" time-series + "Signal Lab Logs" panel |
| **Loki log** | Same run as above | Grafana Explore → Loki → `{app="signal-lab"} \| json` — filter `scenario_type = system_error` |
| **Sentry exception** | Run `system_error` or `cascade_failure` (requires SENTRY_DSN in .env) | Sentry dashboard → Issues → tag `scenario_type: system_error` |

---

## Cursor AI Layer

### Custom Skills

| # | Skill | Purpose |
|---|-------|---------|
| 1 | `observability-check` | Step-by-step walkthrough to verify all four pillars after adding/changing a scenario |
| 2 | `scenario-generator` | End-to-end scaffold checklist: DTO enum → service case → metrics init → frontend SCENARIOS array → SCENARIO_COLORS |
| 3 | `prisma-migration` | Correct migration workflow (never `db push`), Docker apply, rollback, Prisma Studio |
| 4 | `orchestrator` | Multi-layer feature decomposition into atomic fast/default model tasks with context.json resume support |

### Commands

| # | Command | What it does |
|---|---------|-------------|
| 1 | `/dev-start` | Start stack + health-check all 5 services + print quick-access URLs |
| 2 | `/obs-verify [scenario]` | Fire a scenario + verify Prometheus counter, Loki results, Grafana dashboard UID, PostgreSQL persistence |
| 3 | `/add-scenario <name>` | Invoke orchestrator to scaffold a new scenario end-to-end across all layers |

### Hooks

| # | Hook | Problem it solves |
|---|------|-------------------|
| 1 | `prisma-reminder.sh` (afterFileEdit on schema.prisma) | Developers habitually run `prisma db push` after editing schema; this hook injects a reminder to use `migrate dev` instead — preventing silent migration history gaps |
| 2 | `guard-destructive.sh` (beforeShellExecution) | Guards `prisma db push`, `docker compose down -v`, `DROP TABLE/DATABASE` — asks for confirmation before irreversible data destruction |

### Rules

| # | Rule file | What it enforces |
|---|-----------|-----------------|
| 1 | `stack.mdc` | Mandatory technology per layer; forbidden substitutions; form/query/component patterns |
| 2 | `conventions.mdc` | TypeScript patterns, NestJS module boundaries, Next.js Server/Client component split, naming table |
| 3 | `observability.mdc` | Four-pillar checklist for every new scenario; metric naming convention; Loki label schema; Grafana dashboard rules |

### Marketplace Skills

| # | Skill | Why connected |
|---|-------|--------------|
| 1 | `create-rule` | Generates correctly formatted `.mdc` files when adding new guardrails |
| 2 | `create-skill` | Ensures new project skills follow the SKILL.md structure for discoverability |
| 3 | `create-hook` | Writes hook scripts with correct JSON schema, exit codes, and matchers |
| 4 | `update-cursor-settings` | Safely modifies editor settings when onboarding new devs to the project |
| 5 | `statusline` | Custom CLI status line showing current build/migration phase during long Docker operations |
| 6 | `babysit` | Keeps PR branches merge-ready by monitoring CI, fixing lints, resolving metric/config drift automatically |

**What custom skills cover that marketplace doesn't**: Signal Lab domain knowledge — exact endpoint URLs, Loki label schema, metric naming convention, Docker Compose health-check order, and the scenario four-pillar checklist. Marketplace skills are general-purpose; custom skills know the project.

---

## Orchestrator

- **Path to skill**: `.cursor/skills/orchestrator/SKILL.md`
- **Path to context file (example)**: `.cursor/orchestrator-context.json` (created at runtime by `/add-scenario`)
- **Number of phases**: 4 (Decompose → Execute → Verify → Report)
- **Fast model tasks**: T01 (enum extension), T03 (metrics pre-init), T04 (SCENARIOS array update), T05 (SCENARIO_COLORS update) — 4 of 6 tasks (~67%)
- **Supports resume**: Yes — context.json persists `status: "done|failed|pending"` per task; first task with non-"done" status resumes the session

---

## Screenshots / Video

*(Add screenshots before submission)*

- [ ] UI — Run Scenario form + Run History table
- [ ] Grafana — "Signal Lab — Observability" dashboard with data
- [ ] Loki — Explore view with `{app="signal-lab"} | json` results
- [ ] Sentry — Error event with `scenario_type: system_error` tag

---

## What I didn't finish & what I'd do first with +4 hours

**Done in this submission:**
- Full stack: NestJS + Next.js + PostgreSQL + Prisma
- All 5 scenarios (4 required + 1 bonus: `cascade_failure`)
- Complete four-pillar observability (Prometheus, Loki, Grafana, Sentry)
- Grafana: 10-panel provisioned dashboard with Loki logs panel
- Cursor AI layer: 4 custom skills + 3 rules + 3 commands + 2 hooks + 6 marketplace skills explained

**With +4 hours:**
1. **Grafana alerting** — alert rule on error rate > 20% to show the full Grafana Alertmanager flow.
2. **E2E tests** — Playwright test that fires a scenario and asserts the Prometheus counter incremented.
3. **Loki label cardinality** — Add a structured metadata extractor so log lines are queryable by `severity`, not just `level`.
4. **Seed command** — `docker compose exec backend npm run seed` to pre-populate history for a richer Grafana first look.
5. **Dark mode** — The UI CSS vars support it; just need `class="dark"` on `<html>` + a toggle button.

---

## Questions for the Defence

1. **Why this skill decomposition?** Each skill maps to a single recurring pain point: "how do I verify signals?" (observability-check), "how do I add something new safely?" (scenario-generator + prisma-migration), "how do I handle a big multi-file change?" (orchestrator). One skill = one cognitive load unit.

2. **Which tasks suit a fast model?** Tasks with a mechanical, pattern-matching character: extending an enum, updating a color map, adding a pre-init line to a known function. The acceptance criterion is verifiable by reading the output (does the enum contain the new value?). No reasoning about trade-offs required.

3. **Marketplace vs custom?** Marketplace handles the meta-layer (how to write rules, skills, hooks correctly). Custom handles the domain layer (what our Loki label schema is, what our metric naming convention is, what our migration policy is). They compose without overlap.

4. **Which hooks reduce real errors?** `prisma-reminder` catches the most common Prisma mistake in team settings. `guard-destructive` prevents accidental data loss in the Docker environment — especially `compose down -v` which destroys all Grafana annotations and Loki history.

5. **Orchestrator vs single big prompt?** A single prompt for "add a new scenario" gives the model the entire codebase context for 6 mechanical changes. The orchestrator sends each sub-task only the 1–2 files it needs, reducing context by ~40–60% while maintaining coherent progress tracking via `context.json`.
