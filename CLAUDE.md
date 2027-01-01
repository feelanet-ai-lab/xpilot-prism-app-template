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

## 코드는 단순하게, 층을 지켜서 쓴다

이 레포지토리의 코드는 사람이 읽고 고칩니다. 파일 · type · 함수가 하나 늘 때마다 읽는 사람이 따라가야 할 곳도 하나 늡니다. 요청을 푸는 가장 적은 코드를 정해진 층 안에 씁니다.

- **요청받은 것만 만듭니다.** 나중에 쓸지도 모르는 옵션 · 설정값 · 확장 지점 · 추상 클래스를 미리 만들지 않습니다.
- **만들기 전에 있는 것을 찾습니다.** 이 레포지토리 → 언어의 표준 기능 → 이미 설치된 패키지 순서로 보고, 있으면 그것을 씁니다.
- **한 곳에서만 쓰는 코드는 그 자리에 둡니다.** 헬퍼 · 유틸 함수는 두 번째로 쓰는 곳이 실제로 생겼을 때 뺍니다. 한 번 부르는 함수, 다른 함수를 부르기만 하는 함수는 만들지 않습니다.
- **type 은 이미 있는 것에서 가져옵니다.** 엔티티 · DTO · 라이브러리가 주는 type · 추론된 type 을 쓰고, 같은 모양을 다른 이름으로 다시 선언하지 않습니다. 한 번 쓰는 인자 묶음 · 반환 값에 이름 붙인 type 을 만들지 않습니다.
- **잡동사니 파일을 만들지 않습니다.** `utils.ts` · `helpers.ts` · `types.ts` · `constants.ts` · `common/` 처럼 무엇이든 들어가는 이름은 쓰지 않습니다. 코드는 그것을 쓰는 층의 정해진 자리에 둡니다.
- **층은 프레임워크 문서가 정한 것만 씁니다.** 층을 건너뛰지 않고, 새 층(`manager` · `handler` · `factory` · `wrapper` · `base` 클래스)을 더하지 않습니다. 층과 각 층에 두는 것은 맨 위 표의 규칙 문서에 있습니다.

끝내기 전에 이번에 새로 만든 파일 · type · 함수를 하나씩 봅니다. 쓰는 곳이 한 곳뿐이면 그 자리로 합치고, 쓰는 곳이 없으면 지웁니다.

## 로그인은 앱 안에 만들지 않는다

앱의 로그인은 Xpilot Realm 이 맡습니다. 로그인 화면 · 회원가입 · 비밀번호 입력 · 소셜 로그인 버튼을 만들지 않고, 백엔드에 로그인용 사용자 테이블 · 비밀번호 저장 · 토큰 발급을 만들지 않습니다. 화면은 사용자를 realm 으로 보내고, 백엔드는 realm 이 발급한 토큰을 확인합니다.

- 로그인 · 로그아웃 · 인증 · "지금 로그인한 사용자" 가 필요하면 아래 `add-realm-login` skill 을 따릅니다.
- 사용자 목록 · 검색 · 등록 · 수정 · 삭제, 그룹과 구성원이 필요하면 아래 `manage-realm-users` skill 을 따릅니다. 사용자 · 그룹 테이블을 앱에 따로 만들지 않습니다.
- `passport` · `@nestjs/jwt` · `bcrypt` 같은 인증 패키지를 더하지 않습니다.

## Skill

요청이 아래 트리거에 해당하면 그 skill 문서를 읽고 그대로 따릅니다.

| skill | 트리거 (이런 요청이 오면) | 문서 |
| --- | --- | --- |
| create-nest-app | "Nest 앱 추가/생성", "백엔드 앱 만들어줘", "API 서버 만들어줘" | [.agents/skills/create-nest-app/SKILL.md](.agents/skills/create-nest-app/SKILL.md) |
| create-react-app | "React 앱 추가/생성", "프론트엔드/화면 앱 만들어줘", "웹 앱 만들어줘" | [.agents/skills/create-react-app/SKILL.md](.agents/skills/create-react-app/SKILL.md) |
| create-python-app | "Python 앱/서버 추가/생성", "Python 으로 서버 만들어줘" | [.agents/skills/create-python-app/SKILL.md](.agents/skills/create-python-app/SKILL.md) |
| create-nest-resource | "리소스 추가/생성", "Nest 앱에 API/CRUD 추가", "테이블의 API 만들어줘" | [.agents/skills/create-nest-resource/SKILL.md](.agents/skills/create-nest-resource/SKILL.md) |
| add-realm-login | "로그인/로그아웃 추가", "인증 붙여줘", "회원가입 만들어줘", "API 를 로그인한 사용자만 쓰게", "현재 사용자 정보" | [.agents/skills/add-realm-login/SKILL.md](.agents/skills/add-realm-login/SKILL.md) |
| manage-realm-users | "사용자 목록/검색", "사용자 관리 화면", "사용자 추가/수정/삭제", "담당자 고르기", "그룹 만들기", "그룹에 사람 넣기/빼기", "그룹별 권한" | [.agents/skills/manage-realm-users/SKILL.md](.agents/skills/manage-realm-users/SKILL.md) |
| add-workflow | "Workflow 연결/실행", "AI 에이전트 붙여줘", "챗봇/채팅 만들어줘", "버튼 누르면 AI 가 처리하게" | [.agents/skills/add-workflow/SKILL.md](.agents/skills/add-workflow/SKILL.md) |
