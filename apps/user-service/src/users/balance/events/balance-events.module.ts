import { Module } from '@nestjs/common';
import { ClientsModule } from '@nestjs/microservices';
import { BALANCE_EVENTS_KAFKA_CLIENT } from './balance-events.constants';
import { BalanceEventsClientConfigService } from './balance-events-client-config.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BalanceEventsOutbox } from './entities';
import { BalanceEventsOutboxRepository } from './balance-events-outbox.repository';
import { BalanceEventsService } from './balance-events.service';
import { UsersModule } from '../../users.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([BalanceEventsOutbox]),
    ClientsModule.registerAsync([
      {
        name: BALANCE_EVENTS_KAFKA_CLIENT,
        useClass: BalanceEventsClientConfigService,
      },
    ]),
    UsersModule,
  ],
  providers: [BalanceEventsService, BalanceEventsOutboxRepository],
  exports: [BalanceEventsService],
})
export class BalanceEventsModule {}
