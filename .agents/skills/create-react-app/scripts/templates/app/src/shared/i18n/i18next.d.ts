import "i18next"

import type { Messages } from "./locales/en.ts"

// t("...") 의 키를 언어 파일에서 읽어 검사한다. 없는 키를 쓰면 타입 검사에서 걸린다.
declare module "i18next" {
  interface CustomTypeOptions {
    resources: { translation: Messages }
  }
}
