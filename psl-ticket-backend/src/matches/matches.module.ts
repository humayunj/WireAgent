import { Module } from '@nestjs/common';
import { MatchCommentaryController } from './match-commentary.controller';
import { MatchCommentaryService } from './match-commentary.service';
import { MatchesController } from './matches.controller';
import { MatchesService } from './matches.service';
import { ScoresService } from './scores.service';

@Module({
  controllers: [MatchesController, MatchCommentaryController],
  providers: [MatchesService, MatchCommentaryService, ScoresService],
})
export class MatchesModule {}
