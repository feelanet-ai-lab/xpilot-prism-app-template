---
name: create-nest-resource
description: Add a resource (module, controller, service, repository, processor, proxy, DTOs) to an existing NestJS app in xpilot-prism-nest-js and register it in the app's root module. Use when asked to add a resource, an API, or CRUD for a table to a Nest app.
---

# Nest 리소스 추가

이미 있는 Nest 앱 아래에 리소스 하나를 만들고 그 앱의 루트 모듈에 등록합니다. 앱이 없으면 먼저 [create-nest-app](../create-nest-app/SKILL.md) 으로 만듭니다. 리소스는 앱이 아니므로 `xpilot-prism.yaml` 은 바뀌지 않습니다.

## 규칙

- **구조는 `controller → service → (processor · proxy) → repository` 입니다.** 컨트롤러는 서비스 메소드 하나만 부르고, 외부 API 호출은 `proxy`, 여러 단계를 잇는 일은 `processor` 에 둡니다.
- **Repository 는 `@feelanet/xpilot-prism-database` 의 `CommonEntityRepository` 만 상속합니다.** `@nestjs/typeorm` 의 `InjectRepository` · `TypeOrmModule.forFeature` 는 쓰지 않습니다(lint 가 막습니다). Repository 에 조회 메소드를 더하지 않고, 조건은 서비스가 옵션으로 넘깁니다.
- **리소스 안에 `entities/` 폴더를 만들지 않습니다.** 엔티티는 Prism 에서 받아 `apps/entity-core` 에 둔 것을 가져다 씁니다. 그 파일은 손으로 고치지 않습니다.
- DTO 파일은 역할마다 하나씩입니다: `create-<단수>.dto.ts` · `update-<단수>.dto.ts` · `find-one-<단수>.dto.ts` · `find-many-<복수>.dto.ts`.

## 절차

1. **엔티티가 있는지 봅니다.** `xpilot-prism-nest-js/apps/entity-core/src/<DB 폴더>/<schema>/<테이블>.entity.ts` 가 없으면 먼저 받습니다(`xpilot-prism-nest-js/` 에서).

   ```bash
   pnpm prism:entities <Prism DB id> <DB 폴더 이름>
   ```

2. **연결 이름을 확인합니다.** 앱의 루트 모듈에 있는 `PrismDatabaseModule.forRoot({ databases: { <연결 이름>: { id } } })` 의 키입니다. 등록이 없으면 먼저 등록합니다(넘길 값은 `xpilot-prism-nest-js/apps/entity-core/src/application.entities.ts` 의 주석에 있습니다). 추측해서 넣지 않습니다.
3. **리소스 이름을 정합니다.** kebab-case 복수형입니다(예: `orders`, `order-items`). 이 이름이 URL 경로와 폴더 이름이 됩니다.
4. **레포지토리 맨 위에서 스크립트를 돌립니다.**

   ```bash
   node .agents/skills/create-nest-resource/scripts/create-nest-resource.js <리소스 이름> <앱 이름> --entity <DB 폴더>/<schema>/<테이블> --connection <연결 이름>
   ```

   예: `... create-nest-resource.js orders api --entity sales/public/orders --connection sales`

   실패하면 아무것도 만들지 않습니다. 메시지대로 고쳐 다시 돌립니다.
5. **결과를 확인합니다.** `apps/<앱>/src/<리소스>/` 에 모듈 · `controller/` · `service/` · `repository/` · `processor/` · `proxy/` · `dto/` 가 생기고, 앱의 루트 모듈 `imports` 에 `<리소스>Module` 이 들어갑니다.
6. **만든 코드를 리소스에 맞게 채웁니다.** 스크립트는 뼈대만 만듭니다.
   - 컨트롤러에는 목록(`GET`)과 생성(`POST`)만 있습니다. 기본 키 이름이 테이블마다 달라서 한 건 조회 · 수정 · 삭제는 만들지 않습니다. 필요하면 엔티티의 기본 키를 보고 더합니다.
   - `dto/create-<단수>.dto.ts` 는 엔티티의 모든 컬럼을 받습니다. 서버가 정하는 컬럼(기본 키, 생성 시각 등)은 `OmitType` 의 키 배열에 더해 뺍니다.
   - `dto/find-one-<단수>.dto.ts` 는 엔티티의 모든 컬럼을 내보냅니다. 밖에 보이면 안 되는 컬럼은 `OmitType` 의 키 배열에 더해 뺍니다.
   - 쓰지 않는 `processor` · `proxy` 는 파일과 모듈 등록을 함께 지웁니다.
7. **검사합니다**(`xpilot-prism-nest-js/` 에서). 셋 다 통과해야 끝난 것입니다.

   ```bash
   pnpm lint && pnpm typecheck && pnpm test
   ```

## 리소스를 지울 때

`apps/<앱>/src/<리소스>/` 폴더를 지우고, 앱 루트 모듈의 import 문과 `imports` 배열에서 `<리소스>Module` 을 뺍니다.

## 스크립트를 고쳤을 때

```bash
node --test .agents/skills/create-nest-resource/scripts/tests/create-nest-resource.test.js
```
