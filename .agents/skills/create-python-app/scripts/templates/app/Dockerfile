# __APP__ 서버의 이미지. 빌드 컨텍스트는 앱 폴더가 아니라 프로젝트 폴더(__PROJECT__)다 — 잠금 파일과 공용 코드(libs)가 거기에 있다.
#   docker build --file __PROJECT__/apps/__APP__/Dockerfile --tag <이미지 이름> __PROJECT__
FROM python:3.15-slim
RUN pip install --no-cache-dir uv==0.14.0
WORKDIR /workspace
COPY . .
# 이 서버와 이 서버가 쓰는 것만, 잠금 파일 그대로, 개발 도구 없이 설치한다.
RUN uv sync --locked --no-dev --package __APP__
# xpilot-prism.yaml 에 선언한 포트.
ENV PORT=__PORT__
USER nobody
# 설치된 실행 파일을 직접 실행해야 종료 신호(SIGTERM)가 서버에 닿는다.
CMD ["/workspace/.venv/bin/__APP__"]
