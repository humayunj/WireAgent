import { Module } from "@nestjs/common";
import { AgentController } from "./agent.controller";
import { AgentService } from "./agent.service";
import { PollerService } from "../tools/scores.service";
import { CommentaryController } from "./commentary.controller";
import { CommentaryService } from "./commentary.service";

@Module({
  controllers: [AgentController, CommentaryController],
  providers: [AgentService, PollerService, CommentaryService],
})
export class AgentModule {}
