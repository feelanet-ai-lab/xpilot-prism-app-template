#!/usr/bin/env node
"use strict";

// React 앱 스캐폴딩 스크립트.
//   node .agents/skills/create-react-app/scripts/create-react-app.js <app-name> --ci <kind> [--ingress <path>]
// xpilot-prism-react-js/apps/<app-name>/ 에 앱 · Dockerfile · 파이프라인 파일을 만들고,
// xpilot-prism.yaml 의 apps 에 항목을 적는다. pnpm 워크스페이스는 apps/* 를 읽으므로 따로 등록할 곳이 없다.
// 앱을 만들고 apps 에 적는 일을 한 번에 하는 까닭: apps 에 없는 앱은 Prism VM 이 띄우지 않는다.

const { CI_KINDS, scaffoldApp } = require("../../lib/app-scaffold");

const PROJECT_FOLDER = "xpilot-prism-react-js";
// Vite 의 기본 포트.
const PORT = 5173;
const COMMAND = "pnpm --filter __APP__ dev";
const USAGE = [
  "Usage: node create-react-app.js <app-name> --ci <kind> [--ingress <path>]",
  "  <app-name>  lowercase letters, digits and '-', starting with a letter (for example web)",
  `  --ci        required. One of: ${CI_KINDS.join(", ")}`,
  "  --ingress   path the app receives from the domain (for example / or /admin). Internal only when omitted",
].join("\n");

function main() {
  try {
    scaffoldApp({
      scriptDir: __dirname,
      projectFolder: PROJECT_FOLDER,
      port: PORT,
      command: COMMAND,
    });
    console.log(`\nDone. Next (in ${PROJECT_FOLDER}/): pnpm install, then pnpm lint && pnpm typecheck`);
  } catch (error) {
    console.error(`${error.message}\n\n${USAGE}`);
    process.exit(1);
  }
}

main();
