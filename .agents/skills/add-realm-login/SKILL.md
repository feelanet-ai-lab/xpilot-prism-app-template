---
name: add-realm-login
description: Add sign-in to an Xpilot Prism app by redirecting users to the Xpilot Realm bound to the app (NestJS guard with @feelanet/xpilot-prism-realm, browser redirect with @feelanet/xpilot-prism-realm-browser). Use when asked to add login, sign-in, sign-up, logout, a password change link, authentication, a protected API, or "who is the current user".
---

# 로그인 추가 (Xpilot Realm)

앱의 로그인은 Xpilot Realm 이 맡습니다. 화면은 사용자를 realm 으로 보내고, 백엔드는 realm 이 발급한 토큰을 확인합니다. 이 skill 은 두 라이브러리를 앱에 연결합니다.

| 어디에 | 라이브러리 | 하는 일 |
| --- | --- | --- |
| Nest 앱 | `@feelanet/xpilot-prism-realm` | 요청의 토큰을 realm 의 공개 키로 검증하고, 그 사용자가 realm 에 있고 접속이 허용돼 있는지 확인합니다 |
| React 앱 | `@feelanet/xpilot-prism-realm-browser` | realm 로그인 화면으로 보내고, 돌아온 결과로 토큰을 받아 보관 · 갱신하고, 로그아웃합니다 |

## 규칙

- **로그인을 앱 안에 만들지 않습니다.** 로그인 화면 · 회원가입 화면 · 비밀번호 입력 칸 · 소셜 로그인 버튼 · 비밀번호 찾기 · 비밀번호 변경 화면을 만들지 않습니다. 모두 realm 이 그립니다. 앱은 `login()` 으로 보내기만 합니다.
- **백엔드에 로그인용 사용자 테이블 · 비밀번호 저장 · 토큰 발급 · 세션을 만들지 않습니다.** `passport` · `@nestjs/jwt` · `bcrypt` 같은 인증 패키지를 더하지 않습니다. 사용자별 데이터가 필요하면 realm 사용자의 `id` 를 키로 씁니다.
- **realm 주소 · client id · 키를 코드나 env 에 적지 않습니다.** 환경마다 다르고, 라이브러리가 실행 중에 Prism 에서 읽습니다.
- **화면은 토큰에서 사용자를 읽지 않습니다.** "지금 누구인가" 는 백엔드에 묻습니다. 백엔드가 요청마다 realm 에 확인한 값이 맞는 값입니다.
- 두 라이브러리는 함께 씁니다. 화면만 연결하면 로그인 설정을 읽을 곳이 없고, 백엔드만 연결하면 토큰을 받을 길이 없습니다.

## 먼저 확인할 것

1. **Nest 앱과 React 앱이 있어야 합니다.** 없으면 [create-nest-app](../create-nest-app/SKILL.md) · [create-react-app](../create-react-app/SKILL.md) 으로 먼저 만듭니다. Python 앱용 라이브러리는 아직 없습니다 — Python 앱에 로그인을 직접 만들지 말고 사용자에게 알립니다.
2. **이 앱의 환경에 Realm 이 연결돼 있어야 로그인이 생깁니다.** 연결은 Prism 화면에서 사용자가 합니다. 코드로 할 수 없습니다. 연결이 없는 환경은 오류가 아니라 **공개 앱**으로 뜹니다(아래 "Realm 을 연결하지 않은 환경").
3. **화면이 돌아올 주소가 realm client 에 등록돼 있어야 합니다.** 로그인 뒤 돌아올 주소(`redirectUri`)와 로그아웃 뒤 돌아올 주소가 글자까지 같아야 합니다. 이것도 Prism 화면에서 사용자가 합니다.

## 절차 — Nest 앱

`xpilot-prism-nest-js/` 에서 합니다.

1. **라이브러리를 설치합니다.**

   ```bash
   pnpm add @feelanet/xpilot-prism-realm
   ```

2. **앱의 루트 모듈에 등록합니다.** 옵션이 없습니다. 모든 라우트를 막고, 열어 둘 라우트만 `@PrismRealmPublic()` 으로 표시하는 것을 기본으로 합니다.

   ```ts
   import { Module } from "@nestjs/common";
   import { APP_GUARD } from "@nestjs/core";
   import { PrismRealmGuard, PrismRealmModule } from "@feelanet/xpilot-prism-realm";

   @Module({
     imports: [PrismRealmModule.forRoot()],
     providers: [{ provide: APP_GUARD, useExisting: PrismRealmGuard }],
   })
   export class AppModule {}
   ```

   일부 라우트만 막으려면 `APP_GUARD` 를 등록하지 않고 그 컨트롤러에 `@UseGuards(PrismRealmGuard)` 를 붙입니다.

3. **로그인 없이 열어 둘 라우트에 `@PrismRealmPublic()` 을 붙입니다.** 상태 확인(health) 라우트가 있으면 반드시 붙입니다 — 붙이지 않으면 배포의 상태 확인이 401 을 받습니다.

4. **사용자를 읽습니다.** 컨트롤러에서 `@CurrentPrismRealmUser()` 로 받습니다.

   ```ts
   import { Controller, Get } from "@nestjs/common";
   import { CurrentPrismRealmUser, PrismRealmUser } from "@feelanet/xpilot-prism-realm";

   @Controller("me")
   export class MeController {
     @Get()
     findOne(@CurrentPrismRealmUser() user: PrismRealmUser) {
       return { id: user.id, displayName: user.displayName, email: user.email };
     }
   }
   ```

   `user` 의 칸은 `id` · `email` · `emailVerified` · `displayName` · `givenName` · `familyName` · `locale` · `timezone` · `company` · `department` · `jobTitle` 입니다. realm 에 없는 값은 `null` 입니다. 요청 밖에서 사용자를 읽을 때는 `PrismRealmUsersService.findOne(userId)` 를 주입받아 씁니다.

   사용자 목록 · 검색 · 등록 · 수정 · 삭제나 그룹이 필요하면 [manage-realm-users](../manage-realm-users/SKILL.md) skill 을 따릅니다.

5. **검사합니다.** `pnpm lint && pnpm typecheck && pnpm test`

라이브러리는 열린 라우트 `GET <전역 접두사>/prism-realm/login-settings` 를 스스로 더합니다. 화면의 라이브러리가 이 라우트에서 발급자 주소와 client id 를 읽습니다. 따로 만들지 않습니다.

## 절차 — React 앱

`xpilot-prism-react-js/` 에서 합니다. 코드 규칙은 [xpilot-prism-react-js/AGENTS.md](../../../xpilot-prism-react-js/AGENTS.md) 를 따릅니다.

1. **라이브러리를 설치합니다.**

   ```bash
   pnpm --filter <앱 이름> add @feelanet/xpilot-prism-realm-browser
   ```

2. **클라이언트를 하나 만듭니다.** `apps/<앱>/src/shared/auth/realm.ts` 에 두고 `shared/auth/index.ts` 로 내보냅니다. 앱 전체가 이 하나를 씁니다.

   ```ts
   import { PrismRealmClient } from "@feelanet/xpilot-prism-realm-browser";

   // 화면과 API 는 같은 도메인의 다른 경로로 받는다. 화면 앱의 주소는 Vite 의 base 로 만든다.
   const appUrl = new URL(import.meta.env.BASE_URL, window.location.origin).href;

   export const realm = new PrismRealmClient({
     // Nest 앱의 외부 수신 경로(전역 접두사)까지 적는다. xpilot-prism.yaml 의 그 앱 ingress 경로다.
     backendUrl: `${window.location.origin}/api`,
     redirectUri: appUrl,
     postLogoutRedirectUri: appUrl,
   });
   ```

   `/api` 는 예입니다. `xpilot-prism.yaml` 에서 Nest 앱의 `ingress` 경로를 읽어 그 값을 적습니다. 추측해서 넣지 않습니다.

3. **앱이 시작할 때 로그인을 마무리하고, 로그인돼 있지 않으면 realm 으로 보냅니다.** `app/` 의 진입점에서 화면을 그리기 전에 합니다.

   ```ts
   // realm 이 로그아웃을 알리려고 숨긴 프레임으로 연 페이지다. 화면을 그리지 않고 로그인도 요구하지 않는다.
   if (realm.isFrontChannelLogout()) {
     realm.handleFrontChannelLogout();
     return;
   }

   if (realm.isRedirectCallback()) {
     const returnTo = await realm.handleRedirectCallback();
     window.history.replaceState(null, "", returnTo);
   }

   // Realm 을 연결하지 않은 환경(공개 앱)에는 로그인이 없다. 그때는 보내지 않는다.
   if (
     (await realm.isLoginEnabled()) &&
     (await realm.getAccessToken()) === null
   ) {
     await realm.login(); // 페이지를 떠난다
   }
   ```

   첫 블록은 다른 앱에서 한 로그아웃을 받는 자리입니다. realm 에서 로그아웃하면 realm 이 이 앱의 `/prism-realm-front-channel-logout` 을 숨긴 프레임으로 열고, `handleFrontChannelLogout()` 이 열려 있는 이 앱의 탭들에 알려 들고 있던 토큰을 버리게 합니다. 그 뒤 `getAccessToken()` 은 `null` 입니다. 이 경로에서는 화면을 그리지 않으므로 진입점의 나머지를 건너뜁니다(위 `return` 은 진입점 함수 안에 있을 때의 모양입니다). 다른 검사보다 먼저 둡니다.

   로그인 없이 보여 줄 화면이 있는 앱이면 두 번째 블록을 그 화면에서는 건너뜁니다. 그때도 로그인 화면을 만들지 않고, "로그인" 버튼이 `realm.login()` 을 부르게만 합니다.

4. **백엔드를 부를 때마다 토큰을 싣습니다.** API 호출을 한곳(`shared/api`)에 모으고 거기서 붙입니다.

   ```ts
   const token = await realm.getAccessToken();
   const response = await fetch("/api/me", {
     // 공개 앱에는 토큰이 없다(null). 그때는 헤더를 싣지 않는다.
     headers: token === null ? {} : { Authorization: `Bearer ${token}` },
   });
   ```

   - `401` 이면 `realm.refreshAccessToken()` 을 부르고 새 토큰으로 한 번 다시 보냅니다. `null` 이 돌아오면 `realm.login()` 을 부릅니다.
   - `403` 이면 다시 보내지 않습니다. realm 에서 지워졌거나 접속이 꺼진 사용자라 새 토큰으로도 같습니다. 접근할 수 없다는 화면을 보여 줍니다.

5. **로그아웃은 `realm.logout()` 을 부릅니다.** 토큰을 지우고 realm 의 로그아웃으로 보낸 뒤 `postLogoutRedirectUri` 로 돌아옵니다.

   다른 앱에서 로그아웃했을 때 이 앱의 로그인도 바로 끝나게 하려면 realm client 의 "프런트 채널 로그아웃 URL" 에 `https://<앱 호스트>/prism-realm-front-channel-logout` 을 적어야 합니다. Prism 화면에서 사용자가 합니다. 코드로 할 수 없으니 사용자에게 알립니다. 적지 않아도 로그인은 토큰을 갱신할 때 끝납니다.

6. **암호 변경은 realm 의 화면으로 가는 링크만 둡니다.** 앱에 암호 입력 칸을 만들지 않습니다. 사용자 메뉴처럼 로그아웃이 있는 자리에 둡니다.

   ```tsx
   const passwordChangeUrl = await realm.getPasswordChangeUrl();

   // null 이면 링크를 그리지 않는다 — 공개 앱이거나 realm 이 이 화면을 제공하지 않는다.
   {passwordChangeUrl !== null && (
     <a href={passwordChangeUrl} target="_blank" rel="noopener noreferrer">
       {t("auth.changePassword")}
     </a>
   )}
   ```

   - 새 탭으로 엽니다. 그 화면은 암호를 바꾼 뒤 앱으로 돌려보내지 않습니다.
   - 주소를 직접 조립하거나 코드에 적지 않습니다. `getPasswordChangeUrl()` 이 realm 의 OIDC 문서에서 읽습니다.
   - 암호 없이 다른 방법(Google 등)으로만 로그인하는 사용자에게는 realm 의 화면이 바꿀 암호가 없다고 안내합니다. 앱에서 가려 숨기지 않습니다.

7. **사용자에게 보이는 글은 i18n 으로 씁니다.** 접근할 수 없다는 안내 · 로그아웃 버튼 · 암호 변경 링크의 글도 같습니다.

8. **검사합니다.** `pnpm --filter <앱 이름> lint && pnpm --filter <앱 이름> typecheck`

토큰은 브라우저 탭의 session storage 에 있습니다. 다른 곳(local storage · 쿠키 · 상태 저장소)에 옮겨 담지 않습니다.

## Realm 을 연결하지 않은 환경 — 공개 앱

Realm 을 연결하지 않은 앱 환경은 로그인 없이 누구나 쓰는 공개 앱입니다. 오류가 아닙니다. 같은 코드가 그대로 뜨고 이렇게 움직입니다.

- 백엔드: `PrismRealmGuard` 가 모든 요청을 토큰 없이 통과시킵니다. `@CurrentPrismRealmUser()` 는 `undefined` 입니다. 시작 로그에 경고가 한 줄 남습니다.
- 화면: `realm.isLoginEnabled()` 가 `false` 이고, `realm.login()` 은 페이지를 떠나지 않고 끝나며, `realm.getAccessToken()` 은 `null` 입니다.

그래서 코드는 두 경우를 모두 견뎌야 합니다.

- 화면은 `realm.login()` 을 부르기 전에 `await realm.isLoginEnabled()` 를 봅니다. `false` 면 로그인 · 로그아웃 버튼을 숨기고 `Authorization` 헤더 없이 요청합니다.
- 백엔드에서 사용자가 꼭 있어야 하는 로직은 `@CurrentPrismRealmUser()` 가 `undefined` 일 수 있음을 다룹니다.
- 공개되면 안 되는 앱인데 로그인 없이 열린다면 코드가 아니라 연결이 빠진 것입니다. 사용자에게 Prism 에서 그 환경에 Realm 을 연결하라고 알립니다. 연결을 바꾼 뒤에는 앱을 다시 띄워야 반영됩니다.

## 뜨지 않을 때

백엔드는 시작할 때 로그인 설정과 realm 의 OIDC 문서를 읽습니다. 읽지 못하면 `PrismRealmError` 로 시작이 끝나고, `code` 가 이유입니다. 코드를 고쳐서 넘어가지 말고 사용자에게 알립니다.

| `code` | 뜻 | 누가 고치는가 |
| --- | --- | --- |
| `realm-unusable` | 연결된 realm 이 휴지통에 있습니다 | 사용자 — Prism 에서 realm 을 되살리거나 다른 realm 을 연결 |
| `client-unusable` | 연결된 realm 의 client 가 없거나 꺼져 있습니다 | 사용자 — Prism 에서 확인 |
| `base-environment-not-set` | 앱에 개발 기준 환경이 없습니다 | 사용자 — Prism 에서 지정 |
| `oidc-configuration-failed` | realm 의 OIDC 문서를 읽지 못했습니다 | 사용자에게 알립니다 — 실행 환경이 realm 에 닿지 못합니다 |
| `no-grant` · `runtime-not-found` | Prism 실행 환경이 아니거나 이 앱을 읽을 권한이 없습니다 | 사용자에게 알립니다 |
| `request-failed` | Prism 에 닿지 못했습니다 | 잠시 뒤 다시 시도 |

화면의 오류는 `PrismRealmBrowserError` 이고 역시 `code` 로 구분합니다. `login-settings-failed` 는 `backendUrl` 이 틀렸거나 백엔드에 `PrismRealmModule` 이 없는 것입니다. `state-mismatch` · `token-rejected` · `id-token-invalid` 는 `realm.login()` 을 다시 부릅니다. realm 이 돌아올 주소를 거절하면 그 주소가 realm client 에 등록되지 않은 것이니 사용자에게 알립니다.

## 하지 않는 것

- 공개 앱을 만들려고 Guard 를 빼거나 `@PrismRealmPublic()` 을 전부에 붙이지 않습니다. Realm 을 연결하지 않으면 공개 앱입니다.
- 오류를 피하려고 Guard 를 빼거나, 토큰 검증을 건너뛰는 개발용 분기를 넣지 않습니다.
- 토큰을 직접 해석(`jwt-decode` 등)해 권한을 판단하지 않습니다.
- 역할 · 권한(누가 무엇을 할 수 있는가)은 이 라이브러리에 없습니다. 필요하면 realm 사용자의 `id` 를 키로 앱의 데이터에 두고 백엔드에서 판단합니다.
- realm 사용자를 만들거나 고치는 API 는 없습니다. 사용자 관리는 Prism 에서 합니다.
