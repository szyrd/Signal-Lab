# Command: obs-verify

Run the full observability verification walkthrough in one shot.

## Usage
Type `/obs-verify` in Cursor chat. Optionally pass a scenario: `/obs-verify slow_query`

## What It Does
Fires a scenario and checks all four observability pillars: Prometheus, Loki, Grafana, Sentry.

## Steps

```bash
SCENARIO=${1:-system_error}

echo "=== 1. Firing scenario: $SCENARIO ==="
RESULT=$(curl -sf -X POST http://localhost:3001/api/scenarios \
  -H "Content-Type: application/json" \
  -d "{\"scenarioType\":\"$SCENARIO\",\"metadata\":{\"triggered_by\":\"obs-verify\"}}")
echo "$RESULT" | python3 -m json.tool 2>/dev/null || echo "$RESULT"
echo ""

echo "=== 2. Prometheus — checking metric counters ==="
METRICS=$(curl -sf http://localhost:3001/metrics | grep "signal_lab_scenario_runs_total{scenario_type=\"$SCENARIO\"")
[ -n "$METRICS" ] && echo "✓ Metric found:" && echo "$METRICS" || echo "✗ Metric NOT found for $SCENARIO"
echo ""

echo "=== 3. Loki — querying recent logs ==="
ENCODED_QUERY=$(python3 -c "import urllib.parse; print(urllib.parse.quote('{app=\"signal-lab\",scenario_type=\"'+'$SCENARIO'+'\"} | json'))")
LOKI_RESULT=$(curl -sf "http://localhost:3100/loki/api/v1/query_range?query=$ENCODED_QUERY&limit=3&start=$(date -u -d '5 minutes ago' +%s%N 2>/dev/null || date -u -v-5M +%s%N)&end=$(date +%s%N)")
echo "$LOKI_RESULT" | python3 -c "
import json,sys
d=json.load(sys.stdin)
vals=d.get('data',{}).get('result',[])
if vals:
    print(f'✓ {len(vals)} Loki stream(s) found')
    for s in vals[:2]:
        for _,line in s.get('values',[])[:2]:
            print('  ', line[:120])
else:
    print('✗ No Loki results (check backend logs for [Loki] Push failed)')
" 2>/dev/null || echo "  (Loki query requires python3; check Grafana Explore manually)"
echo ""

echo "=== 4. Grafana dashboard ==="
DASH=$(curl -sf "http://localhost:3000/grafana/api/dashboards/uid/signal-lab-main" -u admin:admin 2>/dev/null)
[ -n "$DASH" ] && echo "✓ Dashboard provisioned: Signal Lab — Observability" || echo "✗ Dashboard not found (UID: signal-lab-main)"
echo ""

echo "=== 5. PostgreSQL (via API) ==="
LATEST=$(curl -sf "http://localhost:3001/api/scenarios?limit=1")
echo "Latest run: $LATEST" | python3 -m json.tool 2>/dev/null || echo "$LATEST"
echo ""

echo "=== Done ==="
echo "Open Grafana:  http://localhost:3000/grafana/d/signal-lab-main"
echo "Open Sentry:   Check your Sentry dashboard for scenario_type=$SCENARIO"
```
