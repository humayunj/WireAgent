import { ApiProperty } from '@nestjs/swagger';

export class TicketVerifyDto {
  @ApiProperty()
  ticketId!: string;

  @ApiProperty({ enum: [true] })
  valid!: true;

  @ApiProperty()
  match!: string;

  @ApiProperty()
  txHash!: string;
}
