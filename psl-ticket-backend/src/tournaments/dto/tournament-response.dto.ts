import { ApiProperty } from '@nestjs/swagger';

export class TournamentRowDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty({ nullable: true })
  season!: number | null;
}

export class TournamentsListResponseDto {
  @ApiProperty({ type: [TournamentRowDto] })
  tournaments!: TournamentRowDto[];
}
