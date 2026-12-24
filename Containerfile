# syntax=docker/dockerfile:1

FROM docker.io/library/node:22-alpine AS builder

WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

COPY index.html tsconfig.json vite.config.ts eslint.config.js ./
COPY src ./src
RUN npm run build

FROM docker.io/joseluisq/static-web-server:3.0.0-beta.6

COPY sws.toml /etc/sws.toml
COPY --from=builder /app/dist /public

USER 65532:65532
EXPOSE 8080
CMD ["--config-file", "/etc/sws.toml"]
