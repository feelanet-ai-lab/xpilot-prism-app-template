import { posix } from "node:path";
import {
  buildEntityFilePath,
  findCollidingTables,
  toConstantName,
} from "./entity-file-name.mts";
import {
  readClassName,
  readDecoratorNames,
  readRelatedClassNames,
} from "./entity-source.mts";
import type {
  DatabaseFiles,
  DecoratorPackage,
  EntityFile,
  EntityTable,
  PrismTableSource,
} from "./prism-entities.type.mts";

// DB 하나의 테이블 소스로 그 DB 폴더에 쓸 파일의 내용을 만든다. 파일을 쓰지는 않는다.
// 여기서 만든 내용은 포매터를 거치기 전의 것이다.

const GENERATED_NOTE =
  '// "pnpm prism:entities" 가 Prism 에서 받아 쓴 파일이다. 손으로 고치지 않는다 — 다시 받으면 덮인다.';

// entityClass 가 관계 속성의 타입으로 쓰는 Relation 은 typeorm 의 타입이다.
const RELATION_TYPE_PACKAGE = "typeorm";

// DB 폴더에 쓸 파일 전부: 테이블마다 엔티티 파일 하나, 엔티티 목록(index.ts), 지문 파일.
// 테이블을 이름 순으로 놓고 시작하므로 같은 Prism 상태에서는 항상 같은 내용이 나온다.
// 하나라도 만들 수 없으면 오류로 끝낸다 — 관계가 서로를 가리켜 일부 테이블만 쓰면 엔티티 목록이 닫히지 않는다.
export function buildDatabaseFiles(
  databaseFolder: string,
  sources: PrismTableSource[],
  packages: DecoratorPackage[],
): DatabaseFiles {
  const sortedSources = sources.toSorted(compareTables);
  const tables: EntityTable[] = [];
  const tablesWithoutEntity: PrismTableSource[] = [];
  for (const source of sortedSources) {
    if (source.entityClass === null) {
      tablesWithoutEntity.push(source);
      continue;
    }
    tables.push(toEntityTable(databaseFolder, source, source.entityClass));
  }
  assertNoCollidingTables(tables);

  const tablesByClassName = new Map(
    tables.map((table) => [table.className, table]),
  );
  const files = tables.map((table) =>
    buildEntityFile(table, tablesByClassName, packages),
  );
  files.push(
    buildIndexFile(databaseFolder, tables),
    buildFingerprintsFile(databaseFolder, sortedSources),
  );
  return { files, tablesWithoutEntity };
}

// 엔티티 파일 하나: 그 소스가 쓰는 이름만 import 하고, 소스는 받은 그대로 붙인다.
// 쓰지 않는 이름까지 import 하면 lint 의 no-unused-vars 에 걸린다.
function buildEntityFile(
  table: EntityTable,
  tablesByClassName: Map<string, EntityTable>,
  packages: DecoratorPackage[],
): EntityFile {
  const lines = [
    GENERATED_NOTE,
    ...buildPackageImportLines(table, packages),
    ...buildRelatedClassImportLines(table, tablesByClassName),
    "",
    table.entityClass,
  ];
  return { path: table.path, content: lines.join("\n") };
}

// 소스가 쓰는 데코레이터를 내보내는 패키지에서 import 한다.
// 검증 데코레이터의 이름은 Prism 의 컬럼 설정에서 오므로 목록을 고정해 둘 수 없다. 그래서 설치된 패키지가 실제로 내보내는 이름에서 찾는다.
// 같은 이름을 두 패키지가 내보내면 packages 의 앞쪽 것을 쓴다.
function buildPackageImportLines(
  table: EntityTable,
  packages: DecoratorPackage[],
): string[] {
  const namesByPackage = new Map<string, string[]>();
  const unknownNames: string[] = [];
  for (const decoratorName of readDecoratorNames(table.entityClass)) {
    const decoratorPackage = packages.find(({ exportNames }) =>
      exportNames.has(decoratorName),
    );
    if (!decoratorPackage) {
      unknownNames.push(decoratorName);
      continue;
    }
    addName(namesByPackage, decoratorPackage.name, decoratorName);
  }
  if (unknownNames.length > 0) {
    throw new Error(
      `${describeTable(table)} uses decorators that no installed package exports: ${unknownNames.join(", ")}. Looked in ${packages.map(({ name }) => name).join(", ")}. Update those packages, then run the command again.`,
    );
  }
  if (readRelatedClassNames(table.entityClass).length > 0) {
    addName(namesByPackage, RELATION_TYPE_PACKAGE, "type Relation");
  }

  const lines: string[] = [];
  for (const packageName of [...namesByPackage.keys()].sort()) {
    lines.push(
      `import { ${namesByPackage.get(packageName)?.join(", ")} } from ${JSON.stringify(packageName)};`,
    );
  }
  return lines;
}

// 관계가 가리키는 다른 테이블의 class 를 그 테이블의 파일에서 import 한다.
// 두 테이블이 서로를 가리키면 import 가 순환하지만, 관계는 `() => <class>` 로 늦게 읽고 속성 타입은 Relation 으로 감싸져 있어 문제가 없다.
function buildRelatedClassImportLines(
  table: EntityTable,
  tablesByClassName: Map<string, EntityTable>,
): string[] {
  const lines: string[] = [];
  for (const className of readRelatedClassNames(table.entityClass)) {
    // 자기 테이블을 가리키는 FK. class 가 같은 파일에 있다.
    if (className === table.className) {
      continue;
    }
    const relatedTable = tablesByClassName.get(className);
    if (!relatedTable) {
      throw new Error(
        `${describeTable(table)} refers to the class ${className}, which no table of this database declares. Run the command again; if it repeats, the entity sources in Prism are out of step.`,
      );
    }
    lines.push(
      `import { ${className} } from ${JSON.stringify(toImportPath(table.path, relatedTable.path))};`,
    );
  }
  return lines;
}

// 이 DB 의 엔티티 목록. 등록부는 class 를 직접 가져오지 않고 이 목록만 가져온다 —
// 두 DB 에 같은 이름의 테이블이 있으면 class 이름이 같아 한 파일에서 함께 import 할 수 없다.
function buildIndexFile(
  databaseFolder: string,
  tables: EntityTable[],
): EntityFile {
  const path = `${databaseFolder}/index.ts`;
  const lines = [GENERATED_NOTE];
  for (const table of tables) {
    lines.push(
      `import { ${table.className} } from ${JSON.stringify(toImportPath(path, table.path))};`,
    );
  }
  lines.push(
    "",
    "// 이 DB 에서 엔티티가 있는 테이블 전부. 관계가 서로를 가리키므로 일부만 골라 등록하지 않는다.",
    `export const ${toConstantName(databaseFolder, "ENTITIES")} = [${tables.map(({ className }) => className).join(", ")}];`,
  );
  return { path, content: lines.join("\n") };
}

// 받을 때의 테이블 이름과 지문. 지문은 게이트웨이가 준 값을 그대로 적는다 —
// 파일의 글자는 import 줄과 줄 모양이 달라져 Prism 의 글자와 같지 않으므로 파일에서 다시 계산할 수 없다.
// 엔티티가 없는 테이블(지문이 null)도 적는다. 나중에 엔티티가 생기면 지문이 값으로 바뀐다.
function buildFingerprintsFile(
  databaseFolder: string,
  sources: PrismTableSource[],
): EntityFile {
  const fingerprints = sources.map(
    ({ schemaName, tableName, entityClassFingerprint }) => ({
      schemaName,
      tableName,
      entityClassFingerprint,
    }),
  );
  const lines = [
    GENERATED_NOTE,
    "",
    "// 엔티티를 받을 때의 테이블과 엔티티 소스의 지문. 앱이 기동할 때 Prism 의 지금 값과 견준다.",
    `export const ${toConstantName(databaseFolder, "FINGERPRINTS")} = ${JSON.stringify(fingerprints, null, 2)};`,
  ];
  return {
    path: `${databaseFolder}/${databaseFolder}.fingerprints.ts`,
    content: lines.join("\n"),
  };
}

function toEntityTable(
  databaseFolder: string,
  source: PrismTableSource,
  entityClass: string,
): EntityTable {
  const className = readClassName(entityClass);
  if (!className) {
    throw new Error(
      `Cannot find the class declaration in the entity source of ${describeTable(source)}.`,
    );
  }
  return {
    schemaName: source.schemaName,
    tableName: source.tableName,
    entityClass,
    className,
    path: buildEntityFilePath(
      databaseFolder,
      source.schemaName,
      source.tableName,
    ),
  };
}

// 한 파일로 겹치는 테이블이 있으면 받지 않고 끝낸다.
// 한쪽 파일 이름을 바꿔 쓰면 어느 테이블이 어느 파일인지 이름만으로 알 수 없게 되므로, 사람이 정하게 한다.
function assertNoCollidingTables(tables: EntityTable[]): void {
  const collidingTables = findCollidingTables(tables);
  if (collidingTables.length === 0) {
    return;
  }
  const groups = collidingTables.map(
    (group) => `${group.map(describeTable).join(" / ")} -> ${group[0].path}`,
  );
  throw new Error(
    `These tables would share one entity file on a case-insensitive file system, so nothing was written: ${groups.join("; ")}. Rename one of the tables in the database.`,
  );
}

// 한 파일에서 다른 파일을 가리키는 import 경로. 확장자는 적지 않는다.
function toImportPath(fromPath: string, toPath: string): string {
  const relativePath = posix
    .relative(posix.dirname(fromPath), toPath)
    .replace(/\.ts$/, "");
  if (relativePath.startsWith(".")) {
    return relativePath;
  }
  return `./${relativePath}`;
}

// schema, 테이블 이름 순. 글자 코드로 견줘 실행하는 곳의 언어 설정에 따라 순서가 달라지지 않게 한다.
function compareTables(a: PrismTableSource, b: PrismTableSource): number {
  return (
    compareText(a.schemaName, b.schemaName) ||
    compareText(a.tableName, b.tableName)
  );
}

function compareText(a: string, b: string): number {
  if (a === b) {
    return 0;
  }
  if (a < b) {
    return -1;
  }
  return 1;
}

function addName(
  namesByKey: Map<string, string[]>,
  key: string,
  name: string,
): void {
  const names = namesByKey.get(key) ?? [];
  names.push(name);
  namesByKey.set(key, names);
}

function describeTable(table: {
  schemaName: string;
  tableName: string;
}): string {
  return `${table.schemaName}.${table.tableName}`;
}
