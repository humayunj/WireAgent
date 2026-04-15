import { BadRequestException, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { paymentMiddleware } from '@x402/express';
import { HTTPFacilitatorClient, x402ResourceServer } from '@x402/core/server';
import { ExactEvmScheme } from '@x402/evm/exact/server';
import {
  PKR_ASSET,
  PKR_TOKEN_ADDRESS,
  WIREFLUID_TESTNET_NETWORK,
} from './commons/constants';
import { computeTicketPrice } from './commons/helper';
import * as express from 'express';
import { PRICE_COMMENTARY } from './commons/prices';

const facilitatorClient = new HTTPFacilitatorClient({
  url: process.env.FACILITATOR_URL as string,
});

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);

  app.use(express.json());

  const x402Bypass =
    process.env.X402_BYPASS === 'true' || process.env.X402_BYPASS === '1';

  if (!x402Bypass) {
    app.use(
      paymentMiddleware(
        {
          'POST /tickets': {
            accepts: {
              scheme: 'exact',
              price: (ctx) => {
                const body = ctx.adapter.getBody?.() as
                  | { qty: number; tier: string }[]
                  | undefined;

                console.log('body', body);
                if (!Array.isArray(body) || body.length === 0) {
                  throw new BadRequestException('Empty request');
                }

                const total = computeTicketPrice(body);

                if (total === 0n) {
                  throw new BadRequestException('Invalid items');
                }

                return { asset: PKR_TOKEN_ADDRESS, amount: `${total}` };
              },
              network: WIREFLUID_TESTNET_NETWORK,
              payTo: process.env.PAY_TO_ADDRESS as string,
              extra: PKR_ASSET.domain,
            },

            description: 'Purchase PSL tickets',
            mimeType: 'application/json',
          },
          'GET /matches/:matchId/commentary/stream': {
            accepts: {
              scheme: 'exact',
              price: () => {
                return {
                  asset: PKR_TOKEN_ADDRESS,
                  amount: `${PRICE_COMMENTARY}`,
                };
              },
              network: WIREFLUID_TESTNET_NETWORK,
              payTo: process.env.PAY_TO_ADDRESS as string,
              extra: PKR_ASSET.domain,
            },
            description: 'Stream commentary for a single ball (SSE)',
            mimeType: 'text/event-stream',
          },
        },
        new x402ResourceServer(facilitatorClient).register(
          WIREFLUID_TESTNET_NETWORK,
          new ExactEvmScheme(),
        ),
      ),
    );
  } else {
    console.log('[WARN] X402 bypass enabled');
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
