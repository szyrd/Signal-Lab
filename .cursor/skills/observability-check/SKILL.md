# Observability Check Skill

## When to Use
Use this skill when you need to:
- Verify that all four observability pillars (Prometheus, Loki, Grafana, Sentry) are receiving signals after adding or changing a scenario.
- Debug a "signals not appearing" problem.
- Onboard a new developer to the observability verification workflow.
- Before submitting a PR that touches `ScenarioService`.

## What This Skill Does
Walks you through a systematic verification of each observability pillar and surfaces the most common failure modes.

## Instructions

### Step 1 — Start the stack
```bash
docker compose up -d
# Wait until all services are healthy:
docker compose ps
```

### Step 2 — Trigger a test signal
Run the `system_error` scenario (the fastest way to verify all pillars at once):
```bash
curl -s -X POST http://localhost:3001/api/scenarios \
  -H "Content-Type: application/json" \
  -d '{"scenarioType":"system_error"}' | jq .
```
Expected: `{"status":"error","scenarioType":"system_error",...}`

### Step 3 — Verify Prometheus
```bash
curl -s 'http://localhost:3001/metrics' | grep signal_lab_scenario
```
Expected: `signal_lab_scenario_runs_total{scenario_type="system_error",status="error"} 1`

### Step 4 — Verify Loki
Open Grafana Explore: `http://localhost:3000/grafana/explore`
- Datasource: **Loki**
- Query: `{app="signal-lab"} | json`
- Filter by label: `scenario_type = system_error`

Expected: JSON log lines with `level=error` and `message` containing "Scenario failed"

### Step 5 — Verify Grafana Dashboard
Open: `http://localhost:3000/grafana/d/signal-lab-main/signal-lab-observability`
- "Total Runs" stat panel should show ≥ 1
- "Total Errors" should show ≥ 1  
- "Scenario Runs Rate" time-series should show a spike
- "Signal Lab Logs (Loki)" panel should show the log entry

### Step 6 — Verify Sentry
If `SENTRY_DSN` is set in `.env`:
- Open your Sentry project dashboard
- Filter issues by tag `scenario_type: system_error`
- Should see a `SystemError: critical subsystem failure` event

### Step 7 — Verify PostgreSQL (via API)
```bash
curl -s http://localhost:3001/api/scenarios?limit=5 | jq '.[0]'
```
Expected: the most recent run persisted with correct `scenarioType`, `status`, `durationMs`.

## Common Failures

| Symptom | Root Cause | Fix |
|---------|-----------|-----|
| Metrics missing in Prometheus | Backend not running or `/metrics` path wrong | Check `docker compose logs backend` |
| Loki panel empty | Loki not ready or push failing | Check `docker compose logs loki` + backend logs for `[Loki] Push failed` |
| Grafana dashboard 404 | Dashboard UID mismatch | Verify `infra/grafana/dashboards/signal-lab.json` has `"uid": "signal-lab-main"` |
| Sentry not receiving | DSN not set | Add `SENTRY_DSN=` to `.env` and restart backend |
| DB empty | Prisma migration not run | Run `docker compose exec backend npx prisma migrate deploy` |
