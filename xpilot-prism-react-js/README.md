# Xpilot Prism App — frontend

Vite + React + TypeScript frontend for an Xpilot Prism application, set up as a pnpm monorepo with shadcn/ui.

```bash
pnpm install
pnpm --filter <app> dev   # start the dev server of one app (reads the port from PORT when set)
pnpm build
pnpm lint        # oxlint + Feature-Sliced Design checks
pnpm typecheck   # also checks translation keys
```

- `apps/<app>` — an application. There is none at first: create one with the `create-react-app` skill (`.agents/skills/create-react-app` at the repository root)
- `packages/ui` — shadcn/ui components and theme (`@workspace/ui`)

Read [AGENTS.md](AGENTS.md) before changing code. It covers the folder structure (Feature-Sliced Design), UI components, languages and mobile support.
