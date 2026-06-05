import { Module } from '@nestjs/common';
import { ClientsModule } from '@nestjs/microservices';
import { KAFKA_BALANCE_EVENTS_CLIENT } from './balance-events.constants';
import { BalanceEventsClientConfigService } from './balance-events-client-config.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BalanceEventsOutbox } from './entities';
import { BalanceEventsOutboxRepository } from './balance-events-outbox.repository';
import { BalanceEventsService } from './balance-events.service';
import { UsersModule } from '../../users.module';
import { BalanceEventsPublisherService } from './balance-events-publisher.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([BalanceEventsOutbox]),
    ClientsModule.registerAsync([
      {
        name: KAFKA_BALANCE_EVENTS_CLIENT,
        useClass: BalanceEventsClientConfigService,
      },
    ]),
    UsersModule,
  ],
  providers: [
    BalanceEventsService,
    BalanceEventsOutboxRepository,
    BalanceEventsPublisherService,
  ],
  exports: [BalanceEventsService],
})
export class BalanceEventsModule {}
