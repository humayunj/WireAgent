FROM node:22-alpine AS base
WORKDIR /app

FROM base AS deps
COPY package*.json ./
RUN npm ci

FROM base AS build
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ENV DATABASE_URL=postgresql://postgres:postgres@localhost:5432/nestjs?schema=public
RUN npx prisma generate
RUN npm run build
RUN npm prune --omit=dev && npm cache clean --force
# Regenerate client after prune (prune can drop generated files under node_modules/.prisma)
RUN npx prisma generate

FROM node:22-alpine AS prod
WORKDIR /app
ENV NODE_ENV=production

RUN apk add --no-cache openssl libc6-compat

COPY --from=build /app/package*.json ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/prisma ./prisma
COPY --from=build /app/prisma.config.ts ./prisma.config.ts
COPY --from=build /app/dist ./dist

EXPOSE 3001
USER node

CMD ["npm", "run", "start:migrate:dev"]
