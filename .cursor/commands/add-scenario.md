# Command: add-scenario

Scaffold a new scenario end-to-end across all layers of Signal Lab.

## Usage
Type `/add-scenario <name> <label> <description> <error|warn>` in Cursor chat.

Example: `/add-scenario memory_leak "Memory Leak" "Simulates heap growth over 2s" error`

## What It Does
Uses the **Scenario Generator skill** + **Orchestrator skill** to:
1. Decompose the change into atomic tasks.
2. Assign each to the correct model tier (fast for mechanical changes, default for business logic).
3. Implement all changes across backend + frontend.
4. Run verification.

## Steps

1. **Read** `.cursor/skills/scenario-generator/SKILL.md` for the full checklist.
2. **Read** `.cursor/skills/orchestrator/SKILL.md` to structure the task decomposition.
3. **Create** `.cursor/orchestrator-context.json` with 6 tasks (see orchestrator skill example).
4. **Execute** tasks T01→T06 in order, using `fast` model for T01/T03/T04/T05 and `default` for T02/T06.
5. After completion, run `obs-verify <scenario_name>` to confirm all pillars.

## Output
A summary of what was changed and the verification result.
