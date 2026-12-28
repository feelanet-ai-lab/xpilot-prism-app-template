# Xpilot Prism App — frontend

Vite + React + TypeScript frontend for an Xpilot Prism application, set up as a pnpm monorepo with shadcn/ui.

```bash
pnpm install
pnpm dev         # start the dev server (reads the port from FRONTEND_PORT when set)
pnpm build
pnpm lint        # oxlint + Feature-Sliced Design checks
pnpm typecheck   # also checks translation keys
```

- `apps/web` — the application
- `packages/ui` — shadcn/ui components and theme (`@workspace/ui`)

Read [AGENTS.md](AGENTS.md) before changing code. It covers the folder structure (Feature-Sliced Design), UI components, languages and mobile support.
