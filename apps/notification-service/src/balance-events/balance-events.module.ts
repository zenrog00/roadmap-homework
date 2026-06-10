import { Module } from '@nestjs/common';
import { BalanceEventsController } from './balance-events.controller';
import { BalanceEventsService } from './balance-events.service';
import { MongooseModule } from '@nestjs/mongoose';
import { BalanceNotification, BalanceNotificationSchema } from './schemas';
import { BalanceNotificationsRepository } from './balance-notifications.repository';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: BalanceNotification.name, schema: BalanceNotificationSchema },
    ]),
  ],
  controllers: [BalanceEventsController],
  providers: [BalanceEventsService, BalanceNotificationsRepository],
})
export class BalanceEventsModule {}
