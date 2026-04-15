import { Module } from '@nestjs/common';
import { MatchesModule } from './matches/matches.module';
import { PrismaModule } from './prisma/prisma.module';
import { TicketsModule } from './tickets/tickets.module';
import { TournamentsModule } from './tournaments/tournaments.module';

@Module({
  imports: [PrismaModule, MatchesModule, TicketsModule, TournamentsModule],
})
export class AppModule {}
