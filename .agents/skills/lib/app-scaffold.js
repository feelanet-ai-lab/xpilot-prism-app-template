"use strict";

// 앱 추가 skill 셋(create-nest-app · create-react-app · create-python-app)이 같이 쓰는 스캐폴딩 함수.
// 템플릿 폴더를 찍어 내는 collectRenderedFiles 는 create-nest-resource 도 쓴다.
// 세 skill 은 프로젝트 폴더 · 기본 포트 · 실행 명령 · 템플릿만 다르고 하는 일이 같다:
//   인자 검사 → 겹침 검사 → 앱 폴더(앱 · Dockerfile · 파이프라인) 만들기 → xpilot-prism.yaml 의 apps 에 적기
// 검사를 모두 끝낸 뒤에 쓰기 시작한다. 검사에서 걸리면 아무것도 만들지 않는다.
// 템플릿은 skill 마다 자기 scripts/templates/ 에 있다. 여기에는 코드만 둔다.

const fs = require("fs");
const path = require("path");

const MANIFEST_FILE = "xpilot-prism.yaml";
const GITLAB_ROOT_FILE = ".gitlab-ci.yml";
const CI_KINDS = ["githubActions", "azurePipelines", "jenkins", "gitlab"];

// 앱 이름은 폴더 이름 · 환경변수 이름 · 이미지 이름에 쓰인다. 영문 소문자로 시작하고 소문자 · 숫자 · '-' 만 쓴다.
const APP_NAME_PATTERN = /^[a-z][a-z0-9-]*$/;
// 외부 수신 경로. '/' 하나이거나, '/' 로 시작하는 조각들이다. 끝의 '/' 와 빈 조각('//')은 받지 않는다.
const INGRESS_PATH_PATTERN = /^\/$|^(\/[A-Za-z0-9._~-]+)+$/;
// xpilot-prism-proxy 가 내부용으로 쓰는 접두사.
const RESERVED_PATH_PREFIX = "/__upstream";

// 템플릿의 "//@ingress " · "#@ingress " 로 시작하는 줄은 외부 수신 앱에만 있는 줄이다.
const MARKED_LINE = /^(?:\/\/|#)@([a-z]+) (.*\r?\n)/gm;
const TOKEN = /__([A-Z_]+)__/g;

// 인자를 { appName, ingressPath, ciKind } 로 읽는다. 잘못된 인자는 오류다.
function parseArguments(argv) {
  const [appName, ...rest] = argv;
  if (!appName || appName.startsWith("-")) {
    throw new Error("The app name is missing.");
  }
  const options = { "--ingress": null, "--ci": null };
  for (let index = 0; index < rest.length; index += 2) {
    const name = rest[index];
    const value = rest[index + 1];
    if (!Object.hasOwn(options, name) || value === undefined) {
      throw new Error(`Unknown argument or missing value: "${name}".`);
    }
    options[name] = value;
  }
  return {
    appName,
    ingressPath: options["--ingress"],
    ciKind: options["--ci"],
  };
}

function assertValidArguments({ appName, ingressPath, ciKind }) {
  if (!APP_NAME_PATTERN.test(appName)) {
    throw new Error(
      `Invalid app name "${appName}". Start with a lowercase letter and use lowercase letters, digits and "-" only.`,
    );
  }
  if (!CI_KINDS.includes(ciKind)) {
    throw new Error(
      `--ci is required. Use one of: ${CI_KINDS.join(", ")}. Nothing was created.`,
    );
  }
  if (ingressPath === null) {
    return;
  }
  if (!INGRESS_PATH_PATTERN.test(ingressPath)) {
    throw new Error(
      `Invalid ingress path "${ingressPath}". Start with "/" and do not end with "/" (for example /api).`,
    );
  }
  if (ingressPath.startsWith(RESERVED_PATH_PREFIX)) {
    throw new Error(
      `The ingress path cannot start with ${RESERVED_PATH_PREFIX}. Xpilot Prism uses it.`,
    );
  }
}

// xpilot-prism.yaml 에 이미 적힌 앱 이름들. apps 목록의 항목은 "  - name:" 으로 시작한다.
function readDeclaredAppNames(manifest) {
  return [...manifest.matchAll(/^  - name:\s*["']?([^"'\s#]+)/gm)].map(
    (match) => match[1],
  );
}

// xpilot-prism.yaml 에 이미 적힌 외부 수신 경로들.
function readDeclaredIngressPaths(manifest) {
  return [...manifest.matchAll(/^\s+- path:\s*["']?([^"'\s#]+)/gm)].map(
    (match) => match[1],
  );
}

function detectEol(text) {
  return text.includes("\r\n") ? "\r\n" : "\n";
}

// apps 에 적을 항목의 줄들. 모양은 VM 과 배포가 같이 읽는 선언 그대로다.
function buildAppEntryLines({ appName, projectFolder, command, port, ingressPath }) {
  const lines = [
    `  - name: ${appName}`,
    `    directory: ${projectFolder}`,
    `    command: ${command}`,
    "    ports:",
    "      - name: http",
    `        port: ${port}`,
  ];
  if (ingressPath !== null) {
    lines.push("    ingress:", `      - path: ${ingressPath}`, `        port: ${port}`);
  }
  return lines;
}

// apps 목록 끝에 항목을 더한 xpilot-prism.yaml 의 글자를 돌려준다.
// ponytail: YAML 을 풀지 않고 글자로 끼워 넣는다. apps 를 블록 목록("apps:" 다음 줄부터 "  - name:")이나 "apps: []" 로 적은
//   파일만 다룬다. 한 줄 흐름 모양(apps: [{...}])이면 자리를 찾지 못해 오류로 끝난다. 그런 파일이 나오면 YAML 파서를 들인다.
function appendAppToManifest(manifest, entryLines) {
  const eol = detectEol(manifest);
  const entry = entryLines.join(eol);
  const lines = manifest.split(/\r?\n/);
  const appsIndex = lines.findIndex((line) => /^apps:/.test(line));
  if (appsIndex === -1) {
    return `${manifest.replace(/(\r?\n)*$/, "")}${eol}apps:${eol}${entry}${eol}`;
  }
  if (/^apps:\s*\[\s*\]\s*$/.test(lines[appsIndex])) {
    lines[appsIndex] = `apps:${eol}${entry}`;
    return lines.join(eol);
  }
  if (!/^apps:\s*$/.test(lines[appsIndex])) {
    throw new Error(
      `Cannot add the app to ${MANIFEST_FILE}: write "apps" as a block list ("apps:" followed by "  - name: ..." lines).`,
    );
  }
  // apps 블록은 다음 최상위 키(들여쓰기 없는 줄) 앞까지다. 그 안의 마지막 내용 줄 뒤에 넣는다.
  let lastContentIndex = appsIndex;
  for (let index = appsIndex + 1; index < lines.length; index += 1) {
    if (/^\S/.test(lines[index]) && !lines[index].startsWith("#")) {
      break;
    }
    if (lines[index].trim() !== "") {
      lastContentIndex = index;
    }
  }
  lines.splice(lastContentIndex + 1, 0, entry);
  return lines.join(eol);
}

// 맨 위 .gitlab-ci.yml 에 앱의 파이프라인 파일을 include 한 글자를 돌려준다. 파일이 없으면(null) 새로 만든다.
// GitLab 은 맨 위 파일 하나만 읽으므로 앱 폴더의 파일을 여기서 가리켜야 돈다.
function includeInGitlabRoot(rootFile, includePath) {
  const item = `  - local: "${includePath}"`;
  if (rootFile === null) {
    return `include:\n${item}\n`;
  }
  const eol = detectEol(rootFile);
  if (/^include:\s*$/m.test(rootFile)) {
    return rootFile.replace(/^include:\s*$/m, `include:${eol}${item}`);
  }
  if (/^include:/m.test(rootFile)) {
    throw new Error(
      `Cannot add the pipeline to ${GITLAB_ROOT_FILE}: write "include" as a block list ("include:" followed by "  - local: ..." lines).`,
    );
  }
  return `${rootFile.replace(/(\r?\n)*$/, "")}${eol}${eol}include:${eol}${item}${eol}`;
}

function renderText(text, variables, flags) {
  return text
    .replace(MARKED_LINE, (match, flag, line) => (flags[flag] ? line : ""))
    .replace(TOKEN, (match, key) =>
      Object.hasOwn(variables, key) ? variables[key] : match,
    );
}

// 템플릿 폴더의 파일들이 놓일 자리와 내용을 모은다. 파일 이름 · 폴더 이름의 __TOKEN__ 도 바꾼다. 쓰지는 않는다.
function collectRenderedFiles(templateDir, targetDir, variables, flags) {
  const files = [];
  for (const entry of fs.readdirSync(templateDir, { withFileTypes: true })) {
    const sourcePath = path.join(templateDir, entry.name);
    const targetPath = path.join(targetDir, renderText(entry.name, variables, flags));
    if (entry.isDirectory()) {
      files.push(...collectRenderedFiles(sourcePath, targetPath, variables, flags));
    } else {
      files.push({
        path: targetPath,
        content: renderText(fs.readFileSync(sourcePath, "utf8"), variables, flags),
      });
    }
  }
  return files;
}

// 템플릿이 쓰는 값들. 외부 수신 경로에서 프레임워크가 쓰는 모양(접두사 · base)을 함께 만든다.
function buildTemplateVariables({ appName, projectFolder, port, ingressPath }) {
  const pathWithoutRoot = ingressPath === null || ingressPath === "/" ? "" : ingressPath;
  return {
    APP: appName,
    APP_SNAKE: appName.replaceAll("-", "_"),
    PROJECT: projectFolder,
    PORT: String(port),
    // Nest 의 전역 접두사: "/api" → "api". 경로가 "/" 이거나 내부 전용이면 빈 값이다.
    PREFIX: pathWithoutRoot.slice(1),
    // Vite 의 base: "/admin" → "/admin/". 경로가 "/" 이거나 내부 전용이면 "/" 다.
    BASE: `${pathWithoutRoot}/`,
    // 정적 파일을 놓을 하위 폴더: "/admin" → "/admin". 경로가 "/" 이거나 내부 전용이면 빈 값이다.
    BASE_DIR: pathWithoutRoot,
  };
}

// 앱 하나를 만든다. 만든 것을 { appName, repositoryRoot, projectDir, appDir } 로 돌려준다.
//   scriptDir     : 부르는 스크립트의 __dirname (<레포지토리>/.agents/skills/<skill>/scripts)
//   projectFolder : 앱이 들어갈 프로젝트 폴더 (예: xpilot-prism-nest-js)
//   port          : apps 에 적을 포트 번호
//   command       : apps 에 적을 실행 명령. __APP__ 은 앱 이름으로 바뀐다
function scaffoldApp({ scriptDir, projectFolder, port, command }) {
  const input = parseArguments(process.argv.slice(2));
  assertValidArguments(input);
  const { appName, ingressPath, ciKind } = input;

  const repositoryRoot = path.resolve(scriptDir, "../../../..");
  const projectDir = path.join(repositoryRoot, projectFolder);
  const appDir = path.join(projectDir, "apps", appName);
  const manifestPath = path.join(repositoryRoot, MANIFEST_FILE);
  const gitlabRootPath = path.join(repositoryRoot, GITLAB_ROOT_FILE);
  const ciTemplateDir = path.join(scriptDir, "templates", "ci", ciKind);

  if (!fs.existsSync(projectDir)) {
    throw new Error(`Project folder not found: ${projectFolder}`);
  }
  if (!fs.existsSync(manifestPath)) {
    throw new Error(`${MANIFEST_FILE} not found at the repository root.`);
  }
  if (fs.existsSync(appDir)) {
    throw new Error(`App folder already exists: ${projectFolder}/apps/${appName}`);
  }
  const manifest = fs.readFileSync(manifestPath, "utf8");
  if (readDeclaredAppNames(manifest).includes(appName)) {
    throw new Error(`${MANIFEST_FILE} already has an app named "${appName}".`);
  }
  if (ingressPath !== null && readDeclaredIngressPaths(manifest).includes(ingressPath)) {
    throw new Error(`${MANIFEST_FILE} already has the ingress path "${ingressPath}".`);
  }

  const variables = buildTemplateVariables({ appName, projectFolder, port, ingressPath });
  const flags = { ingress: ingressPath !== null, prefix: variables.PREFIX !== "" };
  const files = [
    ...collectRenderedFiles(path.join(scriptDir, "templates", "app"), appDir, variables, flags),
    ...collectRenderedFiles(path.join(ciTemplateDir, "app"), appDir, variables, flags),
  ];
  // 레포지토리 맨 위에 두어야 하는 파일(GitHub Actions 의 워크플로)은 종류의 root 폴더에 있다.
  const rootTemplateDir = path.join(ciTemplateDir, "root");
  if (fs.existsSync(rootTemplateDir)) {
    files.push(...collectRenderedFiles(rootTemplateDir, repositoryRoot, variables, flags));
  }
  if (ciKind === "gitlab") {
    const rootFile = fs.existsSync(gitlabRootPath) ? fs.readFileSync(gitlabRootPath, "utf8") : null;
    files.push({
      path: gitlabRootPath,
      content: includeInGitlabRoot(rootFile, `/${projectFolder}/apps/${appName}/${GITLAB_ROOT_FILE}`),
      overwrite: true,
    });
  }
  const existing = files.find((file) => !file.overwrite && fs.existsSync(file.path));
  if (existing) {
    throw new Error(`File already exists: ${path.relative(repositoryRoot, existing.path)}`);
  }
  const nextManifest = appendAppToManifest(
    manifest,
    buildAppEntryLines({
      appName,
      projectFolder,
      command: command.replaceAll("__APP__", appName),
      port,
      ingressPath,
    }),
  );

  // 여기부터 쓴다. 위의 검사는 모두 끝났다.
  for (const file of files) {
    fs.mkdirSync(path.dirname(file.path), { recursive: true });
    fs.writeFileSync(file.path, file.content);
    console.log(`  + ${path.relative(repositoryRoot, file.path).split(path.sep).join("/")}`);
  }
  fs.writeFileSync(manifestPath, nextManifest);
  console.log(`  ~ ${MANIFEST_FILE} (apps: ${appName})`);

  return { appName, repositoryRoot, projectDir, appDir };
}

module.exports = {
  CI_KINDS,
  appendAppToManifest,
  collectRenderedFiles,
  includeInGitlabRoot,
  scaffoldApp,
};
