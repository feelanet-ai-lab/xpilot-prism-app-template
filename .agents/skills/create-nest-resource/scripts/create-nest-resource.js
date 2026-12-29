#!/usr/bin/env node
"use strict";

// Nest 리소스 스캐폴딩 스크립트.
//   node .agents/skills/create-nest-resource/scripts/create-nest-resource.js <resource-name> <app-name> --entity <path> --connection <name>
// 이미 있는 Nest 앱 아래에 리소스 하나(module · controller · service · repository · processor · proxy · dto)를 만들고
// 앱의 루트 모듈에 등록한다. 앱을 만들지 않으므로 xpilot-prism.yaml 은 건드리지 않는다.
// 엔티티는 만들지 않는다 — Prism 에서 받아 apps/entity-core 에 둔 것("pnpm prism:entities")을 가져다 쓴다.

const fs = require("fs");
const path = require("path");
const { collectRenderedFiles } = require("../../lib/app-scaffold");
const { singularize } = require("./singularize");

const PROJECT_FOLDER = "xpilot-prism-nest-js";
// tsconfig.json 의 paths 에 있는 별칭. apps/entity-core/src 를 가리킨다.
const ENTITY_ALIAS = "@xpilot/prism/entity-core";
const RESOURCE_NAME_PATTERN = /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/;
const CONNECTION_NAME_PATTERN = /^[A-Za-z][A-Za-z0-9_-]*$/;
const USAGE = [
  "Usage: node create-nest-resource.js <resource-name> <app-name> --entity <path> --connection <name>",
  "  <resource-name>  kebab-case plural (for example orders, order-items)",
  `  <app-name>       an app that exists in ${PROJECT_FOLDER}/apps`,
  "  --entity         entity file under apps/entity-core/src without the extension: <database folder>/<schema>/<table>",
  "  --connection     connection name of the database in PrismDatabaseModule.forRoot({ databases })",
].join("\n");

function toPascalCase(kebab) {
  return kebab
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join("");
}

function toCamelCase(kebab) {
  const pascal = toPascalCase(kebab);
  return pascal.charAt(0).toLowerCase() + pascal.slice(1);
}

// 인자를 { resourceName, appName, entityPath, connectionName } 으로 읽는다. 넷 다 있어야 한다.
function parseArguments(argv) {
  const [resourceName, appName, ...rest] = argv;
  const options = { "--entity": null, "--connection": null };
  for (let index = 0; index < rest.length; index += 2) {
    if (!Object.hasOwn(options, rest[index]) || rest[index + 1] === undefined) {
      throw new Error(`Unknown argument or missing value: "${rest[index]}".`);
    }
    options[rest[index]] = rest[index + 1];
  }
  const input = {
    resourceName,
    appName,
    entityPath: options["--entity"],
    connectionName: options["--connection"],
  };
  if (Object.values(input).some((value) => !value || value.startsWith("-"))) {
    throw new Error("The resource name, the app name, --entity and --connection are all required.");
  }
  return input;
}

// 엔티티 파일에서 내보내는 class 의 이름을 읽는다. 받아 온 엔티티의 class 이름은 public$_$orders 같은 모양이라 인자로 받지 않는다.
function readEntityClassName(entityFile) {
  const match = /^export class ([A-Za-z_$][\w$]*)/m.exec(fs.readFileSync(entityFile, "utf8"));
  if (!match) {
    throw new Error(`Cannot find "export class" in ${entityFile}.`);
  }
  return match[1];
}

// @Module({ imports: [...] }) 의 imports 배열 끝에 항목을 넣은 글자를 돌려준다. 자리를 찾지 못하면 null 이다.
function insertIntoImportsArray(source, moduleName) {
  const decoratorIndex = source.indexOf("@Module(");
  const importsIndex = decoratorIndex === -1 ? -1 : source.indexOf("imports:", decoratorIndex);
  const openIndex = importsIndex === -1 ? -1 : source.indexOf("[", importsIndex);
  if (openIndex === -1) {
    return null;
  }
  // 배열 안에 forRoot({ ... }) 같은 중첩이 있을 수 있어 괄호의 짝을 세어 닫는 자리를 찾는다.
  let depth = 1;
  let closeIndex = openIndex;
  while (depth > 0 && closeIndex < source.length - 1) {
    closeIndex += 1;
    if ("[{(".includes(source[closeIndex])) {
      depth += 1;
    } else if ("]})".includes(source[closeIndex])) {
      depth -= 1;
    }
  }
  if (depth !== 0) {
    return null;
  }
  const inner = source.slice(openIndex + 1, closeIndex);
  if (!inner.includes("\n")) {
    const items = inner.trim().replace(/,\s*$/, "");
    const joined = items === "" ? moduleName : `${items}, ${moduleName}`;
    return source.slice(0, openIndex + 1) + joined + source.slice(closeIndex);
  }
  const lastNewline = source.lastIndexOf("\n", closeIndex);
  const closingIndent = /^[ \t]*/.exec(source.slice(lastNewline + 1))[0];
  return `${source.slice(0, lastNewline).replace(/,?(\r?)$/, ",$1")}\n${closingIndent}  ${moduleName},${source.slice(lastNewline)}`;
}

// 마지막 import 문 뒤에 import 문을 넣는다. import 문이 없으면 맨 앞에 둔다.
function insertImportStatement(source, importLine) {
  const statements = [...source.matchAll(/^import\s[^;]*;/gm)];
  const last = statements.at(-1);
  if (!last) {
    return `${importLine}\n${source}`;
  }
  const end = last.index + last[0].length;
  return `${source.slice(0, end)}\n${importLine}${source.slice(end)}`;
}

// 앱의 루트 모듈 파일. src 바로 아래의 *.module.ts 가 하나일 때만 안다.
function findRootModulePath(appSourceDir) {
  const candidates = fs.readdirSync(appSourceDir).filter((name) => name.endsWith(".module.ts"));
  if (candidates.length !== 1) {
    throw new Error(`Cannot tell the root module: ${appSourceDir} must have exactly one *.module.ts file.`);
  }
  return path.join(appSourceDir, candidates[0]);
}

function main() {
  const { resourceName, appName, entityPath, connectionName } = parseArguments(process.argv.slice(2));
  if (!RESOURCE_NAME_PATTERN.test(resourceName)) {
    throw new Error(`Invalid resource name "${resourceName}". Use kebab-case plural, for example orders.`);
  }
  if (!CONNECTION_NAME_PATTERN.test(connectionName)) {
    throw new Error(`Invalid connection name "${connectionName}".`);
  }

  const repositoryRoot = path.resolve(__dirname, "../../../..");
  const projectDir = path.join(repositoryRoot, PROJECT_FOLDER);
  const appSourceDir = path.join(projectDir, "apps", appName, "src");
  const resourceDir = path.join(appSourceDir, resourceName);
  const entitySourceDir = path.join(projectDir, "apps", "entity-core", "src");
  const entityFile = path.join(entitySourceDir, `${entityPath}.entity.ts`);

  if (!fs.existsSync(appSourceDir)) {
    throw new Error(`App not found: ${PROJECT_FOLDER}/apps/${appName}. Create it with the create-nest-app skill.`);
  }
  if (fs.existsSync(resourceDir)) {
    throw new Error(`Resource already exists: ${PROJECT_FOLDER}/apps/${appName}/src/${resourceName}`);
  }
  // 인자가 entity-core 밖을 가리키지 못하게 한다(../ 로 다른 파일을 읽지 않는다).
  if (path.relative(entitySourceDir, entityFile).startsWith("..") || !fs.existsSync(entityFile)) {
    throw new Error(
      `Entity file not found: ${PROJECT_FOLDER}/apps/entity-core/src/${entityPath}.entity.ts. Pull the entities first: pnpm prism:entities <Prism database id> <folder>.`,
    );
  }

  const pascal = toPascalCase(resourceName);
  const singular = singularize(resourceName);
  const variables = {
    RESOURCE: resourceName,
    SINGULAR: singular,
    PASCAL: pascal,
    PASCAL_SINGULAR: toPascalCase(singular),
    CAMEL: toCamelCase(resourceName),
    ENTITY_CLASS: readEntityClassName(entityFile),
    ENTITY_IMPORT: `${ENTITY_ALIAS}/${entityPath}.entity`,
    CONNECTION: connectionName,
  };
  const rootModulePath = findRootModulePath(appSourceDir);
  const rootModule = fs.readFileSync(rootModulePath, "utf8");
  const registered = insertIntoImportsArray(rootModule, `${pascal}Module`);
  if (registered === null) {
    throw new Error(`Cannot find @Module({ imports: [...] }) in ${rootModulePath}.`);
  }
  const files = collectRenderedFiles(path.join(__dirname, "templates", "resource"), resourceDir, variables, {});

  // 여기부터 쓴다. 위의 검사는 모두 끝났다.
  for (const file of files) {
    fs.mkdirSync(path.dirname(file.path), { recursive: true });
    fs.writeFileSync(file.path, file.content);
    console.log(`  + ${path.relative(repositoryRoot, file.path).split(path.sep).join("/")}`);
  }
  fs.writeFileSync(
    rootModulePath,
    insertImportStatement(registered, `import { ${pascal}Module } from "./${resourceName}/${resourceName}.module";`),
  );
  console.log(`  ~ ${path.relative(repositoryRoot, rootModulePath).split(path.sep).join("/")} (imports: ${pascal}Module)`);
  console.log(`\nDone. Next (in ${PROJECT_FOLDER}/): pnpm lint && pnpm typecheck && pnpm test`);
}

try {
  main();
} catch (error) {
  console.error(`${error.message}\n\n${USAGE}`);
  process.exit(1);
}
