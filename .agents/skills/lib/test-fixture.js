"use strict";

// skill 의 골든 테스트들이 같이 쓰는 준비 함수. 임시 폴더에 가짜 레포지토리를 만들고 그 안에서 스크립트를 돌린다.
// 스크립트가 자기 위치에서 레포지토리 맨 위를 찾으므로, skill 폴더를 실제와 같은 깊이(.agents/skills)로 복사해 둔다.

const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawnSync } = require("child_process");

const SKILLS_DIR = path.resolve(__dirname, "..");

// files: { "<레포지토리 기준 경로>": "<내용>" }. 만든 임시 레포지토리의 경로를 돌려준다.
function createFixtureRepository(files) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "xpilot-prism-skill-"));
  fs.cpSync(SKILLS_DIR, path.join(root, ".agents", "skills"), { recursive: true });
  for (const [relativePath, content] of Object.entries(files)) {
    const target = path.join(root, relativePath);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, content);
  }
  return root;
}

// 임시 레포지토리 안의 skill 스크립트를 돌린다. skillName 이 폴더 이름이자 스크립트 이름이다.
function runSkillScript(root, skillName, args) {
  const script = path.join(root, ".agents", "skills", skillName, "scripts", `${skillName}.js`);
  return spawnSync(process.execPath, [script, ...args], { encoding: "utf8" });
}

// 레포지토리에서 skill 폴더를 뺀 모든 파일의 경로("/" 구분, 정렬).
function listRepositoryFiles(root) {
  return fs
    .readdirSync(root, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => path.relative(root, path.join(entry.parentPath, entry.name)).split(path.sep).join("/"))
    .filter((relativePath) => !relativePath.startsWith(".agents/"))
    .sort();
}

function readRepositoryFile(root, relativePath) {
  return fs.readFileSync(path.join(root, relativePath), "utf8");
}

// 만든 파일에 채우지 않은 자리(__TOKEN__)나 고르는 표시 줄(//@name · #@name)이 남아 있으면 그 경로들을 돌려준다.
// Python 의 __init__ · __name__ 은 소문자라 걸리지 않는다.
function findUnrenderedFiles(root) {
  return listRepositoryFiles(root).filter(
    (relativePath) =>
      /__[A-Z_]+__/.test(relativePath) || /__[A-Z_]+__|^(?:\/\/|#)@[a-z]+ /m.test(readRepositoryFile(root, relativePath)),
  );
}

module.exports = {
  createFixtureRepository,
  findUnrenderedFiles,
  listRepositoryFiles,
  readRepositoryFile,
  runSkillScript,
};
