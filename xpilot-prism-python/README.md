# xpilot-prism-python

Python 서버를 여러 개 둘 수 있는 [uv](https://docs.astral.sh/uv/) 워크스페이스입니다.

```
apps/   서버 하나 = 폴더 하나
libs/   서버들이 같이 쓰는 코드
```

## 설치

```bash
uv sync --all-packages
```

## 실행

```bash
uv run --package xpilot-prism-python xpilot-prism-python
```

`PORT` 환경 변수로 포트를 바꿉니다(기본 8000).

## 테스트 · 린트

```bash
uv run pytest
uv run ruff check
uv run ruff format
```

## 서버 추가

```bash
uv init --package apps/<서버 이름>
```

- 폴더와 프로젝트 이름은 `kebab-case`, 그 안의 패키지(`src/<패키지>`)는 같은 이름의 `snake_case` 로 둡니다.
- 패키지 이름은 워크스페이스 전체에서 겹치면 안 됩니다. 모든 서버가 하나의 가상 환경에 설치되기 때문입니다.
- `libs/` 의 코드를 쓰려면 그 서버의 `pyproject.toml` 에 의존성과 `[tool.uv.sources]` 를 함께 적습니다(`apps/xpilot-prism-python/pyproject.toml` 참고).
- `uv.lock` 은 워크스페이스에 하나입니다. 모든 서버가 같은 라이브러리는 같은 버전을 씁니다.
