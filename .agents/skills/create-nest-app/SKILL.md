---
name: create-nest-app
description: Add a NestJS app to xpilot-prism-nest-js (source, Dockerfile, CI pipeline file, nest-cli.json entry) and declare it in xpilot-prism.yaml. Use when asked to create or add a Nest app, backend app, or API server.
---

# Nest 앱 추가

`xpilot-prism-nest-js/apps/` 에 Nest 앱 하나를 만들고 `xpilot-prism.yaml` 에 적습니다. `nest new` · `nest generate app` 을 직접 돌리지 않습니다 — 그렇게 만든 앱은 `xpilot-prism.yaml` 에 없어서 Prism VM 이 띄우지 않고, `Dockerfile` 과 파이프라인 파일도 없습니다.

## 절차

1. **앱 이름을 정합니다.** 영문 소문자로 시작하고 소문자 · 숫자 · `-` 만 씁니다(예: `api`). 레포지토리의 다른 앱(다른 프로젝트 폴더 포함)과 겹치면 안 됩니다.
2. **외부에서 받는 앱인지 사용자에게 확인합니다.** 받는다면 경로를 정합니다(예: `/api`. 이 경로가 앱의 전역 접두사가 됩니다 — 도메인은 경로를 떼지 않고 그대로 넘기므로 `/api/orders` 는 앱에도 `/api/orders` 로 옵니다). 경로는 `/` 로 시작하고, `/__upstream` 으로 시작할 수 없고, 다른 앱의 경로와 겹치면 안 됩니다. 받지 않으면 `--ingress` 를 생략합니다(내부 전용).
3. **빌드 파이프라인 종류를 정합니다.** `githubActions` · `azurePipelines` · `jenkins` · `gitlab` 가운데 하나이고, Prism 의 앱 설정에 고른 빌드 파이프라인 종류와 같아야 합니다. 이미 있는 앱의 파이프라인 파일(`apps/*/azure-pipelines.yml` · `apps/*/Jenkinsfile` · `apps/*/.gitlab-ci.yml` · `.github/workflows/`)이 있으면 같은 종류를 쓰고, 없으면 추측하지 말고 사용자에게 묻습니다.
4. **레포지토리 맨 위에서 스크립트를 돌립니다.**

   ```bash
   node .agents/skills/create-nest-app/scripts/create-nest-app.js <앱 이름> --ci <종류> [--ingress <경로>]
   ```

   Windows 의 Git Bash 는 `/api` 같은 인자를 파일 경로로 바꿉니다. 그 셸에서는 앞에 `MSYS_NO_PATHCONV=1` 을 붙입니다.

   스크립트는 검사를 모두 끝낸 뒤에 씁니다. 실패하면 아무것도 만들지 않으므로, 메시지대로 고쳐 다시 돌립니다.
5. **결과를 확인합니다.**
   - `xpilot-prism-nest-js/apps/<앱 이름>/` — `src/`(main · 모듈 · 컨트롤러 · 서비스), `test/`, `tsconfig.app.json`, `Dockerfile`
   - 파이프라인 파일 — `azurePipelines`: `apps/<앱>/azure-pipelines.yml`, `jenkins`: `apps/<앱>/Jenkinsfile`, `gitlab`: `apps/<앱>/.gitlab-ci.yml` + 맨 위 `.gitlab-ci.yml` 의 `include` 한 줄, `githubActions`: `apps/<앱>/ci/action.yml` + 맨 위 `.github/workflows/<앱>.yml`
   - `xpilot-prism.yaml` 의 `apps` — 이름 · 폴더 · 실행 명령 · 포트 · (외부 수신이면) 경로
   - `xpilot-prism-nest-js/nest-cli.json` 의 `projects` — 앱 등록
6. **의존성을 설치하고 검사합니다**(`xpilot-prism-nest-js/` 에서).

   ```bash
   pnpm install
   pnpm lint && pnpm typecheck && pnpm test
   ```

7. **뜨는지 확인합니다.** Prism VM 은 `xpilot-prism.yaml` 을 읽어 앱을 띄우고, 할일마다 잡은 포트를 `xpilot-prism.task.yaml` 에 적습니다. 그 파일에서 이 앱의 `taskPort` 를 찾아 그 포트로 요청해 봅니다. 파일이 아직 없거나 이 앱이 없으면 VM 이 새 선언을 아직 읽지 않은 것입니다.
8. **사용자에게 알립니다.** Prism VM 이 몇 초 안에 새 앱을 스스로 띄운다는 것과(작업 화면을 보고 있을 때), 만든 파일을 커밋해야 다른 할일에도 생긴다는 것을 알립니다.

## 경로 · 포트를 더 열 때

스크립트는 포트 하나(`http`)와 경로 하나만 적습니다. 더 필요하면 `xpilot-prism.yaml` 의 그 앱 항목을 직접 고칩니다.

```yaml
    ports:
      - name: http
        port: 3000
      - name: metrics
        port: 9100
    ingress:
      - path: /api
        port: 3000
      - path: /api-metrics
        port: metrics # 숫자 대신 ports 의 이름을 적을 수 있습니다
```

- 앱은 첫 포트를 `PORT` 로, 각 포트를 `PORT_<포트 이름>` 으로 받습니다(위 예라면 `PORT_metrics`). 번호를 코드에 적지 않습니다.
- `ingress` 의 경로는 레포지토리 전체에서 겹치면 안 되고 `/__upstream` 으로 시작할 수 없습니다.

## 앱을 지울 때

스크립트가 없습니다. 아래를 모두 지웁니다.

1. `xpilot-prism-nest-js/apps/<앱 이름>/` 폴더
2. `xpilot-prism.yaml` 의 `apps` 에서 그 앱 항목
3. 파이프라인이 GitHub Actions 면 `.github/workflows/<앱 이름>.yml`, GitLab 이면 맨 위 `.gitlab-ci.yml` 의 `include` 에서 그 앱의 줄
4. `xpilot-prism-nest-js/nest-cli.json` 의 `projects` 에서 그 앱 항목

## 하지 않는 것

- 푸시 · Xpilot Beacon 완료 알림 단계는 아직 정해지지 않아 파이프라인 파일에 자리만 있습니다. 이미지 태그(`IMAGE_TAG`)가 넘어오면 그 단계에서 실패하도록 되어 있습니다. 주소나 요청 모양을 지어서 채우지 않습니다.
- 인증은 넣지 않습니다. 로그인이 필요하면 직접 만들지 않고 [add-realm-login](../add-realm-login/SKILL.md) skill 을 씁니다.

## 다음

- API 를 더할 때는 [create-nest-resource](../create-nest-resource/SKILL.md) skill 을 씁니다.
- Prism DB 를 쓰려면 앱의 루트 모듈에 `PrismDatabaseModule.forRoot` 를 등록합니다(넘길 값은 `xpilot-prism-nest-js/apps/entity-core/src/application.entities.ts` 의 주석에 있습니다).
- 외부 수신 경로를 나중에 바꾸면 `src/main.ts` 의 `setGlobalPrefix` 도 같이 바꿉니다.

## 스크립트를 고쳤을 때

```bash
node --test .agents/skills/create-nest-app/scripts/tests/create-nest-app.test.js
```

세 앱 skill 은 `.agents/skills/lib/app-scaffold.js` 를 같이 씁니다. 그 파일을 고쳤으면 세 skill 의 테스트를 모두 돌립니다.
