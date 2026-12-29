# Xpilot Prism App

An Xpilot Prism application repository.

| Folder | What it holds |
| --- | --- |
| `xpilot-prism-react-js/` | React applications |
| `xpilot-prism-nest-js/` | NestJS applications and the Prism database entities |
| `xpilot-prism-python/` | Python servers |
| `xpilot-prism.yaml` | The applications of this repository (`apps`). Xpilot Prism starts and deploys what is listed here |

The repository starts with no application. Create one with the skills in `.agents/skills/` (`create-react-app`, `create-nest-app`, `create-python-app`); each creates the application, its `Dockerfile` and pipeline file, and adds it to `xpilot-prism.yaml`. Add a resource to a NestJS application with `create-nest-resource`.

See [CLAUDE.md](CLAUDE.md) for the rules and the skill list.
