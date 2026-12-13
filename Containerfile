# syntax=docker/dockerfile:1

FROM docker.io/library/node:22-alpine AS builder

WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

COPY index.html tsconfig.json vite.config.ts eslint.config.js ./
COPY src ./src
RUN npm run build

FROM docker.io/library/caddy:2-alpine

COPY Caddyfile.spa /etc/caddy/Caddyfile
COPY --from=builder /app/dist /srv

EXPOSE 80
