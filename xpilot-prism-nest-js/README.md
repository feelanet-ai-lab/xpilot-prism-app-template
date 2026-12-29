# Xpilot Prism App — backend

NestJS monorepo for the backend applications of an Xpilot Prism application.

```bash
pnpm install
pnpm exec nest start <app> --watch   # start one app (reads the port from PORT when set)
pnpm exec nest build <app>
pnpm lint
pnpm typecheck
pnpm test
```

- `apps/<app>` — an application. There is none at first: create one with the `create-nest-app` skill (`.agents/skills/create-nest-app` at the repository root). Add a resource to an application with the `create-nest-resource` skill.
- `apps/entity-core` — the Prism database entities shared by the applications. Pull them with `pnpm prism:entities <Prism database id> <folder>`; do not write them by hand.
