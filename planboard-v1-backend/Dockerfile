FROM node:22-alpine AS builder
RUN corepack enable && corepack prepare pnpm@9.15.0 --activate

WORKDIR /app

COPY package.json pnpm-lock.yaml* pnpm-workspace.yaml* .npmrc* ./
RUN pnpm install --frozen-lockfile

COPY . .
RUN pnpm run build


FROM node:22-alpine AS runner
RUN corepack enable && corepack prepare pnpm@9.15.0 --activate

WORKDIR /app

RUN addgroup -S -g 1001 appgroup \
    && adduser -S -u 1001 -G appgroup appuser

COPY package.json pnpm-lock.yaml* pnpm-workspace.yaml* .npmrc* ./
RUN pnpm install --prod --frozen-lockfile

COPY --from=builder /app/dist ./dist

RUN chown -R appuser:appgroup /app

USER appuser
EXPOSE 7153
ENV NODE_ENV=production

CMD ["node", "dist/main"]
