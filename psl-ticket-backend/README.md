# PSL Ticket Backend

NestJS + Prisma + PostgreSQL API for match discovery and paid ticket purchases.

## Requirements

- Node.js 22+
- Docker (for Postgres) or any PostgreSQL 16 instance

## Database

1. Copy environment:

   ```bash
   cp .env.example .env
   ```

2. Start Postgres:

   ```bash
   docker-compose up -d
   ```

3. Apply schema and seed mock data

   ```bash
   npx prisma migrate deploy
   npm run db:seed
   ```

## Run

```bash
npm install
npm run start:dev
```
