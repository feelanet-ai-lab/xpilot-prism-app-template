import { resolve } from "node:path"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": resolve(import.meta.dirname, "./src"),
    },
  },
  server: {
    // Prism VM 은 할일마다 다른 포트를 FRONTEND_PORT 로 넘긴다. 없으면 Vite 기본 포트를 쓴다.
    port: Number(process.env.FRONTEND_PORT) || undefined,
  },
})
