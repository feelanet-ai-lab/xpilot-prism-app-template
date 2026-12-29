import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";
import * as prettier from "prettier";
import { loadDecoratorPackages } from "./decorator-package.loader.mts";
import { buildDatabaseFiles } from "./entity-file.builder.mts";
import { DATABASE_FOLDER_PATTERN } from "./entity-file-name.mts";
import { registerDatabase } from "./entity-registry.mts";
import type {
  EntityFile,
  PrismBoundResource,
  PrismTableSource,
} from "./prism-entities.type.mts";
import {
  findDatabaseBinding,
  findManyTables,
  findOneTable,
  PRISM_ID_PATTERN,
  resolvePrismApplicationId,
} from "./prism-gateway.client.mts";

// Prism DB 하나의 엔티티를 받아 apps/entity-core/src 에 쓴다.
//
//   pnpm prism:entities <Prism DB id> <DB 폴더 이름>
//   예) pnpm prism:entities 8c1f0a52-0000-4000-8000-000000000001 sales
//
// 쓰는 것
//   <DB 폴더>/<schema>/<테이블 이름>.entity.ts   테이블마다 하나. Prism 의 엔티티 소스에 import 만 붙인 것
//   <DB 폴더>/index.ts                           이 DB 의 엔티티 목록
//   <DB 폴더>/<DB 폴더>.fingerprints.ts          받을 때의 테이블 이름과 지문
//   application.entities.ts                      등록부. 이 DB id 의 줄이 없으면 더한다
// Prism 에서 없어진 테이블의 엔티티 파일은 지운다.
//
// 빌드 없이 Node 가 이 파일을 바로 실행한다 (타입만 지우고 실행하는 Node 의 기능).
// 엔티티가 낡아 앱이 컴파일되지 않을 때가 엔티티를 다시 받아야 할 때이므로, 이 명령은 앱의 빌드에 기대지 않는다.
// 그래서 이 폴더의 파일은 지울 수 있는 타입 문법만 쓰고, 서로를 확장자(.mts)까지 적어 import 한다.

// 엔티티 폴더. 이 파일은 <템플릿>/scripts/prism-entities 에 있다.
const ENTITY_ROOT = join(import.meta.dirname, "../../apps/entity-core/src");
const REGISTRY_PATH = "application.entities.ts";
const ENTITY_FILE_SUFFIX = ".entity.ts";

async function main(): Promise<void> {
  const [databaseId, databaseFolder] = process.argv.slice(2);
  assertArguments(databaseId, databaseFolder);

  const applicationId = resolvePrismApplicationId();
  const boundDatabase = await findDatabaseBinding(applicationId, databaseId);
  const sources = await findManyTableSources(applicationId, boundDatabase.id);

  // 쓸 내용을 모두 만들고 포매터까지 거친 다음에 지우고 쓴다. 중간에 실패하면 파일은 하나도 바뀌지 않는다.
  const { files, tablesWithoutEntity } = buildDatabaseFiles(
    databaseFolder,
    sources,
    loadDecoratorPackages(),
  );
  files.push({
    path: REGISTRY_PATH,
    content: registerDatabase(
      readFileSync(join(ENTITY_ROOT, REGISTRY_PATH), "utf8"),
      databaseId,
      databaseFolder,
    ),
  });
  const formattedFiles = await Promise.all(files.map(formatFile));

  const removedPaths = removeStaleEntityFiles(databaseFolder, formattedFiles);
  formattedFiles.forEach(writeFile);

  report(boundDatabase, databaseFolder, formattedFiles, removedPaths);
  reportTablesWithoutEntity(tablesWithoutEntity);
}

function assertArguments(databaseId?: string, databaseFolder?: string): void {
  if (!databaseId || !databaseFolder) {
    throw new Error(
      "Usage: pnpm prism:entities <Prism database id> <folder name>",
    );
  }
  if (!PRISM_ID_PATTERN.test(databaseId)) {
    throw new Error(`"${databaseId}" is not a Prism database id.`);
  }
  if (!DATABASE_FOLDER_PATTERN.test(databaseFolder)) {
    throw new Error(
      `"${databaseFolder}" cannot be a folder name. Use lowercase letters, digits and "-", starting with a letter (for example: sales-db).`,
    );
  }
}

// 테이블마다 단건을 물어 엔티티 소스와 지문을 받는다.
// 지문을 목록이 아니라 단건에서 읽는 이유: 목록의 지문은 목록을 받은 때의 값이라, 그 사이 테이블이 바뀌면 소스와 어긋난다.
// ponytail: 한 번에 하나씩 묻는다. 테이블이 수백 개인 DB 에서 느리면 몇 개씩 묶어 함께 묻는다.
async function findManyTableSources(
  applicationId: string,
  boundResourceId: string,
): Promise<PrismTableSource[]> {
  const tables = await findManyTables(applicationId, boundResourceId);
  const sources: PrismTableSource[] = [];
  for (const table of tables) {
    const source = await findOneTable(applicationId, boundResourceId, table.id);
    if (
      source.entityClass === undefined ||
      source.entityClassFingerprint === undefined
    ) {
      throw new Error(
        `The Prism gateway did not return the entity source of ${table.schemaName}.${table.tableName}. This gateway does not serve entity sources yet.`,
      );
    }
    sources.push(source);
  }
  return sources;
}

// 이 워크스페이스의 prettier 설정으로 다듬는다. 그래야 pnpm format 을 돌려도 받은 파일이 다시 쓰이지 않는다.
async function formatFile(file: EntityFile): Promise<EntityFile> {
  const filepath = join(ENTITY_ROOT, file.path);
  const options = await prettier.resolveConfig(filepath);
  return {
    path: file.path,
    content: await prettier.format(file.content, { ...options, filepath }),
  };
}

// DB 폴더에 있는 엔티티 파일 가운데 이번에 쓰지 않는 것을 지운다 — Prism 에서 없어졌거나 이름이 바뀐 테이블의 것이다.
// 쓰기보다 먼저 지운다. 대소문자를 가리지 않는 파일 시스템에서 이름의 대소문자만 바뀐 테이블은 새 파일과 옛 파일이 같은 파일이다.
function removeStaleEntityFiles(
  databaseFolder: string,
  files: EntityFile[],
): string[] {
  const databaseRoot = join(ENTITY_ROOT, databaseFolder);
  if (!existsSync(databaseRoot)) {
    return [];
  }

  const keptPaths = new Set(files.map(({ path }) => path));
  const removedPaths: string[] = [];
  for (const entry of readdirSync(databaseRoot, {
    recursive: true,
    encoding: "utf8",
  })) {
    const path = `${databaseFolder}/${entry.replaceAll("\\", "/")}`;
    if (!path.endsWith(ENTITY_FILE_SUFFIX) || keptPaths.has(path)) {
      continue;
    }
    rmSync(join(ENTITY_ROOT, path));
    removedPaths.push(path);
  }
  return removedPaths;
}

function writeFile(file: EntityFile): void {
  const filepath = join(ENTITY_ROOT, file.path);
  mkdirSync(dirname(filepath), { recursive: true });
  writeFileSync(filepath, file.content);
}

function report(
  boundDatabase: PrismBoundResource,
  databaseFolder: string,
  files: EntityFile[],
  removedPaths: string[],
): void {
  const entityCount = files.filter(({ path }) =>
    path.endsWith(ENTITY_FILE_SUFFIX),
  ).length;
  console.log(
    `Pulled ${entityCount} entities of Prism database "${boundDatabase.target.displayName}" (${boundDatabase.target.id}) into apps/entity-core/src/${databaseFolder}.`,
  );
  if (removedPaths.length > 0) {
    console.log(
      `Removed entity files of tables that are no longer in Prism: ${removedPaths.join(", ")}`,
    );
  }
}

// 엔티티가 없는 테이블은 파일을 만들지 않으므로, 코드에서 쓸 수 없다는 것을 이름으로 알린다.
function reportTablesWithoutEntity(tables: PrismTableSource[]): void {
  if (tables.length === 0) {
    return;
  }
  const names = tables.map(
    ({ schemaName, tableName }) => `${schemaName}.${tableName}`,
  );
  console.log(
    `No entity for these tables (a view, or a table without a column usable as a primary key): ${names.join(", ")}`,
  );
}

try {
  await main();
} catch (error) {
  console.error(`prism:entities failed: ${error}`);
  process.exitCode = 1;
}
