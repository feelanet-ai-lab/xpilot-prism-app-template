import { MenuIcon } from "lucide-react"
import { useTranslation } from "react-i18next"

import { Button } from "@workspace/ui/components/button"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@workspace/ui/components/sheet"

import { LanguageSwitcher } from "@/features/switch-language"
import { ThemeToggle } from "@/features/toggle-theme"

// 앱 머리. 넓은 화면에서는 설정을 한 줄에 늘어놓고, 모바일에서는 메뉴 단추로 여는 시트에 넣는다.
// 위쪽 여백은 노치가 있는 기기에서 상태 표시줄에 가리지 않게 safe-area 만큼 더한다.
export function AppHeader() {
  const { t } = useTranslation()

  return (
    <header className="sticky top-0 z-40 border-b bg-background/80 pt-[env(safe-area-inset-top)] backdrop-blur">
      <div className="mx-auto flex h-14 w-full max-w-5xl items-center justify-between px-4 md:px-6">
        <span className="font-medium">{t("app.name")}</span>

        <div className="hidden items-center gap-1 md:flex">
          <LanguageSwitcher />
          <ThemeToggle />
        </div>

        <Sheet>
          <SheetTrigger
            render={
              <Button
                variant="ghost"
                className="size-11 md:hidden"
                aria-label={t("appHeader.openMenu")}
              />
            }
          >
            <MenuIcon />
          </SheetTrigger>
          <SheetContent side="right">
            <SheetHeader>
              <SheetTitle>{t("appHeader.menuTitle")}</SheetTitle>
            </SheetHeader>
            <div className="flex flex-col items-start gap-2 px-4">
              <LanguageSwitcher />
              <ThemeToggle />
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </header>
  )
}
