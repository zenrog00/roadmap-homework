import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  ClientProvider,
  ClientsModuleOptionsFactory,
} from '@nestjs/microservices';
import { EnvironmentVariables } from 'apps/user-service/src/env';
import {
  createKafkaClientOptions,
  createSharedKafkaTransportOptions,
} from '@app/balance/events';

@Injectable()
export class BalanceEventsClientConfigService implements ClientsModuleOptionsFactory {
  constructor(
    private readonly configService: ConfigService<EnvironmentVariables, true>,
  ) {}

  createClientOptions(): ClientProvider {
    const kafkaHost = this.configService.get('KAFKA_HOST', {
      infer: true,
    });
    const kafkaPort = this.configService.get('KAFKA_PORT', {
      infer: true,
    });
    const clientId = 'user-service-balance-events';

    const baseOptions = createSharedKafkaTransportOptions(
      kafkaHost,
      kafkaPort,
      clientId,
    );

    return createKafkaClientOptions({
      ...baseOptions,
      producerOnlyMode: true,
    });
  }
}
