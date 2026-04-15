import { Injectable } from "@nestjs/common";
import { Subject } from "rxjs";

export interface PaymentEvent {
  id: string;
  type: "payment_started" | "payment_settled" | "payment_failed";
  items: { matchId: string; qty: number; tier: string }[];
  amount: number;
  txHash?: string;
  result?: unknown;
  timestamp: number;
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
