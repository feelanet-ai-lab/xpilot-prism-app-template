import { resolve } from "node:path"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"

// https://vite.dev/config/
export default defineConfig({
  // xpilot-prism.yaml 의 ingress 경로와 같아야 한다. 도메인은 경로를 떼지 않고 그대로 넘긴다.
  base: "__BASE__",
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": resolve(import.meta.dirname, "./src"),
    },
  },
  server: {
    // 포트는 코드에 적지 않고 PORT 로 받는다. Prism VM 은 할일마다 다른 번호를 넘긴다. 없으면 Vite 기본 포트를 쓴다.
    port: Number(process.env.PORT) || undefined,
    // 포트가 차 있을 때 옆 포트로 옮기지 않고 실패한다. 옮기면 Prism VM 이 넘겨줄 포트에 아무도 없게 된다.
    strictPort: true,
  },
})
