import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsInt, IsString, Min } from 'class-validator';

export class PurchaseTicketDto {
  @ApiProperty({ description: 'Match id to buy tickets for', example: 'm1' })
  @IsString()
  matchId!: string;

  @ApiProperty({ minimum: 1, example: 2 })
  @IsInt()
  @Min(1)
  qty!: number;

  @ApiProperty({ enum: ['standard', 'vip'] })
  @IsIn(['standard', 'vip'])
  tier!: 'standard' | 'vip';
}
