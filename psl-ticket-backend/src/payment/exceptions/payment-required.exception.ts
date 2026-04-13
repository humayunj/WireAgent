import { HttpException, HttpStatus } from '@nestjs/common';

export type X402ChallengeBody = {
  x402Version: '2.0';
  scheme: 'exact';
  network: string;
  amount: string;
  payTo: string;
  memo: string;
  expiresAt: Date;
};

export class PaymentRequiredException extends HttpException {
  constructor(challenge: X402ChallengeBody) {
    super(challenge, HttpStatus.PAYMENT_REQUIRED);
  }
}
