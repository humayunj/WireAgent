import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  HttpStatus,
  Param,
  ParseArrayPipe,
  Post,
} from '@nestjs/common';
import {
  ApiBody,
  ApiHeader,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { IncomingHttpHeaders } from 'http';
import { IssuedTicketDto } from './dto/issued-ticket.dto';
import { PurchaseTicketDto } from './dto/purchase-ticket.dto';
import { TicketVerifyDto } from './dto/ticket-verify.dto';
import { PaymentHeaderGenDto } from './dto/payment-header-gen.dto';
import { IssuedTicket, TicketsService } from './tickets.service';

@ApiTags('tickets')
@Controller('tickets')
export class TicketsController {
  constructor(private readonly ticketsService: TicketsService) {}

  @Post()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Purchase tickets',
    description:
      'First call without X-Payment returns 402 with payment challenge. Retry with Base64-encoded payment JSON in X-Payment.',
  })
  @ApiHeader({
    name: 'X-Payment',
    required: false,
    description:
      'Base64 or Base64URL JSON: { "amount": "<order total>", "txHash": "0x...", "finalityMs": 4900 }',
  })
  @ApiBody({ type: [PurchaseTicketDto] })
  @ApiOkResponse({ type: IssuedTicketDto, isArray: true })
  @ApiResponse({
    status: 402,
    description:
      'Payment required (no X-Payment) or invalid payment (amount mismatch, bad payload)',
  })
  purchase(
    @Body(
      new ParseArrayPipe({
        items: PurchaseTicketDto,
      }),
    )
    body: PurchaseTicketDto[],
    @Headers() headers: IncomingHttpHeaders,
  ): Promise<IssuedTicket[]> {
    return this.ticketsService.purchase(body, headers);
  }

  @Get(':ticketId')
  @ApiOperation({ summary: 'Verify ticket by id' })
  @ApiOkResponse({ type: TicketVerifyDto })
  @ApiNotFoundResponse({ description: 'Ticket not found' })
  findOne(@Param('ticketId') ticketId: string) {
    return this.ticketsService.findOne(ticketId);
  }

  @Post('payment-header')
  @ApiOperation({ summary: 'Generate test X-Payment header' })
  generatePaymentHeader(@Body() body: PaymentHeaderGenDto) {
    const payload = {
      amount: body.amount,
      txHash:
        '0x0000000000000000000000000000000000000000000000000000000000000000',
      finalityMs: 4900,
    };

    const b64url = Buffer.from(JSON.stringify(payload), 'utf8').toString(
      'base64url',
    );

    return {
      header: {
        'X-Payment': b64url,
      },
      payload,
    };
  }
}
