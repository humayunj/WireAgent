import { Module } from "@nestjs/common";
import { AgentModule } from "../agent/agent.module";
import { HealthModule } from "../health/health.module";
import { PrismaModule } from "../prisma/prisma.module";
import { AppController } from "./app.controller";
import { AppService } from "./app.service";

@Module({
  imports: [PrismaModule, AgentModule, HealthModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
