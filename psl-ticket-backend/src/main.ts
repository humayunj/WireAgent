import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { paymentMiddleware } from '@x402/express';
import { HTTPFacilitatorClient, x402ResourceServer } from '@x402/core/server';
import { ExactEvmScheme } from '@x402/evm/exact/server';

const facilitatorClient = new HTTPFacilitatorClient({
  url: 'https://x402.org/facilitator',
});

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);

  const x402Bypass =
    process.env.X402_BYPASS === 'true' || process.env.X402_BYPASS === '1';

  if (!x402Bypass) {
    app.use(
      paymentMiddleware(
        {
          'POST /tickets': {
            accepts: {
              scheme: 'exact',
              price: '$0.10',
              network: 'eip155:84532',
              payTo: '0xYourEvmAddress',
            },
            description: 'AI text generation — billed by token usage',
            mimeType: 'application/json',
          },
          'GET /matches/:matchId/commentary/stream': {
            accepts: {
              scheme: 'exact',
              price: '$0.10',
              network: 'eip155:84532',
              payTo: '0xYourEvmAddress',
            },
            description:
              'Single-ball SSE commentary (?over=&ball=): deterministic ball data + OpenRouter narration',
            mimeType: 'text/event-stream',
          },
        },
        new x402ResourceServer(facilitatorClient).register(
          'eip155:84532',
          new ExactEvmScheme(),
        ),
      ),
    );
  }

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  const swaggerConfig = new DocumentBuilder()
    .setTitle('PSL Ticket API')
    .setDescription('PSL Ticket API')
    .setVersion('1.0')
    .addTag('matches')
    .addTag('tournaments')
    .addTag('tickets')
    .build();
  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api-docs', app, document);

  await app.listen(process.env.PORT ?? 3000);
}

void bootstrap();
