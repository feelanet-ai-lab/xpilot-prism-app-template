#!/usr/bin/env node
"use strict";

// Nest 앱 스캐폴딩 스크립트.
//   node .agents/skills/create-nest-app/scripts/create-nest-app.js <app-name> --ci <kind> [--ingress <path>]
// xpilot-prism-nest-js/apps/<app-name>/ 에 앱 · Dockerfile · 파이프라인 파일을 만들고,
// nest-cli.json 에 프로젝트를 등록하고, xpilot-prism.yaml 의 apps 에 항목을 적는다.
// 앱을 만들고 apps 에 적는 일을 한 번에 하는 까닭: apps 에 없는 앱은 Prism VM 이 띄우지 않는다.

const fs = require("fs");
const path = require("path");
const { CI_KINDS, scaffoldApp } = require("../../lib/app-scaffold");

const PROJECT_FOLDER = "xpilot-prism-nest-js";
// 템플릿의 main.ts 가 PORT 가 없을 때 쓰는 번호와 같다.
const PORT = 3000;
const COMMAND = "pnpm exec nest start __APP__ --watch";
const USAGE = [
  "Usage: node create-nest-app.js <app-name> --ci <kind> [--ingress <path>]",
  "  <app-name>  lowercase letters, digits and '-', starting with a letter (for example api)",
  `  --ci        required. One of: ${CI_KINDS.join(", ")}`,
  "  --ingress   path the app receives from the domain (for example /api). Internal only when omitted",
].join("\n");

// nest-cli.json 의 projects 맨 앞에 항목을 넣기 위한 자리.
const PROJECTS_ANCHOR = /("projects"\s*:\s*\{[ \t]*\r?\n)/;

function nestCliPathOf(repositoryRoot) {
  return path.join(repositoryRoot, PROJECT_FOLDER, "nest-cli.json");
}

// 쓰기 전에 본다. 앱을 다 만든 뒤에 등록할 자리가 없다는 것을 알면 반쯤 만든 앱이 남는다.
function assertNestCliHasProjects(repositoryRoot) {
  const nestCliPath = nestCliPathOf(repositoryRoot);
  if (!fs.existsSync(nestCliPath) || !PROJECTS_ANCHOR.test(fs.readFileSync(nestCliPath, "utf8"))) {
    throw new Error(`Cannot find "projects": { in ${PROJECT_FOLDER}/nest-cli.json.`);
  }
}

// nest-cli.json 은 사람이 고치는 파일이라 JSON 으로 다시 쓰지 않고 항목만 끼워 넣는다(서식 · 줄바꿈 문자가 그대로 남는다).
function registerInNestCli(repositoryRoot, appName) {
  const nestCliPath = nestCliPathOf(repositoryRoot);
  const content = fs.readFileSync(nestCliPath, "utf8");
  const eol = content.includes("\r\n") ? "\r\n" : "\n";
  const entry = [
    `    "${appName}": {`,
    '      "type": "application",',
    `      "root": "apps/${appName}",`,
    '      "entryFile": "main",',
    `      "sourceRoot": "apps/${appName}/src",`,
    '      "compilerOptions": {',
    `        "tsConfigPath": "apps/${appName}/tsconfig.app.json"`,
    "      }",
    "    },",
    "",
  ].join(eol);
  fs.writeFileSync(nestCliPath, content.replace(PROJECTS_ANCHOR, `$1${entry}`));
  console.log(`  ~ ${PROJECT_FOLDER}/nest-cli.json (projects: ${appName})`);
}

function main() {
  try {
    assertNestCliHasProjects(path.resolve(__dirname, "../../../.."));
    const { appName, repositoryRoot } = scaffoldApp({
      scriptDir: __dirname,
      projectFolder: PROJECT_FOLDER,
      port: PORT,
      command: COMMAND,
    });
    registerInNestCli(repositoryRoot, appName);
    console.log(`\nDone. Next (in ${PROJECT_FOLDER}/): pnpm install, then pnpm lint && pnpm typecheck && pnpm test`);
  } catch (error) {
    console.error(`${error.message}\n\n${USAGE}`);
    process.exit(1);
  }
}

main();
