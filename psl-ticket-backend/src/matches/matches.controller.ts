import { Controller, Get, Param } from '@nestjs/common';
import {
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import {
  MatchesListResponseDto,
  MatchResponseDto,
} from './dto/match-response.dto';
import { MatchesService } from './matches.service';

@ApiTags('matches')
@Controller('matches')
export class MatchesController {
  constructor(private readonly matchesService: MatchesService) {}

  @Get()
  @ApiOperation({ summary: 'List all matches' })
  @ApiOkResponse({ type: MatchesListResponseDto })
  findAll(): Promise<MatchesListResponseDto> {
    return this.matchesService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get match by id' })
  @ApiOkResponse({ type: MatchResponseDto })
  @ApiNotFoundResponse({ description: 'Match not found' })
  findOne(@Param('id') id: string): Promise<MatchResponseDto> {
    return this.matchesService.findOne(id);
  }
}
