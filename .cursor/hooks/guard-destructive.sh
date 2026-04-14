#!/bin/bash
# Guards against destructive commands that bypass migration history
# or destroy persistent Docker volumes.
input=$(cat)
command=$(echo "$input" | python3 -c "import sys,json; d=json.load(sys.stdin); print(d.get('command',''))" 2>/dev/null)

if echo "$command" | grep -qE "prisma db push"; then
  echo '{
    "permission": "ask",
    "user_message": "`prisma db push` bypasses migration history and is forbidden in Signal Lab. Use `prisma migrate dev --name <description>` instead. Allow anyway?",
    "agent_message": "Hook blocked: prisma db push is forbidden. Use prisma migrate dev."
  }'
  exit 0
fi

if echo "$command" | grep -qE "compose down -v"; then
  echo '{
    "permission": "ask",
    "user_message": "`docker compose down -v` will DELETE all persistent volumes (postgres-data, grafana-data, loki-data). This destroys all scenario history and Grafana settings. Are you sure?",
    "agent_message": "Hook warning: docker compose down -v destroys all persistent volumes."
  }'
  exit 0
fi

if echo "$command" | grep -qiE "DROP TABLE|DROP DATABASE"; then
  echo '{
    "permission": "ask",
    "user_message": "This command contains a destructive SQL statement (DROP). Please confirm this is intentional.",
    "agent_message": "Hook warning: destructive SQL statement detected."
  }'
  exit 0
fi

echo '{ "permission": "allow" }'
exit 0
