import fsd from "@feature-sliced/steiger-plugin"
import { defineConfig } from "steiger"

// Feature-Sliced Design 규칙 검사(`pnpm lint` 에 들어 있다). 계층을 거슬러 import 하거나 슬라이스의 index.ts 를 건너뛰면 걸린다.
export default defineConfig([
  ...fsd.configs.recommended,
  {
    // 슬라이스를 한 곳에서만 쓰면 합치라는 규칙이다. 시작 템플릿은 화면이 하나뿐이라 모든 슬라이스가 여기에 걸린다.
    rules: { "fsd/insignificant-slice": "off" },
  },
])
