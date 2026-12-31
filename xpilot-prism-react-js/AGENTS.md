# Frontend rules

Rules for anyone — human or AI agent — changing this frontend. `pnpm lint` and `pnpm typecheck` enforce most of them; both must pass before you finish.

## Layout

A pnpm + Turborepo monorepo.

| Path | What it is |
| --- | --- |
| `apps/<app>` | An application (Vite + React + TypeScript + Tailwind CSS v4). There is none until you create one with the `create-react-app` skill (`.agents/skills/create-react-app` at the repository root) |
| `packages/ui` | shadcn/ui components, shared styles and theme tokens (`@workspace/ui`) |

Run commands from this folder: `pnpm --filter <app> dev`, `pnpm build`, `pnpm lint`, `pnpm typecheck`. In a Prism VM the dev server is started for you; do not start another one.

## Feature-Sliced Design

`apps/<app>/src` follows [Feature-Sliced Design](https://feature-sliced.design). Layers, top to bottom:

| Layer | Holds | Example |
| --- | --- | --- |
| `app` | Entry point, providers, routing, global setup | `app/app.tsx` |
| `pages` | One slice per screen | `pages/home` |
| `widgets` | Large self-contained blocks that combine features and entities | `widgets/app-header` |
| `features` | One user action each, named as a verb | `features/switch-language` |
| `entities` | Business objects: their types, API calls and display | `entities/user` |
| `shared` | Code with no business meaning: i18n, helpers, API client, app-specific UI | `shared/i18n` |

Rules:

1. **Import only downward.** A module may import from layers below its own, never from its own layer or above. `features/a` must not import `features/b`; compose them in a widget or page.
2. **Import a slice only through its `index.ts`.** Write `@/features/switch-language`, never `@/features/switch-language/ui/...`. Export from `index.ts` only what other slices need.
3. **Inside a slice, group by purpose:** `ui/` (components), `model/` (state, hooks, types, schemas), `api/` (requests), `lib/` (helpers), `config/`. Do not create folders named `components`, `hooks`, `utils` or `types`.
4. **`app` and `shared` have no slices** — they contain segments directly (`shared/i18n`, `shared/lib/theme`).
5. Name files in kebab-case. Use the `@/` alias across slices and relative paths inside one slice.

When unsure where code goes: is it one screen (`pages`), one user action (`features`), a business object (`entities`), or meaningless without context (`shared`)? Start in the page and move code down only when a second place needs it.

## Keep it small

People read and maintain this code. Every extra file, type, hook and component is one more place to follow, so write the least code that solves the request.

- **Start in the page.** Write a new screen inside its `pages/<name>` slice. Create a widget, feature or entity only when a second place needs the same code, or when the rules above put it there (a user action is a feature).
- **No helper for one caller.** A function, hook or component used in one file stays in that file. A custom hook that only wraps one `useState` or one `useEffect` is not a hook: write it inline.
- **Do not wrap.** No component that only passes props to a shadcn/ui component, and no function that only calls another one.
- **Do not declare a type that already exists.** Use the type the API client, the library or the component already gives (`React.ComponentProps<typeof Button>`), and let TypeScript infer the rest. No `interface` for an object used once; type the props of a component inline unless another file needs them.
- **No global state for local needs.** State lives in the component that uses it. Lift it, or add a context or a store, only when two distant components need the same value.
- **Build only what was asked.** No props, variants, options or config for a need that does not exist yet.
- **Use what is there first**: `packages/ui`, the browser and React, then the packages already installed. Add a dependency only when none of them does the job.

Before you finish, look at every file, type, hook and component you added. If it has one user, merge it into that user. If it has none, delete it.

## UI components

- Every shadcn/ui component is already installed in `packages/ui/src/components`. Import it from `@workspace/ui/components/<name>`; look in that folder before building anything.
- To update a component or add one released later, run the shadcn CLI from this folder against the UI package:

  ```bash
  pnpm dlx shadcn@latest add <component> --overwrite -c packages/ui
  ```

  Use `-c packages/ui`, not `-c apps/<app>`: with the app as the target, the hooks and npm dependencies of a component land in the app and the UI package no longer compiles.
- Components you compose for this app go in `apps/<app>/src/shared/ui` (no business meaning) or in a slice's `ui/` segment.
- Do not hand-write a component that shadcn/ui provides, and do not edit generated primitives for a one-off need — pass `className` instead.
- Components are built on Base UI. To render a trigger as another element use the `render` prop (`<SheetTrigger render={<Button />}>`), not `asChild`.
- Style with Tailwind utility classes and the theme tokens (`bg-background`, `text-muted-foreground`, …). Do not hard-code colors; both light and dark themes must work.
- Icons come from `lucide-react`.

## Sign-in

The app never builds its own login. Do not create a login page, a sign-up page, a password field or a provider button: the Xpilot Realm draws them. Follow the `add-realm-login` skill (`.agents/skills/add-realm-login` at the repository root).

- Send the user to the realm with `login()` of `@feelanet/xpilot-prism-realm-browser`. Keep the one client in `shared/auth`.
- Do not hard-code a realm address or a client id, and do not copy the tokens into local storage, cookies or a state store.
- Do not read the user from the token. Ask the backend who the user is.

## Languages

Every text a user can see or a screen reader can read — including `aria-label`, placeholders and error messages — goes through i18n. No literal UI text in components.

- Messages live in `apps/<app>/src/shared/i18n/locales`. `en.ts` is the reference; every other language must have exactly the same keys, and the type check fails when one is missing.
- Read them with `const { t } = useTranslation()` from `react-i18next`. Keys are type-checked: `t("home.title")`.
- Group keys by the slice that uses them (`home.*`, `switchLanguage.*`).
- When you add a text, add it to **every** locale file in the same change.
- Use interpolation (`t("cart.items", { count })`) instead of joining strings, and `Intl` (`Intl.DateTimeFormat(i18n.language)`, `Intl.NumberFormat`) for dates and numbers.
- To add a language: create `locales/<code>.ts`, then add it to `SUPPORTED_LANGUAGES`, `LANGUAGE_NAMES` and `resources` in `shared/i18n/i18n.ts`.
- Use logical Tailwind classes (`ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, `text-start`) instead of left/right ones, so right-to-left languages work.

## Mobile

Every screen must work from a 360px-wide phone up to a desktop.

- Write mobile styles first, then add `md:` / `lg:` for wider screens. Never the reverse.
- No fixed pixel widths on layout containers. Use `w-full` with `max-w-*`, flex and grid. Nothing may scroll horizontally at 360px.
- Interactive elements are at least 44px tall on touch screens (`h-11 md:h-9`).
- Use `min-h-svh` / `h-dvh`, not `vh`, for full-height layouts.
- Respect notches: keep `env(safe-area-inset-*)` padding on anything fixed to a screen edge.
- Navigation or controls that do not fit on a phone go into a `Sheet` (see `widgets/app-header`). Do not rely on hover for anything essential.
- Wide tables need a mobile form: stacked cards, or a wrapper with `overflow-x-auto`.
