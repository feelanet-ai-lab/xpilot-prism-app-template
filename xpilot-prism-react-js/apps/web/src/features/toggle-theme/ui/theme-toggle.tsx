import { MoonIcon, SunIcon } from "lucide-react"
import { useTranslation } from "react-i18next"

import { Button } from "@workspace/ui/components/button"

import { useTheme } from "@/shared/lib/theme"

// 밝은 테마와 어두운 테마를 오간다. 지금 테마는 설정값이 아니라 화면에 실제로 걸린 것(html 의 dark 클래스)으로 본다 —
// 설정이 "시스템" 이면 설정값만으로는 지금 어느 쪽인지 알 수 없다.
export function ThemeToggle() {
  const { t } = useTranslation()
  const { setTheme } = useTheme()

  return (
    <Button
      variant="ghost"
      className="size-11 md:size-8"
      aria-label={t("toggleTheme.label")}
      onClick={() =>
        setTheme(
          document.documentElement.classList.contains("dark") ? "light" : "dark"
        )
      }
    >
      <SunIcon className="dark:hidden" />
      <MoonIcon className="hidden dark:block" />
    </Button>
  )
}
