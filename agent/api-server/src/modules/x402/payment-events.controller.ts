import { Controller, MessageEvent, Sse, UseGuards } from "@nestjs/common";
import { Observable, map } from "rxjs";
import { PrivyAuthGuard } from "src/guards/privy-auth.guard";
import { PaymentEventsService } from "./payment-events.service";

@Controller("payments")
@UseGuards(PrivyAuthGuard)
export class PaymentEventsController {
  constructor(private readonly paymentEvents: PaymentEventsService) {}

  @Sse("events")
  stream(): Observable<MessageEvent> {
    return this.paymentEvents.stream$.pipe(
      map(
        (event) =>
          ({ data: JSON.stringify(event) }) as MessageEvent,
      ),
    );
  }
}
