import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { TournamentsListResponseDto } from './dto/tournament-response.dto';
import { TournamentsService } from './tournaments.service';

@ApiTags('tournaments')
@Controller('tournaments')
export class TournamentsController {
  constructor(private readonly tournamentsService: TournamentsService) {}

  @Get()
  @ApiOperation({ summary: 'List tournaments / seasons' })
  @ApiOkResponse({ type: TournamentsListResponseDto })
  findAll() {
    return this.tournamentsService.findAll();
  }
}
