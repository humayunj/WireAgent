import { Module } from "@nestjs/common";
import { AppController } from "./app.controller";
import { AppService } from "./app.service";
import { FacilitatorModule } from "../facilitator/facilitator.module";

@Module({
  imports: [FacilitatorModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
