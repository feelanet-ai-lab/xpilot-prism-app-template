import { LanguagesIcon } from "lucide-react"
import { useTranslation } from "react-i18next"

import { Button } from "@workspace/ui/components/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu"

import { LANGUAGE_NAMES, SUPPORTED_LANGUAGES } from "@/shared/i18n"

// 언어를 고른다. 고른 언어는 i18n 이 브라우저에 기억해 다음 방문에도 쓴다.
// 언어 이름은 번역하지 않고 그 언어로 적는다 — 지금 언어를 읽지 못하는 사람도 자기 언어를 찾을 수 있어야 한다.
export function LanguageSwitcher() {
  const { t, i18n } = useTranslation()

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            className="h-11 md:h-8"
            aria-label={t("switchLanguage.label")}
          />
        }
      >
        <LanguagesIcon />
        {LANGUAGE_NAMES[i18n.resolvedLanguage ?? "en"]}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuRadioGroup
          value={i18n.resolvedLanguage}
          onValueChange={(language) => void i18n.changeLanguage(language)}
        >
          {SUPPORTED_LANGUAGES.map((language) => (
            <DropdownMenuRadioItem key={language} value={language}>
              {LANGUAGE_NAMES[language]}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
