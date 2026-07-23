# syntax=docker/dockerfile:1
# Cloud Run source builds run on Linux/amd64; use --platform=linux/amd64 locally.
FROM node:22-alpine

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --omit=dev

COPY public ./public
COPY server ./server
COPY server.mjs ./server.mjs

ENV NODE_ENV=production
ENV PORT=8080

EXPOSE 8080

CMD ["node", "server.mjs"]
