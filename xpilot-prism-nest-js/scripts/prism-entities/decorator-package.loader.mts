import { createRequire } from "node:module";
import type { DecoratorPackage } from "./prism-entities.type.mts";

// entityClass 가 쓰는 데코레이터를 내보내는 패키지들과, 각 패키지가 실제로 내보내는 이름을 읽는다.

// 같은 이름을 두 패키지가 내보내면 앞의 것을 쓴다.
// class-validator 를 typeorm 보다 앞에 둔다 — ArrayContains 는 둘 다 내보내는데,
// typeorm 의 것은 조회 조건이고 데코레이터로 쓰이는 것은 class-validator 의 것이다.
// @feelanet/xpilot-prism-database 는 엔티티 · 컬럼 · 기본 키 · 관계 데코레이터(@EntityContainer · @EntityColumn 등)를 내보낸다.
// typeorm 에서는 그 라이브러리에 짝이 없는 @JoinColumn · @Index · @Unique · @Check 만 가져오게 된다.
// 맨 뒤에 둬 다른 패키지의 이름을 가리지 않게 한다.
const DECORATOR_PACKAGE_NAMES = [
  "class-validator",
  "class-transformer",
  "@nestjs/swagger",
  "typeorm",
  "@feelanet/xpilot-prism-database",
];

// 이 패키지들은 CommonJS 다. import 로 읽으면 Node 가 내보내는 이름을 추정해서 빠지는 것이 생길 수 있어 require 로 읽는다.
const require = createRequire(import.meta.url);

export function loadDecoratorPackages(): DecoratorPackage[] {
  return DECORATOR_PACKAGE_NAMES.map(loadDecoratorPackage);
}

function loadDecoratorPackage(name: string): DecoratorPackage {
  return { name, exportNames: new Set(Object.keys(require(name))) };
}
