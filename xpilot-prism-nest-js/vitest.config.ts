import { defineConfig } from "vitest/config";
import tsconfigPaths from "vite-tsconfig-paths";

export default defineConfig({
  // tsconfig.json 의 paths 에 적힌 별칭(@xpilot/prism/...)을 그대로 푼다. 별칭을 여기에 다시 적지 않는다.
  // 데코레이터 설정(experimentalDecorators · emitDecoratorMetadata)도 tsconfig.json 에서 읽힌다. 루트 tsconfig.json 이
  // spec 파일까지 품고 있어야 둘 다 spec 에 적용되므로, 그 파일에 files · include 를 좁혀 적지 않는다.
  plugins: [tsconfigPaths()],
  test: {
    globals: true,
    root: "./",
    // scripts/prism-entities 의 *.test.mts 는 Node 의 테스트 러너로 돌린다. 여기 대상이 아니다.
    include: ["**/*.spec.ts"],
  },
});
