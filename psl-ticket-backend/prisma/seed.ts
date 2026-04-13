import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/client';
import 'dotenv/config';

const connectionString = process.env.DATABASE_URL?.trim();
if (!connectionString) {
  throw new Error(
    'DATABASE_URL is not set. Add it to .env (see .env.example).',
  );
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({
    connectionString: connectionString,
  }),
});

async function main(): Promise<void> {
  const matches = [
    {
      id: 'm1',
      teams: 'LQ vs KK',
      startsAt: new Date('2026-04-14T19:00:00.000Z'),
      venue: 'National Stadium, Karachi',
      available: 240,
      priceStandard: 500,
      priceVip: 900,
    },
    {
      id: 'm2',
      teams: 'IU vs PZ',
      startsAt: new Date('2026-05-12T15:30:00.000Z'),
      venue: 'Rawalpindi Cricket Stadium',
      available: 180,
      priceStandard: 450,
      priceVip: 850,
    },
    {
      id: 'm3',
      teams: 'MS vs QG',
      startsAt: new Date('2026-05-15T18:00:00.000Z'),
      venue: 'Multan Cricket Stadium',
      available: 200,
      priceStandard: 480,
      priceVip: 880,
    },
  ];

  for (const match of matches) {
    await prisma.match.upsert({
      where: { id: match.id },
      update: match,
      create: match,
    });
  }

  console.log('Seeded matches');
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
