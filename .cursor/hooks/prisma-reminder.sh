#!/bin/bash
# Fires after any file edit (Write tool).
# Checks if the edited file is schema.prisma and injects a migration reminder.
input=$(cat)

# Extract the file path from the hook input JSON
file_path=$(echo "$input" | python3 -c "
import sys, json
try:
    d = json.load(sys.stdin)
    # The input may have tool_input.path or tool_result.path depending on hook shape
    path = (d.get('tool_input') or {}).get('path', '') or (d.get('path') or '')
    print(path)
except:
    print('')
" 2>/dev/null)

# Only inject context when schema.prisma was modified
if echo "$file_path" | grep -q "schema.prisma"; then
  echo '{
    "additional_context": "⚠️  schema.prisma was edited. Reminder: run `cd backend && npx prisma migrate dev --name <description>` to create a committed migration, then `npx prisma generate` to regenerate the Prisma client. NEVER use `prisma db push` in this project — it bypasses the migration history. See .cursor/skills/prisma-migration/SKILL.md for the full workflow."
  }'
else
  echo '{}'
fi
