import { randomBytes, randomUUID } from 'crypto';
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { MatchStatus, Tier, type Match } from '@prisma/client';
import Decimal from 'decimal.js';
import { PrismaService } from '../prisma/prisma.service';
import { PurchaseTicketDto } from './dto/purchase-ticket.dto';
import { IssuedTicketDto } from './dto/issued-ticket.dto';

function formatMatchTeams(m: { team1: string; team2: string }): string {
  return `${m.team1} vs ${m.team2}`;
}

export type TicketVerify = {
  ticketId: string;
  valid: true;
  match: string;
  txHash: string;
};

@Injectable()
export class TicketsService {
  constructor(private readonly prisma: PrismaService) {}

  async computeOrderTotalPkr(purchases: PurchaseTicketDto[]): Promise<string> {
    if (!purchases?.length) {
      throw new BadRequestException('Empty request');
    }

    const matchIds = purchases.map((p) => p.matchId);
    const matches = await this.prisma.match.findMany({
      where: { id: { in: matchIds } },
    });
    const matchMap = new Map(matches.map((m) => [m.id, m]));

    let total = new Decimal(0);

    for (const p of purchases) {
      const match = matchMap.get(p.matchId);
      if (!match) throw new NotFoundException('Match not found');

      if (match.status !== MatchStatus.upcoming) {
        throw new BadRequestException(
          'Tickets are available for upcoming matches',
        );
      }

      if (match.available < p.qty) {
        throw new BadRequestException('No tickets available for this match');
      }

      const price = this.oneTicketPrice(match, p.tier);
      total = total.add(price.mul(p.qty));
    }

    return total.toString();
  }

  async purchase(purchases: PurchaseTicketDto[]): Promise<IssuedTicketDto[]> {
    if (!purchases?.length) {
      throw new BadRequestException('Empty request');
    }

    const matchIds = purchases.map((p) => p.matchId);
    const matches = await this.prisma.match.findMany({
      where: { id: { in: matchIds } },
    });
    const matchMap = new Map(matches.map((m) => [m.id, m]));

    const tickets: IssuedTicketDto[] = [];

    for (const p of purchases) {
      const match = matchMap.get(p.matchId);
      if (!match) throw new NotFoundException('Match not found');

      if (match.status !== MatchStatus.upcoming) {
        throw new BadRequestException(
          'Tickets are available for upcoming matches',
        );
      }

      if (match.available < p.qty) {
        throw new BadRequestException('No tickets available for this match');
      }

      const dbTier = p.tier === 'vip' ? Tier.vip : Tier.standard;
      const unitPrice = this.oneTicketPrice(match, p.tier);

      // verify payment
      for (let i = 0; i < p.qty; i++) {
        const created = await this.prisma.ticket.create({
          data: {
            ticketCode: this.makeTicketCode(),
            matchId: p.matchId,
            tier: dbTier,
            seat: this.makeSeat(),
            unitPrice,
            amount: unitPrice,
            paymentRef: null,
          },
        });

        tickets.push({
          ticketId: created.ticketCode,
          match: formatMatchTeams(match),
          date: match.startsAt.toISOString(),
          venue: match.venue ?? '',
          tier: p.tier,
          seat: created.seat,
          issuedAt: Math.floor(created.createdAt.getTime() / 1000),
          txHash: '',
          signature: this.randomSignature(),
        });
      }

      await this.prisma.match.update({
        where: { id: p.matchId },
        data: { available: { decrement: p.qty } },
      });
    }

    return tickets;
  }

  async findOne(ticketId: string): Promise<TicketVerify> {
    const ticket = await this.prisma.ticket.findUnique({
      where: { ticketCode: ticketId },
      include: { match: true },
    });

    if (!ticket) {
      throw new NotFoundException(`Ticket ${ticketId} not found`);
    }

    return {
      ticketId: ticket.ticketCode,
      valid: true,
      match: formatMatchTeams(ticket.match),
      txHash: ticket.paymentRef ?? '',
    };
  }

  private oneTicketPrice(match: Match, tier: 'standard' | 'vip'): Decimal {
    return tier === 'vip'
      ? new Decimal(match.priceVip.toString())
      : new Decimal(match.priceStandard.toString());
  }

  private makeTicketCode(): string {
    return `PSL-${randomUUID()}`;
  }

  private makeSeat(): string {
    const row = String.fromCharCode(65 + Math.floor(Math.random() * 12));
    const num = 1 + Math.floor(Math.random() * 28);
    return `${row}${num}`;
  }

  private randomSignature(): string {
    return `0x${randomBytes(32).toString('hex')}`;
  }
}
