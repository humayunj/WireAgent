import {
  Body,
  Controller,
  Get,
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
import { IssuedTicketDto } from './dto/issued-ticket.dto';
import { PurchaseTicketDto } from './dto/purchase-ticket.dto';
import { TicketVerifyDto } from './dto/ticket-verify.dto';
import { TicketsService } from './tickets.service';

@ApiTags('tickets')
@Controller('tickets')
export class TicketsController {
  constructor(private readonly ticketsService: TicketsService) {}

  @Post()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Purchase tickets',
    description:
      'Protected by x402 middleware. If payment is missing or invalid, middleware returns 402 with PAYMENT-REQUIRED. Client retries with PAYMENT-SIGNATURE.',
  })
  @ApiHeader({
    name: 'PAYMENT-SIGNATURE',
    required: false,
    description:
      'x402 payment proof header sent by the client on retry after a 402 response.',
  })
  @ApiBody({ type: [PurchaseTicketDto] })
  @ApiOkResponse({ type: IssuedTicketDto, isArray: true })
  @ApiResponse({
    status: 402,
    description:
      'Returned by x402 middleware with PAYMENT-REQUIRED header when payment is missing or invalid.',
  })
  purchase(
    @Body(
      new ParseArrayPipe({
        items: PurchaseTicketDto,
      }),
    )
    body: PurchaseTicketDto[],
  ): Promise<IssuedTicketDto[]> {
    return this.ticketsService.purchase(body);
  }

  @Get(':ticketId')
  @ApiOperation({ summary: 'Verify ticket by id' })
  @ApiOkResponse({ type: TicketVerifyDto })
  @ApiNotFoundResponse({ description: 'Ticket not found' })
  findOne(@Param('ticketId') ticketId: string) {
    return this.ticketsService.findOne(ticketId);
  }
}
