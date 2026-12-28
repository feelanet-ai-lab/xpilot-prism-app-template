import { defineConfig } from "vitest/config";
import tsconfigPaths from "vite-tsconfig-paths";

export default defineConfig({
  // 별칭과 데코레이터 설정을 tsconfig.json 에서 읽는 것은 vitest.config.ts 와 같다.
  plugins: [tsconfigPaths()],
  test: {
    globals: true,
    root: "./",
    include: ["**/*.e2e-spec.ts"],
  },
});
