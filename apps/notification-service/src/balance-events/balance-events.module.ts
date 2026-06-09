import { Module } from '@nestjs/common';
import { BalanceEventsController } from './balance-events.controller';
import { BalanceEventsService } from './balance-events.service';
import { MongooseModule } from '@nestjs/mongoose';
import { BalanceNotification, BalanceNotificationSchema } from './schemas';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: BalanceNotification.name, schema: BalanceNotificationSchema },
    ]),
  ],
  controllers: [BalanceEventsController],
  providers: [BalanceEventsService],
})
export class BalanceEventsModule {}
