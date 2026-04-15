import { Injectable } from "@nestjs/common";
import { Subject } from "rxjs";

export interface PaymentEvent {
  id: string;
  type: "payment_started" | "payment_settled" | "payment_failed";
  items: { matchId: string; qty: number; tier: string }[];
  payTo?: string;
  amount: string;
  txHash?: string;
  result?: unknown;
  timestamp: number;
  settlement: any;
}

@Injectable()
export class PaymentEventsService {
  private readonly subject = new Subject<PaymentEvent>();

  emit(event: PaymentEvent) {
    this.subject.next(event);
  }

  get stream$() {
    return this.subject.asObservable();
  }
}
