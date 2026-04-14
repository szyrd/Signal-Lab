# Signal Lab — Marketplace Skills

The following 6 marketplace skills are connected to this project. Each is explained with its role in the Signal Lab workflow.

---

## 1. `create-rule`
**Path**: Install from Cursor marketplace → `create-rule`

**Why connected**: Signal Lab has non-obvious conventions (metric naming, Loki label schema, mandatory stack). When adding new guardrails (e.g. a rule about Sentry DSN handling), `create-rule` generates correctly formatted `.mdc` files with proper frontmatter and glob patterns — preventing malformed rules that Cursor silently ignores.

---

## 2. `create-skill`
**Path**: Install from Cursor marketplace → `create-skill`

**Why connected**: As Signal Lab grows (new scenarios, new observability integrations), we'll need new skills. `create-skill` ensures new skills follow the correct SKILL.md structure with "When to Use", step-by-step instructions, and code examples — making them discoverable and effective in a new chat context.

---

## 3. `create-hook`
**Path**: Install from Cursor marketplace → `create-hook`

**Why connected**: The hooks in `.cursor/hooks/` need to respond to Cursor's hook JSON schema. `create-hook` understands the event lifecycle, matcher syntax, and exit-code semantics — preventing hook scripts that silently fail to fire.

---

## 4. `update-cursor-settings`
**Path**: Install from Cursor marketplace → `update-cursor-settings`

**Why connected**: When setting up a new dev environment for Signal Lab (e.g. enabling format-on-save for the NestJS backend, or configuring the TypeScript server for the Next.js frontend), `update-cursor-settings` modifies `settings.json` safely without clobbering unrelated settings.

---

## 5. `statusline`
**Path**: Install from Cursor marketplace → `statusline`

**Why connected**: When running long Docker builds or waiting for Loki to become healthy, a custom CLI status line showing the current session phase (e.g. "Building backend...", "Migrations running...") reduces context-switching. `statusline` makes this configuration persistent across sessions.

---

## 6. `babysit`
**Path**: Install from Cursor marketplace → `babysit`

**Why connected**: Signal Lab has Prometheus metric names, Grafana dashboard JSON, and Loki config that can silently break when dependencies update. `babysit` runs in a loop to keep a branch merge-ready: triage CI failures, fix lint errors, and resolve straightforward conflicts — so the observability stack stays green without manual intervention.

---

## Custom skills vs marketplace coverage

| Capability                        | Custom skill                     | Why not marketplace |
|-----------------------------------|----------------------------------|---------------------|
| Observability four-pillar verify  | `observability-check/SKILL.md`   | Domain-specific to Signal Lab's exact endpoint layout |
| New scenario scaffolding           | `scenario-generator/SKILL.md`    | Knows Signal Lab's enum + metric pre-init pattern |
| Prisma migration workflow          | `prisma-migration/SKILL.md`      | Specific to our Docker Compose + no-db-push policy |
| Multi-layer orchestration          | `orchestrator/SKILL.md`          | Context economy design tailored to this stack's layer boundaries |
