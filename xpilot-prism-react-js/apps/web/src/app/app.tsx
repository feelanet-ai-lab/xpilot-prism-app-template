import { useTranslation } from "react-i18next"

import { DirectionProvider } from "@workspace/ui/components/direction"
import { TooltipProvider } from "@workspace/ui/components/tooltip"

import { HomePage } from "@/pages/home"
import { AppHeader } from "@/widgets/app-header"
import { ThemeProvider } from "@/shared/lib/theme"

// 앱의 뿌리 — 앱 전체에 걸리는 provider 와 화면의 뼈대를 둔다. 새 provider(라우터 · 서버 상태 등)도 여기에 더하고,
// 화면이 둘 이상이 되면 여기에 라우터를 두어 pages 의 화면을 경로에 잇는다.
//  - 글 방향은 지금 언어에서 읽어 넘긴다. 오른쪽에서 왼쪽으로 쓰는 언어를 더하면 팝업 · 메뉴가 함께 뒤집힌다.
//  - 높이는 svh 로 잡는다. 모바일 브라우저의 주소창이 접히고 펴질 때 vh 는 내용이 잘린다.
export function App() {
  const { i18n } = useTranslation()

  return (
    <ThemeProvider>
      <DirectionProvider direction={i18n.dir()}>
        <TooltipProvider>
          <div className="flex min-h-svh flex-col">
            <AppHeader />
            <main className="flex-1 pb-[env(safe-area-inset-bottom)]">
              <HomePage />
            </main>
          </div>
        </TooltipProvider>
      </DirectionProvider>
    </ThemeProvider>
  )
}
