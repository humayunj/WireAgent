import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { MatchStatus, PrismaClient } from '@prisma/client';
import { LEAGUE_SEED, PLAYOFF_SEED } from './psl2026-seed-data';
import { generateId } from '../src/commons/helper';
import { PRICE_STANDARD, PRICE_VIP } from '../src/commons/prices';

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

const tournament = {
  id: generateId(`trmnt-${new Date().getFullYear()}`),
  name: `HBL PSL ${new Date().getFullYear()} (Season 11)`,
  season: new Date().getFullYear(),
};

async function main(): Promise<void> {
  await prisma.tournament.upsert({
    where: { id: tournament.id },
    create: {
      ...tournament,
    },
    update: {
      name: tournament.name,
      season: 11,
    },
  });

  const leagueRows = LEAGUE_SEED.map((row) => {
    const status = row.status;
    const purchasable = status === MatchStatus.upcoming;
    return {
      id: generateId(`match-${row.matchNumber}`),
      tournamentId: tournament.id,
      matchNumber: row.matchNumber,
      playoffMatchName: null as string | null,
      team1: row.team1,
      team2: row.team2,
      startsAt: new Date(row.startsAt),
      venue: row.venue,
      team1Score: row.team1Score,
      team2Score: row.team2Score,
      result: row.result,
      scorecardUrl: row.scorecardUrl,
      status,
      available: purchasable ? 240 : 0,
      priceStandard: PRICE_STANDARD,
      priceVip: PRICE_VIP,
    };
  });

  const playoffRows = PLAYOFF_SEED.map((p) => ({
    id: p.id,
    tournamentId: tournament.id,
    matchNumber: p.matchNumber,
    playoffMatchName: p.matchName,
    team1: 'TBD',
    team2: 'TBD',
    startsAt: new Date(p.startsAt),
    venue: p.venue,
    team1Score: null as string | null,
    team2Score: null as string | null,
    result: null as string | null,
    scorecardUrl: null as string | null,
    status: MatchStatus.upcoming,
    available: 240,
    priceStandard: PRICE_STANDARD,
    priceVip: PRICE_VIP,
  }));

  const all = [...leagueRows, ...playoffRows];

  for (const match of all) {
    await prisma.match.upsert({
      where: { matchNumber: match.matchNumber },
      update: match,
      create: match,
    });
  }

  console.log(`Seeded tournament ${tournament.id} and ${all.length} matches`);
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
