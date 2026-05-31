import { Module } from '@nestjs/common';
import { ClientsModule } from '@nestjs/microservices';
import { BALANCE_EVENTS_SERVICE } from './balance-events.constants';
import { BalanceEventsClientConfigService } from './balance-events-client-config.service';

@Module({
  imports: [
    ClientsModule.registerAsync([
      {
        name: BALANCE_EVENTS_SERVICE,
        useClass: BalanceEventsClientConfigService,
      },
    ]),
  ],
})
export class BalanceEventsModule {}
