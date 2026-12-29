import assert from "node:assert/strict";
import { test } from "node:test";
import { loadDecoratorPackages } from "./decorator-package.loader.mts";
import { buildDatabaseFiles } from "./entity-file.builder.mts";
import { toFileSystemName } from "./entity-file-name.mts";
import { registerDatabase } from "./entity-registry.mts";
import type { EntityFile, PrismTableSource } from "./prism-entities.type.mts";

// 엔티티를 받는 명령의 검사. Node 의 테스트 러너로 돌린다 (이 폴더의 파일은 빌드 없이 Node 가 바로 실행한다).
//
//   node --test scripts/prism-entities/prism-entities.test.mts
//
// 아래 엔티티 소스는 Prism 이 만드는 entityClass 와 같은 모양이다: import 줄이 없고,
// 데코레이터 · 속성 · class 선언이 한 줄에 하나씩 있으며, 사용자가 적은 글은 따옴표 안이나 JSDoc 줄에 있다.

const CUSTOMERS_SOURCE = [
  "/**",
  " * @instruction customers of the shop",
  " * @Check( is text here, not code",
  " */",
  '@EntityContainer({ name: "customers", schema: "public" })',
  "export class public$_$customers {",
  "  @IsEmail()",
  "  @Expose()",
  '  @ApiProperty({ description: "login @Index( id", type: String, nullable: false })',
  '  @PrimaryEntityColumn("assigned", { type: "character varying", name: "email" })',
  "  email!: string;",
  "}",
  "",
].join("\n");

const ORDERS_SOURCE = [
  '@EntityContainer({ name: "orders", schema: "archive" })',
  "export class archive$_$orders {",
  "  @Expose()",
  '  @PrimaryEntityColumn("assigned", { type: "integer", name: "id" })',
  "  id!: number;",
  "",
  '  @EntityManyToOne(() => public$_$customers, { onDelete: "CASCADE" })',
  '  @JoinColumn([{ name: "customer_email", referencedColumnName: "email", foreignKeyConstraintName: "fk_customer" }])',
  "  rel_fk_customer?: Relation<public$_$customers>;",
  "",
  "  @EntityManyToOne(() => archive$_$orders)",
  '  @JoinColumn([{ name: "parent_id", referencedColumnName: "id", foreignKeyConstraintName: "fk_parent" }])',
  "  rel_fk_parent?: Relation<archive$_$orders>;",
  "}",
  "",
].join("\n");

const SOURCES: PrismTableSource[] = [
  source("public", "customers", CUSTOMERS_SOURCE),
  source("archive", "orders", ORDERS_SOURCE),
  source("public", "v_orders", null),
];

const REGISTRY = [
  'import { DataSourceOptions } from "typeorm";',
  "",
  "//   export const APPLICATION_ENTITIES = {",
  '//     "<Prism DB id>": SALES_ENTITIES,',
  "//   };",
  "export const APPLICATION_ENTITIES: Record<",
  "  string,",
  '  DataSourceOptions["entities"]',
  "> = {};",
  "",
  "export const APPLICATION_ENTITY_FINGERPRINTS: Record<string, object[]> = {};",
  "",
].join("\n");

const DATABASE_ID = "8c1f0a52-0000-4000-8000-000000000001";

const packages = loadDecoratorPackages();

test("파일 이름은 테이블 이름 그대로이고 못 쓰는 글자만 바뀐다", () => {
  assert.equal(toFileSystemName("order_items"), "order_items");
  assert.equal(toFileSystemName("한글 테이블"), "한글 테이블");
  assert.equal(toFileSystemName("a/b:c"), "a$2f$b$3a$c");
  assert.equal(toFileSystemName('q"<>|?*\\'), "q$22$$3c$$3e$$7c$$3f$$2a$$5c$");
  // 상위 폴더를 가리키는 이름과 Windows 가 떼어 버리는 끝 글자.
  assert.equal(toFileSystemName(".."), "$2e$$2e$");
  assert.equal(toFileSystemName(".hidden"), "$2e$hidden");
  assert.equal(toFileSystemName("name. "), "name.$20$");
});

test("엔티티 파일은 그 소스가 쓰는 이름만 import 하고 소스를 그대로 담는다", () => {
  const { files, tablesWithoutEntity } = buildDatabaseFiles(
    "sales",
    SOURCES,
    packages,
  );

  assert.deepEqual(
    files.map(({ path }) => path),
    [
      "sales/archive/orders.entity.ts",
      "sales/public/customers.entity.ts",
      "sales/index.ts",
      "sales/sales.fingerprints.ts",
    ],
  );
  assert.deepEqual(tablesWithoutEntity, [SOURCES[2]]);

  // 따옴표 안의 "@Index(" 와 JSDoc 의 "@Check(" 는 코드가 아니므로 import 하지 않는다.
  // 엔티티 · 컬럼 · 관계 데코레이터는 Prism database 라이브러리의 것이다.
  assert.deepEqual(readImportLines(findFile(files, "customers.entity.ts")), [
    'import { EntityContainer, PrimaryEntityColumn } from "@feelanet/xpilot-prism-database";',
    'import { ApiProperty } from "@nestjs/swagger";',
    'import { Expose } from "class-transformer";',
    'import { IsEmail } from "class-validator";',
  ]);
  // 다른 schema 의 class 는 그 파일에서 가져오고, 자기 자신을 가리키는 관계는 import 하지 않는다.
  assert.deepEqual(readImportLines(findFile(files, "orders.entity.ts")), [
    'import { EntityContainer, EntityManyToOne, PrimaryEntityColumn } from "@feelanet/xpilot-prism-database";',
    'import { Expose } from "class-transformer";',
    'import { JoinColumn, type Relation } from "typeorm";',
    'import { public$_$customers } from "../public/customers.entity";',
  ]);
  assert.ok(findFile(files, "orders.entity.ts").endsWith(ORDERS_SOURCE));
});

test("엔티티 목록과 지문 파일은 테이블 이름 순이고, 엔티티가 없는 테이블의 지문은 null 이다", () => {
  const { files } = buildDatabaseFiles("sales-db", SOURCES, packages);

  const index = findFile(files, "sales-db/index.ts");
  assert.deepEqual(readImportLines(index), [
    'import { archive$_$orders } from "./archive/orders.entity";',
    'import { public$_$customers } from "./public/customers.entity";',
  ]);
  assert.ok(
    index.endsWith(
      "export const SALES_DB_ENTITIES = [archive$_$orders, public$_$customers];",
    ),
  );

  const fingerprints = findFile(files, "sales-db/sales-db.fingerprints.ts");
  const [, json] = fingerprints.split("export const SALES_DB_FINGERPRINTS = ");
  assert.deepEqual(JSON.parse(json.replace(/;$/, "")), [
    fingerprint("archive", "orders", "fingerprint of archive.orders"),
    fingerprint("public", "customers", "fingerprint of public.customers"),
    fingerprint("public", "v_orders", null),
  ]);
});

test("받은 순서가 달라도 같은 파일이 나온다", () => {
  assert.deepEqual(
    buildDatabaseFiles("sales", SOURCES.toReversed(), packages),
    buildDatabaseFiles("sales", SOURCES, packages),
  );
});

test("두 패키지가 함께 내보내는 ArrayContains 는 class-validator 에서 가져온다", () => {
  const { files } = buildDatabaseFiles(
    "sales",
    [
      source(
        "public",
        "tags",
        'export class public$_$tags {\n  @ArrayContains(["a"])\n  names!: string[];\n}\n',
      ),
    ],
    packages,
  );

  assert.deepEqual(readImportLines(findFile(files, "tags.entity.ts")), [
    'import { ArrayContains } from "class-validator";',
  ]);
});

test("암호화 컬럼의 EntityColumn 은 Prism database 라이브러리에서 가져온다", () => {
  const { files } = buildDatabaseFiles(
    "sales",
    [
      source(
        "public",
        "cards",
        'export class public$_$cards {\n  @EntityColumn({ type: "text", name: "number", encrypt: "symmetric" })\n  number!: string;\n}\n',
      ),
    ],
    packages,
  );

  assert.deepEqual(readImportLines(findFile(files, "cards.entity.ts")), [
    'import { EntityColumn } from "@feelanet/xpilot-prism-database";',
  ]);
});

test("만들 수 없는 것이 하나라도 있으면 오류로 끝난다", () => {
  // 설치된 패키지에 없는 데코레이터.
  assert.throws(
    () =>
      buildDatabaseFiles(
        "sales",
        [
          source(
            "public",
            "t",
            "export class public$_$t {\n  @NoSuchDecorator()\n  a!: string;\n}\n",
          ),
        ],
        packages,
      ),
    /public\.t uses decorators that no installed package exports: NoSuchDecorator/,
  );
  // 관계가 가리키는 class 를 가진 테이블이 없다.
  assert.throws(
    () =>
      buildDatabaseFiles(
        "sales",
        [source("archive", "orders", ORDERS_SOURCE)],
        packages,
      ),
    /archive\.orders refers to the class public\$_\$customers/,
  );
  // 대소문자만 다른 두 테이블은 Windows · macOS 에서 한 파일이 된다.
  assert.throws(
    () =>
      buildDatabaseFiles(
        "sales",
        [
          source("public", "Orders", "export class public$_$Orders {\n}\n"),
          source("public", "orders", "export class public$_$orders {\n}\n"),
        ],
        packages,
      ),
    /public\.Orders \/ public\.orders -> sales\/public\/Orders\.entity\.ts/,
  );
});

test("등록부에는 DB 의 줄과 import 가 한 번만 더해진다", () => {
  const registered = registerDatabase(REGISTRY, DATABASE_ID, "sales");

  assert.ok(
    registered.includes(
      [
        'import { DataSourceOptions } from "typeorm";',
        'import { SALES_ENTITIES } from "./sales/index";',
        'import { SALES_FINGERPRINTS } from "./sales/sales.fingerprints";',
      ].join("\n"),
    ),
  );
  assert.ok(registered.includes(`> = {"${DATABASE_ID}": SALES_ENTITIES,};`));
  assert.ok(registered.includes(`= {"${DATABASE_ID}": SALES_FINGERPRINTS,};`));
  // 주석에 적힌 예시 선언은 건드리지 않는다.
  assert.ok(
    registered.includes("//   export const APPLICATION_ENTITIES = {\n"),
  );
  // 다시 받아도 그대로다.
  assert.equal(registerDatabase(registered, DATABASE_ID, "sales"), registered);

  // DB 를 하나 더 받으면 앞의 줄 뒤에 붙는다.
  const second = registerDatabase(
    registered,
    "8c1f0a52-0000-4000-8000-000000000002",
    "stock",
  );
  assert.ok(
    second.includes(
      `"${DATABASE_ID}": SALES_ENTITIES,"8c1f0a52-0000-4000-8000-000000000002": STOCK_ENTITIES,}`,
    ),
  );
});

test("같은 DB 를 다른 폴더로, 같은 폴더를 다른 DB 로 받지 못한다", () => {
  const registered = registerDatabase(REGISTRY, DATABASE_ID, "sales");

  assert.throws(
    () => registerDatabase(registered, DATABASE_ID, "orders"),
    /is already registered as SALES_ENTITIES/,
  );
  assert.throws(
    () =>
      registerDatabase(
        registered,
        "8c1f0a52-0000-4000-8000-000000000002",
        "sales",
      ),
    /SALES_ENTITIES already belongs to Prism database 8c1f0a52-0000-4000-8000-000000000001/,
  );
});

function source(
  schemaName: string,
  tableName: string,
  entityClass: string | null,
): PrismTableSource {
  let entityClassFingerprint: string | null = null;
  if (entityClass !== null) {
    entityClassFingerprint = `fingerprint of ${schemaName}.${tableName}`;
  }
  return { schemaName, tableName, entityClass, entityClassFingerprint };
}

function fingerprint(
  schemaName: string,
  tableName: string,
  entityClassFingerprint: string | null,
) {
  return { schemaName, tableName, entityClassFingerprint };
}

// 경로가 이 글자로 끝나는 파일의 내용.
function findFile(files: EntityFile[], pathEnd: string): string {
  const file = files.find(({ path }) => path.endsWith(pathEnd));
  assert.ok(file, `${pathEnd} is not among ${files.map(({ path }) => path)}`);
  return file.content;
}

function readImportLines(content: string): string[] {
  return content.split("\n").filter((line) => line.startsWith("import "));
}
