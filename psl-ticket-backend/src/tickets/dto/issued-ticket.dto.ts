import { ApiProperty } from '@nestjs/swagger';

export class IssuedTicketDto {
  @ApiProperty({ example: 'PSL-550e8400-e29b-41d4-a716-446655440000' })
  ticketId!: string;

  @ApiProperty({ example: 'Team A vs Team B' })
  match!: string;

  @ApiProperty({ example: '2026-04-20' })
  date!: string;

  @ApiProperty({ example: 'National Stadium' })
  venue!: string;

  @ApiProperty({ enum: ['standard', 'vip'] })
  tier!: 'standard' | 'vip';

  @ApiProperty({ example: 'A12' })
  seat!: string;

  @ApiProperty({ description: 'Unix timestamp (seconds)' })
  issuedAt!: number;

  @ApiProperty({ description: 'Payment / chain transaction reference' })
  txHash!: string;

  @ApiProperty({ description: 'Suggested finality wait (ms)' })
  finalityMs!: number;

  @ApiProperty({ description: 'Opaque ticket signature' })
  signature!: string;
}
