# ---- deps ----
FROM node:20-alpine AS deps
WORKDIR /app
RUN apk add --no-cache libc6-compat
COPY package.json package-lock.json ./
RUN npm ci

# ---- build ----
FROM node:20-alpine AS builder
WORKDIR /app
RUN apk add --no-cache libc6-compat

COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Server-side / rewrite target inside Docker network
ARG API_BASE_URL=http://backend:5050
ARG NEXT_PUBLIC_PANEL_URL=https://academylimoo.ir/panel/exams
ARG NEXT_PUBLIC_PANEL_LOGIN_URL=https://academylimoo.ir/panel/login
ARG NEXT_PUBLIC_EXAM_LOCAL_AUTOSAVE_MS=800
ARG NEXT_PUBLIC_EXAM_SERVER_AUTOSAVE_MS=60000
ARG NEXT_PUBLIC_EXAM_SESSION_SYNC_MS=60000

ENV API_BASE_URL=$API_BASE_URL
ENV NEXT_PUBLIC_PANEL_URL=$NEXT_PUBLIC_PANEL_URL
ENV NEXT_PUBLIC_PANEL_LOGIN_URL=$NEXT_PUBLIC_PANEL_LOGIN_URL
ENV NEXT_PUBLIC_EXAM_LOCAL_AUTOSAVE_MS=$NEXT_PUBLIC_EXAM_LOCAL_AUTOSAVE_MS
ENV NEXT_PUBLIC_EXAM_SERVER_AUTOSAVE_MS=$NEXT_PUBLIC_EXAM_SERVER_AUTOSAVE_MS
ENV NEXT_PUBLIC_EXAM_SESSION_SYNC_MS=$NEXT_PUBLIC_EXAM_SESSION_SYNC_MS
ENV NEXT_TELEMETRY_DISABLED=1
ENV NODE_ENV=production

RUN npm run build

# ---- runner ----
FROM node:20-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

RUN addgroup --system --gid 1001 nodejs \
  && adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs

EXPOSE 3000

CMD ["node", "server.js"]
