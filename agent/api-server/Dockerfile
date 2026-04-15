FROM node:22-alpine AS base
# libc6-compat: fewer musl/glibc edge cases; python3/make/g++: node-gyp for native deps when prebuilds are missing (e.g. some ARM builds)
WORKDIR /app

FROM base AS deps
COPY package*.json ./
RUN npm ci --no-audit --no-fund

FROM base AS build
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

FROM node:22-alpine AS prod
WORKDIR /app
ENV NODE_ENV=production
RUN apk add --no-cache libc6-compat
COPY package*.json ./
COPY --from=deps /app/node_modules ./node_modules
RUN npm prune --omit=dev
COPY --from=build /app/dist ./dist

EXPOSE 3000

CMD ["node", "dist/main.js"]
