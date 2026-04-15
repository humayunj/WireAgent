import { Injectable, NotFoundException } from '@nestjs/common';
import { MatchStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import {
  MatchesListResponseDto,
  MatchResponseDto,
} from './dto/match-response.dto';

@Injectable()
export class MatchesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(
    offset: number,
    limit: number,
  ): Promise<MatchesListResponseDto> {
    const matches = await this.prisma.match.findMany({
      skip: offset,
      take: limit,
      include: { tournament: { select: { name: true } } },
      orderBy: { startsAt: 'asc' },
    });

    const matchesCount = await this.prisma.match.count({
      where: {},
    });
    return {
      matches: matches.map((match) => this.toMatchResponse(match)),
      total: matchesCount,
    };
  }

  async findOne(id: string): Promise<MatchResponseDto> {
    const match = await this.prisma.match.findUnique({
      include: { tournament: { select: { name: true } } },
      where: { id },
    });

    if (!match) {
      throw new NotFoundException(`Match ${id} not found`);
    }

    return this.toMatchResponse(match);
  }

  private readonly toMatchResponse = (
    match: Prisma.MatchGetPayload<{
      include: { tournament: { select: { name: true } } };
    }>,
  ): MatchResponseDto => ({
    id: match.id,
    tournament: match.tournament.name,
    matchNumber: match.matchNumber,
    playoffMatchName: match.playoffMatchName,
    team1: match.team1,
    team2: match.team2,
    startsAt: match.startsAt.toISOString(),
    venue: match.venue,
    team1Score: match.team1Score,
    team2Score: match.team2Score,
    result: match.result,
    scorecardUrl: match.scorecardUrl,
    status: match.status,
    purchasable: match.status === MatchStatus.upcoming && match.available > 0,
    available: match.available,
    prices: {
      standard: Number(match.priceStandard),
      vip: Number(match.priceVip),
    },
  });
}
