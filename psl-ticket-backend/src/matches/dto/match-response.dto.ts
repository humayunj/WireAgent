import { ApiProperty } from '@nestjs/swagger';
import { MatchStatus } from '@prisma/client';
import { generateId } from '../../commons/helper';

export class MatchPricesDto {
  @ApiProperty({ example: 500 })
  standard: number;

  @ApiProperty({ example: 900 })
  vip: number;
}

export class MatchResponseDto {
  @ApiProperty({ example: generateId('match') })
  id: string;

  @ApiProperty({ example: 'HBL PSL 2026 (Season 11)' })
  tournament: string;

  @ApiProperty({ nullable: true, description: 'League fixture number' })
  matchNumber: number | null;

  @ApiProperty({
    nullable: true,
    description: 'Playoff match label when applicable',
    example: 'Qualifier',
  })
  playoffMatchName: string | null;

  @ApiProperty()
  team1: string;

  @ApiProperty()
  team2: string;

  @ApiProperty({
    example: '2026-04-15T14:00:00.000Z',
    description: 'Time when the match starts',
  })
  startsAt: string;

  @ApiProperty({ nullable: true })
  venue: string | null;

  @ApiProperty({ nullable: true })
  team1Score: string | null;

  @ApiProperty({ nullable: true })
  team2Score: string | null;

  @ApiProperty({ nullable: true })
  result: string | null;

  @ApiProperty({ nullable: true })
  scorecardUrl: string | null;

  @ApiProperty({ enum: MatchStatus })
  status: MatchStatus;

  @ApiProperty({ description: 'True when tickets can be purchased' })
  purchasable: boolean;

  @ApiProperty({ description: 'Approximate seats left' })
  available: number;

  @ApiProperty({ type: MatchPricesDto })
  prices: MatchPricesDto;
}

export class MatchesListResponseDto {
  @ApiProperty({ type: [MatchResponseDto] })
  matches!: MatchResponseDto[];

  @ApiProperty({ example: 100 })
  total: number;
}
