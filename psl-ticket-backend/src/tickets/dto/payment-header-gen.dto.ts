import { ApiProperty } from '@nestjs/swagger';
import { IsString } from 'class-validator';

export class PaymentHeaderGenDto {
  @ApiProperty({
    example: '3200',
    description: 'Total amount for the fake payment header',
  })
  @IsString()
  amount!: string;
}