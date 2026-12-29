# Xpilot Prism App

Xpilot Prism App 의 레포지토리입니다. 프레임워크마다 프로젝트 폴더가 하나씩 있고, 앱은 그 안의 `apps/` 에 둡니다.

| 폴더 | 내용 | 규칙 문서 |
| --- | --- | --- |
| `xpilot-prism-react-js/` | React 앱들(pnpm + Turborepo), 공용 UI 는 `packages/ui` | [xpilot-prism-react-js/AGENTS.md](xpilot-prism-react-js/AGENTS.md) |
| `xpilot-prism-nest-js/` | Nest 앱들(Nest monorepo), Prism DB 엔티티는 `apps/entity-core` | [xpilot-prism-nest-js/README.md](xpilot-prism-nest-js/README.md) |
| `xpilot-prism-python/` | Python 서버들(uv 워크스페이스), 공용 코드는 `libs/` | [xpilot-prism-python/README.md](xpilot-prism-python/README.md) |

## 앱은 `xpilot-prism.yaml` 에 적힌 것만 뜬다

레포지토리 맨 위 `xpilot-prism.yaml` 의 `apps` 가 이 레포지토리의 앱 목록입니다. Prism VM 은 여기에 적힌 앱만 띄우고, 배포도 이 목록을 읽습니다. 처음에는 앱이 없습니다(`apps: []`).

- 앱을 만들 때는 아래 skill 을 씁니다. 프레임워크의 스캐폴딩 명령(`nest new`, `pnpm create vite`, `uv init` 등)을 직접 돌리고 끝내지 않습니다 — `apps` 에 적히지 않은 앱은 뜨지 않고, `Dockerfile` 과 파이프라인 파일도 빠집니다.
- `xpilot-prism.task.yaml` 은 Prism VM 이 할일마다 만드는 파일입니다. 고치지 않고 커밋하지 않습니다. 앱을 바꾸려면 `xpilot-prism.yaml` 을 고칩니다.
- 앱은 포트 번호를 코드에 적지 않고 환경변수 `PORT` 로 받습니다.

## Skill

요청이 아래 트리거에 해당하면 그 skill 문서를 읽고 그대로 따릅니다.

| skill | 트리거 (이런 요청이 오면) | 문서 |
| --- | --- | --- |
| create-nest-app | "Nest 앱 추가/생성", "백엔드 앱 만들어줘", "API 서버 만들어줘" | [.agents/skills/create-nest-app/SKILL.md](.agents/skills/create-nest-app/SKILL.md) |
| create-react-app | "React 앱 추가/생성", "프론트엔드/화면 앱 만들어줘", "웹 앱 만들어줘" | [.agents/skills/create-react-app/SKILL.md](.agents/skills/create-react-app/SKILL.md) |
| create-python-app | "Python 앱/서버 추가/생성", "Python 으로 서버 만들어줘" | [.agents/skills/create-python-app/SKILL.md](.agents/skills/create-python-app/SKILL.md) |
| create-nest-resource | "리소스 추가/생성", "Nest 앱에 API/CRUD 추가", "테이블의 API 만들어줘" | [.agents/skills/create-nest-resource/SKILL.md](.agents/skills/create-nest-resource/SKILL.md) |
