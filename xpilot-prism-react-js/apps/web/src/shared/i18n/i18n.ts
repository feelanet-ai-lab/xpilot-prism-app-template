import i18n from "i18next"
import LanguageDetector from "i18next-browser-languagedetector"
import { initReactI18next } from "react-i18next"

import { en } from "./locales/en.ts"
import { ko } from "./locales/ko.ts"

// 지원 언어. 언어를 더하려면 locales 에 파일을 만들고 아래 세 곳(목록 · 이름 · resources)에 더한다.
export const SUPPORTED_LANGUAGES = ["ko", "en"] as const

// 언어 고르기에 보이는 이름. 그 언어로 적는다.
export const LANGUAGE_NAMES: Record<string, string> = {
  ko: "한국어",
  en: "English",
}

// html 의 lang · dir 을 지금 언어에 맞춘다. 화면 낭독기와 브라우저 번역, 글 방향이 이 값을 본다.
function applyDocumentLanguage(language: string) {
  document.documentElement.lang = language
  document.documentElement.dir = i18n.dir(language)
}

i18n.on("languageChanged", applyDocumentLanguage)

// 처음 언어는 전에 고른 것(localStorage) → 브라우저 언어 순으로 정하고, 지원하지 않는 언어면 영어다.
// 번역은 묶음에 함께 들어 있어 초기화가 바로 끝난다 — 화면이 번역 없이 먼저 그려지는 일이 없다.
void i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      en: { translation: en },
      ko: { translation: ko },
    },
    supportedLngs: SUPPORTED_LANGUAGES,
    fallbackLng: "en",
    // React 가 값을 이미 이스케이프한다.
    interpolation: { escapeValue: false },
  })
