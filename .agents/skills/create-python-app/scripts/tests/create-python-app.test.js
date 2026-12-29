"use strict";

// create-python-app 골든 테스트: node --test .agents/skills/create-python-app/scripts/tests/create-python-app.test.js
// 임시 레포지토리에 스크립트를 돌려 만든 파일 목록과 xpilot-prism.yaml 에 적힌 글자를 확인한다.

const assert = require("node:assert/strict");
const { test } = require("node:test");
const {
  createFixtureRepository,
  findUnrenderedFiles,
  listRepositoryFiles,
  readRepositoryFile,
  runSkillScript,
} = require("../../../lib/test-fixture");

// apps 뒤에 다른 키가 있어도 apps 블록 안에 적히는지 함께 본다.
const MANIFEST = [
  "xpilotTenancyId: tenancy",
  "xpilotPrismAppId: app-1",
  "apps:",
  "  - name: api",
  "    directory: xpilot-prism-nest-js",
  "    command: pnpm exec nest start api --watch",
  "    ports:",
  "      - name: http",
  "        port: 3000",
  "xpilotPrismAppTemplateVersion: 0.0.2",
  "",
].join("\n");
const FIXTURE = {
  "xpilot-prism.yaml": MANIFEST,
  "xpilot-prism-python/pyproject.toml": "[tool.uv.workspace]\n",
};

test("외부 수신 앱 + jenkins: 파일 · apps 항목 · 패키지 이름", () => {
  const root = createFixtureRepository(FIXTURE);
  const result = runSkillScript(root, "create-python-app", ["report-worker", "--ci", "jenkins", "--ingress", "/reports"]);

  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(listRepositoryFiles(root), [
    "xpilot-prism-python/apps/report-worker/Dockerfile",
    "xpilot-prism-python/apps/report-worker/Jenkinsfile",
    "xpilot-prism-python/apps/report-worker/pyproject.toml",
    "xpilot-prism-python/apps/report-worker/src/report_worker/__init__.py",
    "xpilot-prism-python/apps/report-worker/src/report_worker/hello.py",
    "xpilot-prism-python/apps/report-worker/src/report_worker/main.py",
    "xpilot-prism-python/apps/report-worker/tests/test_main.py",
    "xpilot-prism-python/pyproject.toml",
    "xpilot-prism.yaml",
  ]);
  assert.deepEqual(findUnrenderedFiles(root), []);
  assert.equal(
    readRepositoryFile(root, "xpilot-prism.yaml"),
    [
      "xpilotTenancyId: tenancy",
      "xpilotPrismAppId: app-1",
      "apps:",
      "  - name: api",
      "    directory: xpilot-prism-nest-js",
      "    command: pnpm exec nest start api --watch",
      "    ports:",
      "      - name: http",
      "        port: 3000",
      "  - name: report-worker",
      "    directory: xpilot-prism-python",
      "    command: uv run --package report-worker report-worker",
      "    ports:",
      "      - name: http",
      "        port: 8000",
      "    ingress:",
      "      - path: /reports",
      "        port: 8000",
      "xpilotPrismAppTemplateVersion: 0.0.2",
      "",
    ].join("\n"),
  );
  const pyproject = readRepositoryFile(root, "xpilot-prism-python/apps/report-worker/pyproject.toml");
  assert.match(pyproject, /name = "report-worker"/);
  assert.match(pyproject, /report_worker/);
  assert.match(readRepositoryFile(root, "xpilot-prism-python/apps/report-worker/src/report_worker/main.py"), /PORT/);
});

test("파이프라인 종류마다 알맞은 파일이 생긴다", () => {
  const root = createFixtureRepository(FIXTURE);
  assert.equal(runSkillScript(root, "create-python-app", ["a", "--ci", "githubActions"]).status, 0);
  assert.equal(runSkillScript(root, "create-python-app", ["b", "--ci", "azurePipelines"]).status, 0);
  assert.equal(runSkillScript(root, "create-python-app", ["c", "--ci", "gitlab"]).status, 0);

  const files = listRepositoryFiles(root);
  for (const expected of [
    ".github/workflows/a.yml",
    "xpilot-prism-python/apps/a/ci/action.yml",
    "xpilot-prism-python/apps/b/azure-pipelines.yml",
    "xpilot-prism-python/apps/c/.gitlab-ci.yml",
    ".gitlab-ci.yml",
  ]) {
    assert.ok(files.includes(expected), expected);
  }
  assert.deepEqual(findUnrenderedFiles(root), []);
});

test("거부하면 아무것도 만들지 않는다", () => {
  const root = createFixtureRepository(FIXTURE);
  const before = listRepositoryFiles(root);
  const rejected = [
    ["no-ci"],
    // 이름은 다른 프로젝트 폴더의 앱과도 겹치면 안 된다.
    ["api", "--ci", "jenkins"],
    ["up", "--ci", "jenkins", "--ingress", "/__upstream/x"],
    ["under_score", "--ci", "jenkins"],
  ];

  for (const args of rejected) {
    assert.equal(runSkillScript(root, "create-python-app", args).status, 1, `expected a failure: ${args.join(" ")}`);
  }
  assert.deepEqual(listRepositoryFiles(root), before);
  assert.equal(readRepositoryFile(root, "xpilot-prism.yaml"), MANIFEST);
});
