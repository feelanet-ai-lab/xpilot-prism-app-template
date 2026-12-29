"use strict";

// create-nest-app 골든 테스트: node --test .agents/skills/create-nest-app/scripts/tests/create-nest-app.test.js
// 임시 레포지토리에 스크립트를 돌려 만든 파일 목록과 xpilot-prism.yaml · nest-cli.json 에 적힌 글자를 확인한다.

const assert = require("node:assert/strict");
const { test } = require("node:test");
const {
  createFixtureRepository,
  findUnrenderedFiles,
  listRepositoryFiles,
  readRepositoryFile,
  runSkillScript,
} = require("../../../lib/test-fixture");

const MANIFEST = "xpilotTenancyId: tenancy\nxpilotPrismAppId: app-1\nxpilotPrismAppTemplateVersion: 0.0.2\napps: []\n";
const NEST_CLI = `{
  "monorepo": true,
  "projects": {
    "entity-core": {
      "type": "application",
      "root": "apps/entity-core"
    }
  }
}
`;
const FIXTURE = {
  "xpilot-prism.yaml": MANIFEST,
  "xpilot-prism-nest-js/nest-cli.json": NEST_CLI,
};
const APP_SOURCE_FILES = [
  "xpilot-prism-nest-js/apps/api/Dockerfile",
  "xpilot-prism-nest-js/apps/api/src/app.controller.spec.ts",
  "xpilot-prism-nest-js/apps/api/src/app.controller.ts",
  "xpilot-prism-nest-js/apps/api/src/app.module.ts",
  "xpilot-prism-nest-js/apps/api/src/app.service.ts",
  "xpilot-prism-nest-js/apps/api/src/main.ts",
  "xpilot-prism-nest-js/apps/api/test/app.e2e-spec.ts",
  "xpilot-prism-nest-js/apps/api/tsconfig.app.json",
];

test("외부 수신 앱 + githubActions: 파일 · apps 항목 · nest-cli 등록", () => {
  const root = createFixtureRepository(FIXTURE);
  const result = runSkillScript(root, "create-nest-app", ["api", "--ci", "githubActions", "--ingress", "/api"]);

  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(
    listRepositoryFiles(root),
    [
      ".github/workflows/api.yml",
      "xpilot-prism-nest-js/apps/api/ci/action.yml",
      ...APP_SOURCE_FILES,
      "xpilot-prism-nest-js/nest-cli.json",
      "xpilot-prism.yaml",
    ].sort(),
  );
  assert.deepEqual(findUnrenderedFiles(root), []);
  assert.equal(
    readRepositoryFile(root, "xpilot-prism.yaml"),
    [
      "xpilotTenancyId: tenancy",
      "xpilotPrismAppId: app-1",
      "xpilotPrismAppTemplateVersion: 0.0.2",
      "apps:",
      "  - name: api",
      "    directory: xpilot-prism-nest-js",
      "    command: pnpm exec nest start api --watch",
      "    ports:",
      "      - name: http",
      "        port: 3000",
      "    ingress:",
      "      - path: /api",
      "        port: 3000",
      "",
    ].join("\n"),
  );
  const nestCli = JSON.parse(readRepositoryFile(root, "xpilot-prism-nest-js/nest-cli.json"));
  assert.deepEqual(Object.keys(nestCli.projects), ["api", "entity-core"]);
  assert.equal(nestCli.projects.api.compilerOptions.tsConfigPath, "apps/api/tsconfig.app.json");
  const main = readRepositoryFile(root, "xpilot-prism-nest-js/apps/api/src/main.ts");
  assert.match(main, /app\.setGlobalPrefix\("api"\)/);
  assert.match(main, /process\.env\.PORT \?\? 3000/);
});

test("내부 전용 앱 + gitlab: ingress · 전역 접두사가 없고 맨 위 include 에 한 줄이 생긴다", () => {
  const root = createFixtureRepository(FIXTURE);
  const result = runSkillScript(root, "create-nest-app", ["worker", "--ci", "gitlab"]);

  assert.equal(result.status, 0, result.stderr);
  assert.doesNotMatch(readRepositoryFile(root, "xpilot-prism.yaml"), /ingress/);
  assert.doesNotMatch(readRepositoryFile(root, "xpilot-prism-nest-js/apps/worker/src/main.ts"), /setGlobalPrefix/);
  assert.equal(
    readRepositoryFile(root, ".gitlab-ci.yml"),
    'include:\n  - local: "/xpilot-prism-nest-js/apps/worker/.gitlab-ci.yml"\n',
  );
  assert.deepEqual(findUnrenderedFiles(root), []);
});

test("azurePipelines · jenkins 는 앱 폴더에 파이프라인 파일 하나만 더한다", () => {
  const root = createFixtureRepository(FIXTURE);
  assert.equal(runSkillScript(root, "create-nest-app", ["a", "--ci", "azurePipelines"]).status, 0);
  assert.equal(runSkillScript(root, "create-nest-app", ["b", "--ci", "jenkins"]).status, 0);

  const files = listRepositoryFiles(root);
  assert.ok(files.includes("xpilot-prism-nest-js/apps/a/azure-pipelines.yml"));
  assert.ok(files.includes("xpilot-prism-nest-js/apps/b/Jenkinsfile"));
  assert.deepEqual(
    files.filter((file) => !file.startsWith("xpilot-prism-nest-js/")),
    ["xpilot-prism.yaml"],
  );
  // 둘째 앱은 첫째 앱 뒤에 적힌다.
  assert.match(readRepositoryFile(root, "xpilot-prism.yaml"), /- name: a\n[\s\S]*- name: b\n/);
});

test("거부하면 아무것도 만들지 않는다", () => {
  const root = createFixtureRepository(FIXTURE);
  assert.equal(runSkillScript(root, "create-nest-app", ["api", "--ci", "jenkins", "--ingress", "/api"]).status, 0);
  const before = listRepositoryFiles(root);
  const manifestBefore = readRepositoryFile(root, "xpilot-prism.yaml");
  const rejected = [
    ["no-ci"],
    ["bad-ci", "--ci", "circle"],
    ["Api", "--ci", "jenkins"],
    ["1api", "--ci", "jenkins"],
    ["api", "--ci", "jenkins"],
    ["other", "--ci", "jenkins", "--ingress", "/api"],
    ["up", "--ci", "jenkins", "--ingress", "/__upstream"],
    ["up", "--ci", "jenkins", "--ingress", "/__upstream/x"],
    ["rel", "--ci", "jenkins", "--ingress", "api"],
    ["slash", "--ci", "jenkins", "--ingress", "/api/"],
  ];

  for (const args of rejected) {
    const result = runSkillScript(root, "create-nest-app", args);
    assert.equal(result.status, 1, `expected a failure: ${args.join(" ")}`);
  }
  assert.deepEqual(listRepositoryFiles(root), before);
  assert.equal(readRepositoryFile(root, "xpilot-prism.yaml"), manifestBefore);
});
