---
name: manage-realm-users
description: List, search, create, update and delete the users of the Xpilot Realm bound to an Xpilot Prism app, and manage its groups and group members, from a NestJS app with @feelanet/xpilot-prism-realm. Use when asked for a user list, user search, a people or assignee picker, a user administration page, adding or disabling users, groups, teams, group members, or access by group.
---

# 사용자 · 그룹 관리 (Xpilot Realm)

앱의 사용자와 그룹은 Xpilot Realm 에 있습니다. 앱은 `@feelanet/xpilot-prism-realm` 의 두 서비스로 읽고 씁니다. 로그인에 쓰는 것과 같은 라이브러리입니다.

## 규칙

- **사용자 · 그룹 · 구성원 테이블을 앱에 만들지 않습니다.** 앱의 데이터에는 realm 사용자의 `id` 나 그룹의 `id` 만 적습니다. 이름과 이메일을 복사해 두지 않습니다.
- **라이브러리로만 부릅니다.** Prism 게이트웨이의 주소를 직접 부르거나 realm 의 데이터베이스에 접속하는 코드를 쓰지 않습니다. 화면은 앱의 백엔드를 부릅니다.
- **누가 해도 되는지는 앱이 확인합니다.** 라이브러리는 앱의 이름으로 부르므로 로그인한 사용자의 권한을 보지 않습니다. `PrismRealmGuard` 는 로그인했는지만 봅니다. 등록 · 수정 · 삭제와 구성원 변경은 관리자만 하게 막습니다. 누가 관리자인지 요청에 없으면 정하지 말고 사용자에게 묻습니다.
- **이 라우트를 `@PrismRealmPublic()` 으로 열지 않습니다.** realm 의 모든 사용자 이름과 이메일이 나갑니다.
- **Realm 을 연결하지 않은 환경은 공개 앱이라 Guard 가 막지 않습니다.** 라우트에서 `@CurrentPrismRealmUser()` 가 `undefined` 면 거절합니다.
- **화면에 필요한 칸만 내보냅니다.** 담당자 고르기라면 `id` 와 `displayName` 입니다.
- **VM 에서 실행해도 진짜 사용자가 바뀝니다.** 이 앱의 기준 환경에 연결된 realm 에 바로 쓰입니다. 동작을 확인하려고 사용자나 그룹을 만들거나 고치거나 지우지 않습니다. 테스트는 서비스를 대역으로 바꿔서 합니다.

## 먼저 확인할 것

1. **Nest 앱에 라이브러리가 등록돼 있어야 합니다.** 루트 모듈에 `PrismRealmModule.forRoot()` 가 없으면 [add-realm-login](../add-realm-login/SKILL.md) 을 먼저 합니다. Python 앱용 라이브러리는 아직 없습니다.
2. **이 앱의 환경에 Realm 이 연결돼 있어야 합니다.** 연결은 Prism 화면에서 사용자가 합니다. 연결이 없으면 `auth-binding-not-found` 오류가 납니다.

## 절차

`xpilot-prism-nest-js/` 에서 합니다. 리소스는 [create-nest-resource](../create-nest-resource/SKILL.md) 로 만들고, 쓰지 않는 `repository/` · `processor/` · `proxy/` 는 지웁니다.

1. **앱의 서비스가 라이브러리의 서비스를 주입받습니다.** 모듈이 전역이라 따로 import 하지 않습니다.

   ```ts
   import { Injectable } from "@nestjs/common";
   import { PrismRealmUsersService } from "@feelanet/xpilot-prism-realm";

   @Injectable()
   export class AssigneesService {
     constructor(private readonly realmUsers: PrismRealmUsersService) {}

     async findMany(search: string | undefined, page: number) {
       const { values, count } = await this.realmUsers.findMany({ search, page });
       return {
         values: values.map(({ id, displayName }) => ({ id, displayName })),
         count,
       };
     }
   }
   ```

2. **필요한 메서드를 부릅니다.**

   ```ts
   // PrismRealmUsersService
   await users.findMany({ search, page, perPage }); // { values, count }. 이메일과 표시 이름에서 찾습니다
   await users.findOne(userId); // 없으면 null
   const { initialPassword } = await users.create({ email, displayName }); // 임시 암호이거나 null
   await users.update(userId, { accountEnabled: false }); // 준 칸만 바꿉니다. null 은 그 칸을 비웁니다
   await users.delete(userId);

   // PrismRealmGroupsService
   await groups.findMany({ search, page, perPage }); // 이름에서 찾습니다
   await groups.findManyByUser(userId); // 이 사용자가 속한 그룹
   await groups.findOne(groupId); // 없으면 null
   await groups.create({ displayName, description }); // 구성원은 만든 뒤에 넣습니다
   await groups.update(groupId, { description });
   await groups.delete(groupId); // 구성원이던 사용자는 지워지지 않습니다
   await groups.findMembers(groupId, { search, page, perPage });
   await groups.addMembers(groupId, [userId]); // 한 번에 1 ~ 100명
   await groups.removeMember(groupId, userId);
   ```

   - 회사(`company`) · 부서(`department`) · 직책(`jobTitle`)은 읽기만 합니다. `create` 와 `update` 에 넣으면 거절됩니다. 고치는 일은 관리자가 Prism 에서 합니다. `search` 는 이 칸에서 찾지 않습니다.
   - 목록은 한 번에 100명까지입니다. 전부 읽어 앱에서 거르지 말고 `search` 와 `page` 를 씁니다.
   - 접속을 막을 때는 지우지 않고 `accountEnabled: false` 로 끕니다. 삭제는 되돌릴 수 없습니다. 삭제 화면에는 확인 단계를 둡니다.
   - 사용자를 지우면 앱의 데이터에 그 `id` 가 남습니다. `findOne` 이 `null` 인 경우를 화면에서 다룹니다.
   - 등록한 사용자가 로그인하는 방법은 realm 이 정합니다. 화면은 두 경우를 모두 다룹니다.
     - `initialPassword` 가 있으면 Prism 이 만든 임시 암호입니다. 등록한 관리자에게 한 번 보여 주고 사용자에게 전하라고 안내합니다. 사용자는 7일 안에 로그인해 자기 암호로 바꿉니다. 다시 볼 수 없으므로 복사 버튼을 두고, DB · 로그 · 상태 저장소에 남기지 않습니다.
     - `null` 이면 초대만 된 것입니다. 사용자는 같은 이메일의 외부 계정(Google 등)으로 로그인한다고 안내합니다.
   - `create` 는 메일을 보내지 않습니다. 암호를 직접 정하거나 이미 있는 사용자의 암호를 바꾸는 메서드는 없습니다. 관리자가 Prism 에서 합니다.

3. **오류는 `PrismRealmError` 의 `code` 로 가릅니다.** 화면에 알려야 하는 것만 HTTP 예외로 바꿉니다.

   | code | 뜻 | 할 일 |
   | --- | --- | --- |
   | `email-taken` · `group-name-taken` | 이미 쓰는 이메일 · 그룹 이름 | 409 로 바꿔 화면에 알립니다 |
   | `user-not-found` · `group-not-found` | 그 사용자 · 그룹이 없음 | 404 로 바꿉니다 |
   | `groups-not-supported` | Prism 의 Realm 에 그룹 기능이 아직 없음 | 아래를 봅니다 |
   | `auth-binding-not-found` · `realm-unusable` · `no-grant` · `base-environment-not-set` | Prism 의 설정 문제 | 코드로 넘어가지 말고 사용자에게 문구를 알립니다 |

4. **검사합니다.** `pnpm lint && pnpm typecheck && pnpm test`

## 그룹이 아직 지원되지 않을 때

`PrismRealmGroupsService` 가 `groups-not-supported` 를 던지면 이 Prism 의 Realm 에 그룹 기능이 아직 없는 것입니다. 사용자에게 알립니다. 그룹 테이블을 앱에 만들어 대신하거나, 빈 목록을 돌려줘 그룹이 없는 것처럼 보이게 하지 않습니다.
