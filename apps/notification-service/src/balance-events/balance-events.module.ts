import { Module } from '@nestjs/common';
import { BalanceEventsController } from './balance-events.controller';
import { BalanceEventsService } from './balance-events.service';
import { ClientsModule } from '@nestjs/microservices';
import { MongooseModule } from '@nestjs/mongoose';
import { BalanceNotification, BalanceNotificationSchema } from './schemas';
import { BalanceNotificationsRepository } from './balance-notifications.repository';
import { BalanceEventPayloadPipe } from './pipes/balance-event-payload.pipe';
import { BalanceEventsClientConfigService } from './balance-events-client-config.service';
import { KAFKA_BALANCE_EVENTS_DLQ_CLIENT } from './balance-events.constants';
import { BalanceEventsDlqService } from './balance-events-dlq.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: BalanceNotification.name, schema: BalanceNotificationSchema },
    ]),
    ClientsModule.registerAsync([
      {
        name: KAFKA_BALANCE_EVENTS_DLQ_CLIENT,
        useClass: BalanceEventsClientConfigService,
      },
    ]),
  ],
  controllers: [BalanceEventsController],
  providers: [
    BalanceEventsService,
    BalanceNotificationsRepository,
    BalanceEventPayloadPipe,
    BalanceEventsDlqService,
  ],
})
export class BalanceEventsModule {}
