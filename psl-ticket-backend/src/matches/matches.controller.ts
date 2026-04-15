import {
  Controller,
  DefaultValuePipe,
  Get,
  Param,
  ParseIntPipe,
  Query,
} from '@nestjs/common';
import {
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiQuery,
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
  @ApiQuery({ name: 'offset', type: Number, required: false, default: 0 })
  @ApiQuery({ name: 'limit', type: Number, required: false, default: 10 })
  @ApiOkResponse({ type: MatchesListResponseDto })
  findAll(
    @Query('offset', new DefaultValuePipe('0'), ParseIntPipe) offset: number,
    @Query('limit', new DefaultValuePipe('10'), ParseIntPipe) limit: number,
  ): Promise<MatchesListResponseDto> {
    return this.matchesService.findAll(offset, limit);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get match by id' })
  @ApiOkResponse({ type: MatchResponseDto })
  @ApiNotFoundResponse({ description: 'Match not found' })
  findOne(@Param('id') id: string): Promise<MatchResponseDto> {
    return this.matchesService.findOne(id);
  }
}
