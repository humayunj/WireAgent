import { NestFactory } from "@nestjs/core";
import { AppModule } from "./modules/app/app.module";
import { ENV } from "./config/ENV";

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.enableCors({
    origin: "*",
  });
  await app.listen(ENV.PORT);
}
bootstrap().catch((error) => {
  console.error(error);
  process.exit(1);
});
