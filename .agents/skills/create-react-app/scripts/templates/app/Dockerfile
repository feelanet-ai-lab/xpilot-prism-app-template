# __APP__ 앱의 이미지. 빌드 컨텍스트는 앱 폴더가 아니라 프로젝트 폴더(__PROJECT__)다 — 잠금 파일과 공용 패키지가 거기에 있다.
#   docker build --file __PROJECT__/apps/__APP__/Dockerfile --tag <이미지 이름> __PROJECT__

# 1단계: 설치하고 정적 파일로 빌드한다.
FROM node:24-bookworm-slim AS build
WORKDIR /workspace
RUN npm install --global pnpm@12.21.0
COPY . .
RUN pnpm install --frozen-lockfile
RUN pnpm --filter __APP__ build

# 2단계: 정적 파일을 nginx 로 내보낸다. root 가 아닌 사용자로 도는 이미지다.
FROM nginxinc/nginx-unprivileged:stable-alpine
# xpilot-prism.yaml 에 선언한 포트. nginx 이미지는 시작할 때 templates 의 ${PORT} 를 이 값으로 바꿔 설정 파일을 만든다.
ENV PORT=__PORT__
COPY --from=build /workspace/apps/__APP__/nginx.conf.template /etc/nginx/templates/default.conf.template
# ingress 경로 아래에서 받으므로 파일도 그 경로의 폴더에 둔다.
COPY --from=build /workspace/apps/__APP__/dist /usr/share/nginx/html__BASE_DIR__
