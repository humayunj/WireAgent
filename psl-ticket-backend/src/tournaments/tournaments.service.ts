import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

export type TournamentRow = {
  id: string;
  name: string;
  season: number | null;
};

@Injectable()
export class TournamentsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(): Promise<{ tournaments: TournamentRow[] }> {
    const rows = await this.prisma.tournament.findMany({
      orderBy: { id: 'asc' },
    });
    return {
      tournaments: rows.map((t) => ({
        id: t.id,
        name: t.name,
        season: t.season,
      })),
    };
  }
}
