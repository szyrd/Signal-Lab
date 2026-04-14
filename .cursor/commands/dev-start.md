# Command: dev-start

Start the full Signal Lab stack in development mode.

## Usage
Type `/dev-start` in Cursor chat.

## What It Does
Runs the complete observability stack and verifies all services are healthy.

## Steps

```bash
# 1. Copy env file if missing
[ -f .env ] || cp .env.example .env
echo "✓ .env ready"

# 2. Start all services
docker compose up -d

# 3. Wait for health checks
echo "Waiting for services..."
sleep 5

# 4. Verify each service
echo ""
echo "=== Service Status ==="
docker compose ps

echo ""
echo "=== Health Checks ==="
curl -sf http://localhost:3001/health && echo "✓ Backend healthy" || echo "✗ Backend not ready"
curl -sf http://localhost:3000 > /dev/null && echo "✓ Frontend healthy" || echo "✗ Frontend not ready"
curl -sf http://localhost:9090/-/ready && echo "✓ Prometheus healthy" || echo "✗ Prometheus not ready"
curl -sf http://localhost:3100/ready && echo "✓ Loki healthy" || echo "✗ Loki not ready"
curl -sf http://localhost:3000/grafana/api/health && echo "✓ Grafana healthy" || echo "✗ Grafana not ready"

echo ""
echo "=== Quick Links ==="
echo "  UI:        http://localhost:3000"
echo "  API Docs:  http://localhost:3001/api/docs"
echo "  Grafana:   http://localhost:3000/grafana"
echo "  Prometheus: http://localhost:9090"
echo "  Loki:      http://localhost:3100"
```

## When Services Are Not Ready
Run `docker compose logs <service>` to inspect the failing service.
Common issues:
- `backend`: Prisma migration failed → run `docker compose exec backend npx prisma migrate deploy`
- `loki`: data directory permissions → run `docker compose down -v && docker compose up -d`
