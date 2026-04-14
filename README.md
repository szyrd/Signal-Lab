# Signal Lab

> An observability playground — press a button in the UI, watch signals propagate to Prometheus, Grafana, Loki, and Sentry in real time.

```
┌─────────────────────────────────────────────────────┐
│                    Signal Lab UI                     │
│              (Next.js + shadcn/ui + TW)              │
│  ┌─────────────┐  ┌──────────────┐  ┌────────────┐  │
│  │ Run Scenario│  │  Run History │  │  Obs Links │  │
│  │  (RHF form) │  │ (TanStack Q) │  │  Grafana…  │  │
│  └──────┬──────┘  └──────────────┘  └────────────┘  │
└─────────┼───────────────────────────────────────────┘
          │ POST /api/scenarios
          ▼
┌─────────────────────────────────────────────────────┐
│                   NestJS API                         │
│  scenario.controller → scenario.service              │
│       │          │           │          │             │
│   Prisma/PG   Prometheus  Sentry    LokiService       │
└─────────────────────────────────────────────────────┘
```

---

## Prerequisites

| Tool           | Minimum version |
|----------------|----------------|
| Docker         | 24.x            |
| Docker Compose | 2.x (plugin)    |

No Node.js required on the host — everything runs in containers.

---

## Quick Start

```bash
# 1. Clone and enter the project
git clone <repo-url> signal-lab && cd signal-lab

# 2. Copy environment file (add your SENTRY_DSN if you have one)
cp .env.example .env

# 3. Start everything with one command
docker compose up -d

# 4. Wait ~30 seconds for all health checks to pass
docker compose ps
```

**That's it.** All services start automatically, Prisma migrations run on backend startup, and the Grafana dashboard is provisioned from `infra/grafana/dashboards/signal-lab.json`.

---

## Service URLs

| Service    | URL                                               |
|------------|---------------------------------------------------|
| **UI**     | http://localhost:3000                             |
| **API**    | http://localhost:3001/api/docs (Swagger)          |
| **Metrics**| http://localhost:3001/metrics                     |
| **Grafana**| http://localhost:3000/grafana *(proxied by Next.js)* |
| **Prometheus** | http://localhost:9090                         |
| **Loki**   | http://localhost:3100                             |

---

## Verification Walkthrough

> Complete in ~10 minutes. Follow each step in order.

### Step 1 — UI is working
```
open http://localhost:3000
```
You should see the Signal Lab interface with three panels: Run Scenario, Run History, Observability Links.

### Step 2 — Fire the `system_error` scenario
In the UI:
1. Select **"System Error"** from the dropdown.
2. Click **"Execute Scenario"**.
3. The toast should show "Scenario failed: system_error" (this is expected — it generates the error signal).

Or via `curl`:
```bash
curl -X POST http://localhost:3001/api/scenarios \
  -H "Content-Type: application/json" \
  -d '{"scenarioType":"system_error"}'
```

### Step 3 — Verify Prometheus metric
```bash
curl -s http://localhost:3001/metrics | grep signal_lab_scenario_runs_total
```
Expected output:
```
signal_lab_scenario_runs_total{scenario_type="system_error",status="error"} 1
```

### Step 4 — Verify Grafana dashboard
```
open http://localhost:3000/grafana/d/signal-lab-main/signal-lab-observability
```
- **"Total Errors"** stat panel: should show ≥ 1 (red).
- **"Scenario Runs Rate"** time-series: should show a spike.
- **"Signal Lab Logs (Loki)"** panel at the bottom: should show log entries from the scenario.

### Step 5 — Verify Loki logs
In Grafana:
1. Click **Explore** (compass icon) in the left sidebar.
2. Select datasource: **Loki**.
3. Enter query: `{app="signal-lab"} | json`
4. Press **Run query**.

You should see JSON log lines with `scenario_type`, `level`, and `message` fields. Filter by `scenario_type = system_error` to isolate.

### Step 6 — Verify Sentry (requires SENTRY_DSN)
If you set `SENTRY_DSN` in `.env`:
1. Open your Sentry project.
2. Filter issues by tag `scenario_type: system_error`.
3. You should see a `SystemError: critical subsystem failure` event.

### Step 7 — Fire all 5 scenarios
Try each from the dropdown:
- **System Error** → Sentry + error counter
- **High Load** → CPU/latency spike in Grafana duration panel
- **Slow Query** → P95/P99 spike in duration panel
- **Payment Failed** → Warn-level log in Loki, no Sentry (business error)
- **⚡ Cascade Failure** *(BONUS)* → Multi-subsystem burst: Sentry + error burst in Grafana

---

## Stopping

```bash
# Stop containers (preserves data volumes)
docker compose down

# Stop AND remove all data (full reset)
docker compose down -v
```

---

## Stack

| Layer         | Technologies                                                  |
|---------------|---------------------------------------------------------------|
| Frontend      | Next.js 14 (App Router), shadcn/ui, Tailwind CSS, TanStack Query v5, React Hook Form + zod |
| Backend       | NestJS 10, prom-client, @sentry/node, axios (Loki push)      |
| Database      | PostgreSQL 16, Prisma 5 (ORM + migrations)                   |
| Observability | Prometheus 2.50, Grafana 10.4 (provisioned), Loki 2.9, Sentry |
| Infra         | Docker Compose v2 (single command)                           |

---

## Development (local, without Docker)

### Backend
```bash
cd backend
npm install
cp ../.env.example .env  # fill DATABASE_URL, LOKI_URL
npx prisma migrate dev
npm run start:dev
```

### Frontend
```bash
cd frontend
npm install
NEXT_PUBLIC_API_URL=http://localhost:3001 npm run dev
```

---

## Cursor AI Layer

The `.cursor/` directory contains a complete AI layer for working with this codebase in Cursor.

### Rules (`.cursor/rules/`)
| File | Enforces |
|------|----------|
| `stack.mdc` | Mandatory tech stack — no substitutions without justification |
| `conventions.mdc` | Naming, file structure, NestJS/Next.js patterns |
| `observability.mdc` | Four-pillar checklist for every new scenario/endpoint |

### Custom Skills (`.cursor/skills/`)
| Skill | When to Use |
|-------|-------------|
| `observability-check` | Verify all four pillars are receiving signals |
| `scenario-generator` | Scaffold a new scenario end-to-end |
| `prisma-migration` | Add/modify DB schema with correct migration workflow |
| `orchestrator` | Decompose multi-layer features into atomic fast/default model tasks |

### Commands (`.cursor/commands/`)
| Command | Action |
|---------|--------|
| `/dev-start` | Start stack + verify all services healthy |
| `/obs-verify [scenario]` | Fire a scenario and verify all four pillars |
| `/add-scenario <name> ...` | Scaffold a new scenario using orchestrator |

### Hooks (`.cursor/hooks.json`)
| Hook | Trigger | Effect |
|------|---------|--------|
| `prisma-reminder.sh` | After editing `schema.prisma` | Reminds to run `migrate dev`, not `db push` |
| `guard-destructive.sh` | Before shell commands matching destructive patterns | Asks for confirmation before `prisma db push`, `compose down -v`, `DROP TABLE` |

### Marketplace Skills
See `.cursor/skills/marketplace-skills.md` for the 6 connected marketplace skills and their rationale.

---

## Architecture Notes

### Why Loki via HTTP push (not a log agent)?
Signal Lab is a standalone demo — there's no log shipper sidecar. `LokiService` pushes structured JSON directly to Loki's `/loki/api/v1/push` endpoint. This is equivalent to what `pino-loki` does under the hood but without the pino binding, keeping NestJS's native Logger for dev output.

### Why Next.js rewrites for Grafana?
The assignment spec says `open http://localhost:3000/grafana`. Next.js rewrites `/grafana/*` to the internal `grafana:3000` Docker service. Grafana is configured with `GF_SERVER_ROOT_URL` and `GF_SERVER_SERVE_FROM_SUB_PATH=true` to serve correctly from the `/grafana/` sub-path.

### Bonus scenario: `cascade_failure`
Found in `ScenarioService.runCascadeFailure()`. Simulates a multi-subsystem outage (auth, payment, cache) in rapid succession. Produces a correlated Loki burst (all entries share a `correlationId`), a Sentry exception, and multiple error counter increments — making it the best single scenario for demonstrating the full observability stack at once.
