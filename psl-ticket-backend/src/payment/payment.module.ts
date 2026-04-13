import { Module } from '@nestjs/common';
import { PaymentVerificationService } from './payment-verification.service';

@Module({
  providers: [PaymentVerificationService],
  exports: [PaymentVerificationService],
})
export class PaymentModule {}
