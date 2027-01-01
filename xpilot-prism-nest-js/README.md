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
- Sign-in — an application never builds its own login (no user table for sign-in, no password handling, no token issuing, no `passport` / `@nestjs/jwt`). The Xpilot Realm signs users in and the application checks its tokens with `@feelanet/xpilot-prism-realm`. Follow the `add-realm-login` skill (`.agents/skills/add-realm-login` at the repository root).
- Users and groups — list, search, create, change and delete the users of the realm, and its groups and their members, with the same `@feelanet/xpilot-prism-realm`. Do not build user or group tables. Follow the `manage-realm-users` skill (`.agents/skills/manage-realm-users` at the repository root).
- Agentic AI workflows — run a workflow bound to the application with `@feelanet/xpilot-prism-workflow`: a chat with an agent, a button that starts a long task, a run started by an event. Follow the `add-workflow` skill (`.agents/skills/add-workflow` at the repository root).
- Code rules — see [Code rules](#code-rules) below. Read them before you write or change application code.
- `apps/entity-core` — the Prism database entities shared by the applications. Pull them with `pnpm prism:entities <Prism database id> <folder>`; do not write them by hand.

## Code rules

Rules for anyone — human or AI agent — changing an application. People read and maintain this code, so every extra file, type and function is one more place to follow. Write the least code that solves the request, inside the layers below.

### Layers

A resource is one folder, `apps/<app>/src/<resources>/`, made by the `create-nest-resource` skill. A request goes down through it and never back up.

```
controller → service → proxy · repository
```

| Folder | Holds | Does not hold |
| --- | --- | --- |
| `controller/` | Routes. Reads the request with DTOs and calls one service method | Rules, queries, calls to other systems |
| `service/` | The rules and the flow of the resource. Opens the transaction | Routes, HTTP calls, SQL |
| `proxy/` | Calls to another application or an outside service | Rules |
| `repository/` | Database access. Extends `CommonEntityRepository` and adds nothing | Query methods, rules |
| `processor/` | Work that runs without a request: scheduled jobs, queue messages | Request handling |
| `dto/` | The shape of a request or a response, one file per role | Logic |

- A layer calls only the layers to its right. A repository or a proxy never calls a service, and a controller never calls a repository or a proxy.
- Do not add a layer or a folder: no `utils/`, `helpers/`, `types/`, `interfaces/`, `common/`, `managers/`, `handlers/`, `factories/`, and no base class for services or controllers.
- Delete the folders a resource does not use (`proxy/`, `processor/`) together with their module registration.

### Keep it small

- **Logic that one class uses is a private method of that class**, or stays inline when it is a few lines. Do not create a helper or utility function for one caller. Move code out only when a second caller exists, and then into the resource that owns the idea.
- **Do not wrap.** No function or class whose only job is to call another one, rename its arguments or pass an option through.
- **Do not declare a type that already exists.** A table row is the entity from `apps/entity-core`. A request or response is a DTO built from that entity with `PickType` / `OmitType` / `PartialType`. The result of a repository or library call keeps the type it already has: let TypeScript infer it.
- **No `interface` or `type` for something used once**: the arguments of one method, the return value of one method, a local object. Write it inline.
- **No enum or constant file for values the entity already defines.** A constant used in one file stays at the top of that file.
- **Build only what was asked.** No options, config values, feature flags, generic parameters or extension points for a need that does not exist yet.
- **Use what is there first**: this repository, then the language and Node.js, then the packages already installed. Add a dependency only when none of them does the job.

Before you finish, look at every file, type and function you added. If it has one user, merge it into that user. If it has none, delete it.
