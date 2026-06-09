import { Module } from '@nestjs/common';
import { BalanceEventsController } from './balance-events.controller';
import { BalanceEventsService } from './balance-events.service';

@Module({
  controllers: [BalanceEventsController],
  providers: [BalanceEventsService],
})
export class BalanceEventsModule {}
