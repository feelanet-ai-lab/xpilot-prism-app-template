import { toConstantName } from "./entity-file-name.mts";

// 등록부(apps/entity-core/src/application.entities.ts)에 DB 하나를 더한다.
// 파일을 새로 쓰지 않고 줄만 더한다 — 등록부에는 사람이 적은 주석과 다른 DB 의 줄이 있다.
//
// ponytail: 글자를 찾아 끼워 넣는다. 객체 안의 주석에 '}' 가 있거나 선언의 모양을 바꾸면 자리를 찾지 못한다.
// 이 템플릿의 TypeScript 는 코드에서 부를 수 있는 파서를 내주지 않는다. 등록부가 복잡해지면 파서를 들인다.

// 등록부가 내보내는 두 객체. 키는 Prism DB id 다.
const ENTITIES_REGISTRY = "APPLICATION_ENTITIES";
const FINGERPRINTS_REGISTRY = "APPLICATION_ENTITY_FINGERPRINTS";

// 마지막 import 문. import 문은 여러 줄일 수 있어 ';' 까지를 한 문장으로 본다.
const IMPORT_STATEMENT = /^import [^;]*;[ \t]*$/gm;

// 등록부의 글자를 받아, 그 DB 의 엔티티 목록과 지문을 건 글자를 돌려준다.
// 이미 걸려 있으면 받은 글자 그대로 돌려준다 — 다시 받아도 등록부는 바뀌지 않는다.
export function registerDatabase(
  registry: string,
  databaseId: string,
  databaseFolder: string,
): string {
  const withEntities = addRegistryEntry(
    registry,
    ENTITIES_REGISTRY,
    databaseId,
    toConstantName(databaseFolder, "ENTITIES"),
    `./${databaseFolder}/index`,
  );
  return addRegistryEntry(
    withEntities,
    FINGERPRINTS_REGISTRY,
    databaseId,
    toConstantName(databaseFolder, "FINGERPRINTS"),
    `./${databaseFolder}/${databaseFolder}.fingerprints`,
  );
}

// 객체 하나에 `"<DB id>": <상수>` 줄과 그 상수의 import 를 더한다.
function addRegistryEntry(
  registry: string,
  registryName: string,
  databaseId: string,
  constantName: string,
  importPath: string,
): string {
  // 줄의 맨 앞에서만 찾는다. 등록부의 주석에도 같은 선언이 예시로 적혀 있다.
  const declaration = new RegExp(
    `^export const ${registryName}\\b[^=]*=\\s*\\{`,
    "m",
  ).exec(registry);
  if (!declaration) {
    throw new Error(
      `Cannot find "export const ${registryName} = {" in application.entities.ts. Restore that declaration, then run the command again.`,
    );
  }
  const bodyStart = declaration.index + declaration[0].length;
  const bodyEnd = registry.indexOf("}", bodyStart);
  const body = registry.slice(bodyStart, bodyEnd);

  // DB id 는 16진수와 '-' 뿐이고 상수 이름은 대문자 · 숫자 · '_' 뿐이라 정규식에 그대로 넣는다.
  const registeredName = new RegExp(`"${databaseId}"\\s*:\\s*(\\w+)`).exec(
    body,
  )?.[1];
  if (registeredName === constantName) {
    return registry;
  }
  // 같은 DB 가 다른 폴더로 걸려 있다. 폴더를 하나 더 만들면 같은 DB 의 엔티티가 두 벌이 된다.
  if (registeredName) {
    throw new Error(
      `Prism database ${databaseId} is already registered as ${registeredName} in application.entities.ts. Run the command with that database's folder.`,
    );
  }
  // 이 폴더가 다른 DB 의 것이다. 그대로 쓰면 그 DB 의 엔티티 파일을 덮어쓴다.
  const registeredId = new RegExp(`"([^"]+)"\\s*:\\s*${constantName}\\b`).exec(
    body,
  )?.[1];
  if (registeredId) {
    throw new Error(
      `${constantName} already belongs to Prism database ${registeredId} in application.entities.ts. Choose another folder name.`,
    );
  }

  // 앞 줄이 쉼표로 끝나지 않았으면 쉼표를 넣는다. 줄 모양은 포매터가 정리한다.
  let separator = "";
  if (body.trim() !== "" && !body.trimEnd().endsWith(",")) {
    separator = ",";
  }
  const withEntry = `${registry.slice(0, bodyEnd)}${separator}"${databaseId}": ${constantName},${registry.slice(bodyEnd)}`;
  return addImport(
    withEntry,
    `import { ${constantName} } from "${importPath}";`,
  );
}

// 마지막 import 문 다음 줄에 import 를 더한다. import 문이 없으면 파일 맨 앞에 둔다.
function addImport(registry: string, importLine: string): string {
  const lastImport = [...registry.matchAll(IMPORT_STATEMENT)].at(-1);
  if (!lastImport) {
    return `${importLine}\n${registry}`;
  }
  const importEnd = lastImport.index + lastImport[0].length;
  return `${registry.slice(0, importEnd)}\n${importLine}${registry.slice(importEnd)}`;
}
