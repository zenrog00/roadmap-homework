import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  ClientProvider,
  ClientsModuleOptionsFactory,
  Transport,
} from '@nestjs/microservices';
import { EnvironmentVariables } from 'apps/user-service/src/env';

@Injectable()
export class BalanceEventsClientConfigService implements ClientsModuleOptionsFactory {
  constructor(
    private readonly configService: ConfigService<EnvironmentVariables, true>,
  ) {}

  createClientOptions(): ClientProvider {
    return {
      transport: Transport.KAFKA,
      options: {
        client: {
          clientId: 'user-service-balance-events',
          brokers: () => {
            const kafkaHost = this.configService.get('KAFKA_HOST', {
              infer: true,
            });
            const kafkaPort = this.configService.get('KAFKA_PORT', {
              infer: true,
            });
            const kafkaBroker = `${kafkaHost}:${kafkaPort}`;
            return [kafkaBroker];
          },
        },
        producerOnlyMode: true,
      },
    };
  }
}
