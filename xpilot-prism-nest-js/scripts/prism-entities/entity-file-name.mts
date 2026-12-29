import type { EntityTable } from "./prism-entities.type.mts";

// 엔티티 파일 · 폴더 · 상수의 이름을 정한다.
// 파일 이름은 원장(실제 DB)의 테이블 이름을 그대로 쓰고, 파일 이름에 못 쓰는 글자만 바꾼다.

// DB 폴더 이름. 이 이름에서 상수 이름(SALES_ENTITIES)을 만들므로 소문자 · 숫자 · '-' 만 받는다.
export const DATABASE_FOLDER_PATTERN = /^[a-z][a-z0-9-]*$/;

// 못 쓰는 글자.
// - Windows 가 파일 이름에 받지 않는 글자와 제어 문자. VM 은 Linux 지만 저장소는 Windows 에서도 체크아웃된다.
// - 맨 앞의 '.': 그대로 두면 이름이 "." · ".." 일 때 상위 폴더를 가리켜 엔티티 폴더 밖에 쓰게 된다.
// - 맨 뒤의 '.' 과 공백: Windows 가 폴더 이름에서 떼어 버린다.
// ponytail: Windows 의 예약 이름(con · nul · com1 등)은 바꾸지 않는다. 그런 이름의 schema · 테이블이 나오면 여기에 더한다.
const UNUSABLE_CHARACTERS = /[<>:"/\\|?*\u0000-\u001f]|^\.|[. ]$/g;

// schema · 테이블 이름을 파일 시스템에 쓸 수 있는 이름으로 바꾼다.
// 못 쓰는 글자는 엔티티 class 이름과 같은 모양인 $<16진수 코드>$ 로 바꾼다 (예: "a/b" → "a$2f$b").
// 바꾼 결과가 다른 테이블과 겹치는 경우는 findCollidingTables 가 찾는다.
export function toFileSystemName(name: string): string {
  return name.replace(UNUSABLE_CHARACTERS, escapeCharacter);
}

// 엔티티 파일의 경로: <DB 폴더>/<schema>/<테이블 이름>.entity.ts
export function buildEntityFilePath(
  databaseFolder: string,
  schemaName: string,
  tableName: string,
): string {
  return `${databaseFolder}/${toFileSystemName(schemaName)}/${toFileSystemName(tableName)}.entity.ts`;
}

// 대소문자를 가리지 않는 파일 시스템(Windows · macOS)에서 한 파일로 겹치는 테이블 묶음.
// PostgreSQL 은 "Orders" 와 orders 를 다른 테이블로 둔다. 못 쓰는 글자를 바꾼 결과가 겹치는 경우도 여기서 잡힌다.
// ponytail: toLowerCase 로만 견준다. 유니코드 정규화(macOS 의 NFD)까지 같은 이름은 잡지 못한다.
export function findCollidingTables(tables: EntityTable[]): EntityTable[][] {
  const tablesByPath = Map.groupBy(tables, (table) => table.path.toLowerCase());
  return [...tablesByPath.values()].filter((group) => group.length > 1);
}

// DB 폴더 이름으로 그 DB 의 상수 이름을 만든다 (예: "sales-db", "ENTITIES" → SALES_DB_ENTITIES).
export function toConstantName(databaseFolder: string, suffix: string): string {
  return `${databaseFolder.replaceAll("-", "_").toUpperCase()}_${suffix}`;
}

function escapeCharacter(character: string): string {
  return `$${character.charCodeAt(0).toString(16)}$`;
}
