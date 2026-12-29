import { useTranslation } from "react-i18next"

import { Button } from "@workspace/ui/components/button"

// 첫 화면. 모바일 폭을 기준으로 쓰고 넓은 화면의 차이만 md: 로 덧붙인다.
export function HomePage() {
  const { t } = useTranslation()

  return (
    <section className="mx-auto flex w-full max-w-5xl flex-col gap-4 px-4 py-8 md:px-6 md:py-12">
      <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">
        {t("home.title")}
      </h1>
      <p className="max-w-prose text-muted-foreground">
        {t("home.description")}
      </p>
      <div>
        <Button className="h-11 px-4 md:h-9">{t("home.action")}</Button>
      </div>
    </section>
  )
}
