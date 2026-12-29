"use strict";

// create-react-app 골든 테스트: node --test .agents/skills/create-react-app/scripts/tests/create-react-app.test.js
// 임시 레포지토리에 스크립트를 돌려 만든 파일과 xpilot-prism.yaml · vite.config.ts 에 적힌 글자를 확인한다.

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
const FIXTURE = {
  "xpilot-prism.yaml": MANIFEST,
  "xpilot-prism-react-js/package.json": "{}\n",
};

test("경로 / 로 받는 앱 + azurePipelines: 파일 · apps 항목 · Vite 설정", () => {
  const root = createFixtureRepository(FIXTURE);
  const result = runSkillScript(root, "create-react-app", ["web", "--ci", "azurePipelines", "--ingress", "/"]);

  assert.equal(result.status, 0, result.stderr);
  const files = listRepositoryFiles(root);
  for (const expected of ["Dockerfile", "azure-pipelines.yml", "nginx.conf.template", "package.json", "vite.config.ts", "src/app/main.tsx"]) {
    assert.ok(files.includes(`xpilot-prism-react-js/apps/web/${expected}`), expected);
  }
  assert.deepEqual(findUnrenderedFiles(root), []);
  assert.equal(
    readRepositoryFile(root, "xpilot-prism.yaml"),
    [
      "xpilotTenancyId: tenancy",
      "xpilotPrismAppId: app-1",
      "xpilotPrismAppTemplateVersion: 0.0.2",
      "apps:",
      "  - name: web",
      "    directory: xpilot-prism-react-js",
      "    command: pnpm --filter web dev",
      "    ports:",
      "      - name: http",
      "        port: 5173",
      "    ingress:",
      "      - path: /",
      "        port: 5173",
      "",
    ].join("\n"),
  );
  assert.equal(JSON.parse(readRepositoryFile(root, "xpilot-prism-react-js/apps/web/package.json")).name, "web");
  const viteConfig = readRepositoryFile(root, "xpilot-prism-react-js/apps/web/vite.config.ts");
  assert.match(viteConfig, /base: "\/"/);
  assert.match(viteConfig, /port: Number\(process\.env\.PORT\) \|\| undefined/);
  assert.match(viteConfig, /strictPort: true/);
  assert.doesNotMatch(viteConfig, /proxy/);
});

test("경로가 / 가 아니면 base · nginx · 이미지 안의 폴더가 그 경로를 따른다", () => {
  const root = createFixtureRepository(FIXTURE);
  const result = runSkillScript(root, "create-react-app", ["admin", "--ci", "githubActions", "--ingress", "/admin"]);

  assert.equal(result.status, 0, result.stderr);
  assert.match(readRepositoryFile(root, "xpilot-prism-react-js/apps/admin/vite.config.ts"), /base: "\/admin\/"/);
  assert.match(readRepositoryFile(root, "xpilot-prism-react-js/apps/admin/nginx.conf.template"), /location \/admin\/ \{/);
  assert.match(readRepositoryFile(root, "xpilot-prism-react-js/apps/admin/Dockerfile"), /\/usr\/share\/nginx\/html\/admin\n/);
  const files = listRepositoryFiles(root);
  assert.ok(files.includes(".github/workflows/admin.yml"));
  assert.ok(files.includes("xpilot-prism-react-js/apps/admin/ci/action.yml"));
  assert.deepEqual(findUnrenderedFiles(root), []);
});

test("gitlab: 이미 있는 맨 위 include 에 한 줄을 더한다", () => {
  const root = createFixtureRepository({
    ...FIXTURE,
    ".gitlab-ci.yml": 'include:\n  - local: "/xpilot-prism-nest-js/apps/api/.gitlab-ci.yml"\n',
  });
  const result = runSkillScript(root, "create-react-app", ["web", "--ci", "gitlab"]);

  assert.equal(result.status, 0, result.stderr);
  const rootPipeline = readRepositoryFile(root, ".gitlab-ci.yml");
  assert.match(rootPipeline, /^include:\n/);
  assert.match(rootPipeline, /  - local: "\/xpilot-prism-nest-js\/apps\/api\/\.gitlab-ci\.yml"\n/);
  assert.match(rootPipeline, /  - local: "\/xpilot-prism-react-js\/apps\/web\/\.gitlab-ci\.yml"\n/);
  assert.doesNotMatch(readRepositoryFile(root, "xpilot-prism.yaml"), /ingress/);
});

test("거부하면 아무것도 만들지 않는다", () => {
  const root = createFixtureRepository(FIXTURE);
  assert.equal(runSkillScript(root, "create-react-app", ["web", "--ci", "jenkins", "--ingress", "/"]).status, 0);
  const before = listRepositoryFiles(root);
  const manifestBefore = readRepositoryFile(root, "xpilot-prism.yaml");
  const rejected = [
    ["no-ci"],
    ["web", "--ci", "jenkins"],
    ["second", "--ci", "jenkins", "--ingress", "/"],
    ["up", "--ci", "jenkins", "--ingress", "/__upstream"],
    ["Web2", "--ci", "jenkins"],
  ];

  for (const args of rejected) {
    assert.equal(runSkillScript(root, "create-react-app", args).status, 1, `expected a failure: ${args.join(" ")}`);
  }
  assert.deepEqual(listRepositoryFiles(root), before);
  assert.equal(readRepositoryFile(root, "xpilot-prism.yaml"), manifestBefore);
});
