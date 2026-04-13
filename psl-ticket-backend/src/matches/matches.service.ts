import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

export type Match = {
  id: string;
  teams: string;
  date: string;
  venue: string | null;
  available: number;
  prices: { standard: number; vip: number };
};

@Injectable()
export class MatchesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(): Promise<{ matches: Match[] }> {
    const matches = await this.prisma.match.findMany({
      orderBy: { startsAt: 'asc' },
    });
    return { matches: matches.map((m) => this.matchResponse(m)) };
  }

  async findOne(id: string): Promise<Match> {
    const match = await this.prisma.match.findUnique({ where: { id } });
    if (!match) {
      throw new NotFoundException(`Match ${id} not found`);
    }
    return this.matchResponse(match);
  }

  private matchResponse(m: {
    id: string;
    teams: string;
    startsAt: Date;
    venue: string | null;
    available: number;
    priceStandard: Prisma.Decimal;
    priceVip: Prisma.Decimal;
  }): Match {
    return {
      id: m.id,
      teams: m.teams,
      date: m.startsAt.toISOString().slice(0, 10),
      venue: m.venue,
      available: m.available,
      prices: {
        standard: Number(m.priceStandard),
        vip: Number(m.priceVip),
      },
    };
  }
}
