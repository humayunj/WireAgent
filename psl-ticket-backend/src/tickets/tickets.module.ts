import { Module } from '@nestjs/common';
import { PaymentModule } from '../payment/payment.module';
import { TicketsService } from './tickets.service';
import { TicketsController } from './tickets.controller';

@Module({
  imports: [PaymentModule],
  controllers: [TicketsController],
  providers: [TicketsService],
})
export class TicketsModule {}
