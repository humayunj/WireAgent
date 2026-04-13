import { randomBytes, randomUUID } from 'crypto';
import {
  BadRequestException,
  HttpException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Tier, type Match } from '@prisma/client';
import type { IncomingHttpHeaders } from 'http';
import Decimal from 'decimal.js';
import { PrismaService } from '../prisma/prisma.service';
import { PaymentVerificationService } from '../payment/payment-verification.service';
import { PaymentRequiredException } from '../payment/exceptions/payment-required.exception';
import { PurchaseTicketDto } from './dto/purchase-ticket.dto';
import { REQUEST_VALIDITY_MS } from '../payment/constants';

export type IssuedTicket = {
  ticketId: string;
  match: string;
  date: string;
  venue: string;
  tier: 'standard' | 'vip';
  seat: string;
  issuedAt: number;
  txHash: string;
  finalityMs: number;
  signature: string;
};

export type TicketVerify = {
  ticketId: string;
  valid: true;
  match: string;
  txHash: string;
};

@Injectable()
export class TicketsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly paymentVerification: PaymentVerificationService,
    private readonly config: ConfigService,
  ) {}

  async purchase(
    purchases: PurchaseTicketDto[],
    headers: IncomingHttpHeaders,
  ): Promise<IssuedTicket[]> {
    if (!purchases?.length) {
      throw new BadRequestException('Empty request');
    }

    // get all matches
    const matchIds = purchases.map((p) => p.matchId);
    const matches = await this.prisma.match.findMany({
      where: { id: { in: matchIds } },
    });

    const matchMap = new Map(matches.map((m) => [m.id, m]));

    // calculate total amount
    let total = new Decimal(0);

    for (const p of purchases) {
      const match = matchMap.get(p.matchId);
      if (!match) throw new NotFoundException(`Match not found`);

      const price = this.oneTicketPrice(match, p.tier);

      total = total.add(price.mul(p.qty));
    }

    const amount = new Decimal(total.toString()).toString();

    // if the payment header is not present, throw a 402 with the challenge
    if (!this.paymentVerification.hasPaymentHeader(headers)) {
      throw new PaymentRequiredException(
        this.buildChallenge(amount, 'Ticket purchase'),
      );
    }

    // verify the payment
    const verified = this.paymentVerification.verify(headers, amount);
    if (!verified.ok) {
      throw new HttpException(
        { error: 'Payment invalid', message: verified.reason },
        402,
      );
    }

    // 4. issue tickets
    const tickets: IssuedTicket[] = [];

    for (const p of purchases) {
      const match = matchMap.get(p.matchId)!;

      const dbTier = p.tier === 'vip' ? Tier.VIP : Tier.STANDARD;

      for (let i = 0; i < p.qty; i++) {
        const created = await this.prisma.ticket.create({
          data: {
            ticketCode: this.makeTicketCode(),
            matchId: p.matchId,
            tier: dbTier,
            seat: this.makeSeat(),
            unitPrice: this.oneTicketPrice(match, p.tier),
            amount: this.oneTicketPrice(match, p.tier).mul(p.qty),
            paymentRef: verified.txHash,
          },
        });

        tickets.push({
          ticketId: created.ticketCode,
          match: match.teams,
          date: match.startsAt.toISOString().slice(0, 10),
          venue: match.venue ?? '',
          tier: p.tier,
          seat: created.seat,
          issuedAt: Math.floor(created.createdAt.getTime() / 1000),
          txHash: verified.txHash,
          finalityMs: verified.finalityMs,
          signature: this.randomSignature(),
        });
      }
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
      match: ticket.match.teams,
      txHash: ticket.paymentRef ?? '',
    };
  }

  private oneTicketPrice(match: Match, tier: 'standard' | 'vip'): Decimal {
    return tier === 'vip'
      ? new Decimal(match.priceVip.toString())
      : new Decimal(match.priceStandard.toString());
  }

  private buildChallenge(amount: string, memo: string) {
    const payTo = this.config.get<string>('X402_PAY_TO') ?? 'wire1psl...9qrx';
    const network =
      this.config.get<string>('WIRE_NETWORK') ?? 'wirefluid-testnet';
    const expiresAt = new Date(Date.now() + REQUEST_VALIDITY_MS);

    return {
      x402Version: '2.0' as const,
      scheme: 'exact' as const,
      network,
      amount,
      payTo,
      memo,
      expiresAt,
    };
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
