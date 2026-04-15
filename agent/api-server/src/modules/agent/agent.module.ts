import { Module } from "@nestjs/common";
import { AgentController } from "./agent.controller";
import { AgentService } from "./agent.service";
import { PollerService } from "../tools/scores.service";
import { CommentaryController } from "./commentary.controller";
import { CommentaryService } from "./commentary.service";
import { PaymentEventsService } from "../x402/payment-events.service";
import { PaymentEventsController } from "../x402/payment-events.controller";

@Module({
  controllers: [AgentController, CommentaryController, PaymentEventsController],
  providers: [
    AgentService,
    PollerService,
    CommentaryService,
    PaymentEventsService,
  ],
})
export class AgentModule {}
