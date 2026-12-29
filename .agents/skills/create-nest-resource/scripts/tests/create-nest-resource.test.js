"use strict";

// create-nest-resource 골든 테스트: node --test .agents/skills/create-nest-resource/scripts/tests/create-nest-resource.test.js
// 임시 레포지토리의 Nest 앱에 스크립트를 돌려 만든 파일 목록과 루트 모듈 등록을 확인한다.

const assert = require("node:assert/strict");
const { test } = require("node:test");
const {
  createFixtureRepository,
  findUnrenderedFiles,
  listRepositoryFiles,
  readRepositoryFile,
  runSkillScript,
} = require("../../../lib/test-fixture");

const MANIFEST = "xpilotPrismAppId: app-1\napps: []\n";
const ROOT_MODULE = `import { Module } from "@nestjs/common";
import { AppController } from "./app.controller";

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
  ],
  controllers: [AppController],
})
export class AppModule {}
`;
const ENTITY = `@EntityContainer({ name: "order_items", schema: "public" })
export class public$_$order_items {
  id!: number;
}
`;
const FIXTURE = {
  "xpilot-prism.yaml": MANIFEST,
  "xpilot-prism-nest-js/apps/api/src/app.module.ts": ROOT_MODULE,
  "xpilot-prism-nest-js/apps/entity-core/src/sales/public/order_items.entity.ts": ENTITY,
};
const ARGUMENTS = ["order-items", "api", "--entity", "sales/public/order_items", "--connection", "sales"];
const RESOURCE_DIR = "xpilot-prism-nest-js/apps/api/src/order-items";

test("리소스 파일을 만들고 루트 모듈에 등록한다", () => {
  const root = createFixtureRepository(FIXTURE);
  const result = runSkillScript(root, "create-nest-resource", ARGUMENTS);

  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(
    listRepositoryFiles(root).filter((file) => file.startsWith(RESOURCE_DIR)),
    [
      "controller/order-items.controller.spec.ts",
      "controller/order-items.controller.ts",
      "dto/create-order-item.dto.ts",
      "dto/find-many-order-items.dto.ts",
      "dto/find-one-order-item.dto.ts",
      "dto/update-order-item.dto.ts",
      "order-items.module.ts",
      "processor/order-items.processor.spec.ts",
      "processor/order-items.processor.ts",
      "proxy/order-items.proxy.spec.ts",
      "proxy/order-items.proxy.ts",
      "repository/order-items.repository.spec.ts",
      "repository/order-items.repository.ts",
      "service/order-items.service.spec.ts",
      "service/order-items.service.ts",
    ].map((file) => `${RESOURCE_DIR}/${file}`),
  );
  assert.deepEqual(findUnrenderedFiles(root), []);
  assert.equal(
    readRepositoryFile(root, "xpilot-prism-nest-js/apps/api/src/app.module.ts"),
    `import { Module } from "@nestjs/common";
import { AppController } from "./app.controller";
import { OrderItemsModule } from "./order-items/order-items.module";

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    OrderItemsModule,
  ],
  controllers: [AppController],
})
export class AppModule {}
`,
  );
  // 앱을 만들지 않으므로 앱 목록은 그대로다.
  assert.equal(readRepositoryFile(root, "xpilot-prism.yaml"), MANIFEST);
});

test("Repository 는 받아 온 엔티티로 CommonEntityRepository 를 상속하고 entities 폴더는 만들지 않는다", () => {
  const root = createFixtureRepository(FIXTURE);
  assert.equal(runSkillScript(root, "create-nest-resource", ARGUMENTS).status, 0);

  const repository = readRepositoryFile(root, `${RESOURCE_DIR}/repository/order-items.repository.ts`);
  assert.match(
    repository,
    /import \{ public\$_\$order_items as OrderItemEntity \} from "@xpilot\/prism\/entity-core\/sales\/public\/order_items\.entity";/,
  );
  assert.match(repository, /import \{ CommonEntityRepository \} from "@feelanet\/xpilot-prism-database";/);
  assert.match(repository, /extends CommonEntityRepository\(\s*OrderItemEntity,/);
  assert.match(readRepositoryFile(root, `${RESOURCE_DIR}/service/order-items.service.ts`), /@InjectPrismDataSource\("sales"\)/);
  assert.equal(listRepositoryFiles(root).some((file) => file.startsWith(`${RESOURCE_DIR}/entities/`)), false);
});

test("거부하면 아무것도 만들지 않는다", () => {
  const root = createFixtureRepository(FIXTURE);
  const before = listRepositoryFiles(root);
  const rejected = [
    ["order-items", "api", "--entity", "sales/public/order_items"],
    ["order-items", "api", "--connection", "sales"],
    ["order-items", "missing-app", "--entity", "sales/public/order_items", "--connection", "sales"],
    ["order-items", "api", "--entity", "sales/public/missing", "--connection", "sales"],
    ["order-items", "api", "--entity", "../../../../xpilot-prism", "--connection", "sales"],
    ["OrderItems", "api", "--entity", "sales/public/order_items", "--connection", "sales"],
  ];

  for (const args of rejected) {
    assert.equal(runSkillScript(root, "create-nest-resource", args).status, 1, `expected a failure: ${args.join(" ")}`);
  }
  assert.deepEqual(listRepositoryFiles(root), before);
  assert.equal(readRepositoryFile(root, "xpilot-prism-nest-js/apps/api/src/app.module.ts"), ROOT_MODULE);
});

test("같은 리소스를 두 번 만들지 않는다", () => {
  const root = createFixtureRepository(FIXTURE);
  assert.equal(runSkillScript(root, "create-nest-resource", ARGUMENTS).status, 0);
  const moduleAfterFirst = readRepositoryFile(root, "xpilot-prism-nest-js/apps/api/src/app.module.ts");

  assert.equal(runSkillScript(root, "create-nest-resource", ARGUMENTS).status, 1);
  assert.equal(readRepositoryFile(root, "xpilot-prism-nest-js/apps/api/src/app.module.ts"), moduleAfterFirst);
});
