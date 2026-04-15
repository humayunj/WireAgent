import { Module } from "@nestjs/common";
import { CommentaryController } from "../commentary/commentary.controller";
import { PollerService } from "../tools/scores.service";
import { PaymentEventsController } from "../x402/payment-events.controller";
import { PaymentEventsService } from "../x402/payment-events.service";
import { AgentController } from "./agent.controller";
import { AgentService } from "./agent.service";
import { AgentWalletService } from "./agent-wallet.service";

@Module({
  controllers: [AgentController, PaymentEventsController, CommentaryController],
  providers: [
    AgentService,
    AgentWalletService,
    PollerService,
    PaymentEventsService,
  ],
})
export class AgentModule {}
