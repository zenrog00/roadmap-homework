import { Module } from '@nestjs/common';
import { BalanceEventsController } from './balance-events.controller';
import { BalanceEventsService } from './balance-events.service';
import { MongooseModule } from '@nestjs/mongoose';
import { BalanceNotification, BalanceNotificationSchema } from './schemas';
import { BalanceNotificationsRepository } from './balance-notifications.repository';
import { BalanceEventPayloadPipe } from './pipes/balance-event-payload.pipe';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: BalanceNotification.name, schema: BalanceNotificationSchema },
    ]),
  ],
  controllers: [BalanceEventsController],
  providers: [
    BalanceEventsService,
    BalanceNotificationsRepository,
    BalanceEventPayloadPipe,
  ],
})
export class BalanceEventsModule {}
