# __APP__ 앱의 이미지. 빌드 컨텍스트는 앱 폴더가 아니라 프로젝트 폴더(__PROJECT__)다 — 잠금 파일과 공용 코드가 거기에 있다.
#   docker build --file __PROJECT__/apps/__APP__/Dockerfile --tag <이미지 이름> __PROJECT__

# 1단계: 설치하고 빌드한다.
FROM node:24-bookworm-slim AS build
WORKDIR /workspace
RUN npm install --global pnpm@12.21.0
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile
COPY . .
RUN pnpm exec nest build __APP__
# 실행 이미지에는 운영 의존성만 넘긴다.
RUN pnpm prune --prod

# 2단계: 실행 이미지.
FROM node:24-bookworm-slim
ENV NODE_ENV=production
# xpilot-prism.yaml 에 선언한 포트.
ENV PORT=__PORT__
WORKDIR /app
COPY --from=build /workspace/package.json ./
COPY --from=build /workspace/node_modules ./node_modules
COPY --from=build /workspace/dist/apps/__APP__ ./dist/apps/__APP__
USER node
# node 를 직접 실행해야 종료 신호(SIGTERM)가 앱에 닿는다.
CMD ["node", "dist/apps/__APP__/main"]
