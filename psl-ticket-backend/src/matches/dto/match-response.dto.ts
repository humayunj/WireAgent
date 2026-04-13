import { ApiProperty } from '@nestjs/swagger';

export class MatchPricesDto {
  @ApiProperty({ example: 500 })
  standard!: number;

  @ApiProperty({ example: 900 })
  vip!: number;
}

export class MatchResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  teams!: string;

  @ApiProperty()
  date!: string;

  @ApiProperty({ nullable: true })
  venue!: string | null;

  @ApiProperty({ description: 'Approximate seats left' })
  available!: number;

  @ApiProperty({ type: MatchPricesDto })
  prices!: MatchPricesDto;
}

export class MatchesListResponseDto {
  @ApiProperty({ type: [MatchResponseDto] })
  matches!: MatchResponseDto[];
}
