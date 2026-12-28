// 기준 언어. 다른 언어 파일은 이 파일의 모양(Messages)을 따라야 타입 검사를 통과한다.
export const en = {
  app: {
    name: "Xpilot Prism App",
  },
  appHeader: {
    openMenu: "Open menu",
    menuTitle: "Menu",
  },
  switchLanguage: {
    label: "Change language",
  },
  toggleTheme: {
    label: "Toggle theme",
  },
  home: {
    title: "Your app is ready",
    description:
      "Start building from this page. Add screens under pages, and keep every visible text in the locale files.",
    action: "Get started",
  },
}

export type Messages = typeof en
