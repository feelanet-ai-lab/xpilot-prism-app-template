# Xpilot Prism App

이 레포지토리의 구조 · 앱 목록(`xpilot-prism.yaml`) · skill 표는 [CLAUDE.md](CLAUDE.md) 에 있습니다. 작업을 시작하기 전에 읽으세요.

요청이 [CLAUDE.md](CLAUDE.md) 의 skill 표에 있는 트리거에 해당하면 그 skill 문서(`.agents/skills/<이름>/SKILL.md`)를 읽고 그대로 따릅니다.

코드는 단순하게 씁니다. 한 곳에서만 쓰는 헬퍼 · 유틸 함수와 type 을 만들지 않고, 프레임워크 문서가 정한 층만 씁니다([CLAUDE.md](CLAUDE.md) 의 "코드는 단순하게, 층을 지켜서 쓴다").

로그인은 앱 안에 만들지 않습니다(로그인 화면 · 비밀번호 저장 · 토큰 발급). Xpilot Realm 으로 보내는 `add-realm-login` skill 을 씁니다. 사용자 · 그룹의 조회와 관리도 앱에 테이블을 만들지 않고 `manage-realm-users` skill 을 씁니다.
