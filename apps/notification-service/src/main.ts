import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ConfigService } from '@nestjs/config';
import { EnvironmentVariables } from 'apps/user-service/src/env';
import {
  createKafkaClientOptions,
  createSharedKafkaTransportOptions,
} from '@app/balance/events';
import { MicroserviceOptions } from '@nestjs/microservices';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  const configService = app.get(ConfigService<EnvironmentVariables, true>);

  const kafkaHost = configService.get('KAFKA_HOST', { infer: true });
  const kafkaPort = configService.get('KAFKA_PORT', { infer: true });
  const clientId = 'notification-service';

  const baseKafkaOptions = createSharedKafkaTransportOptions(
    kafkaHost,
    kafkaPort,
    clientId,
  );

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const kafkaMicroservice = app.connectMicroservice<MicroserviceOptions>({
    ...createKafkaClientOptions({
      ...baseKafkaOptions,
      consumer: { groupId: clientId },
      run: {
        autoCommit: false,
      },
    }),
  });

  await app.startAllMicroservices();
  await app.listen(process.env.NOTIFICATION_SERVICE_APP_PORT ?? 3001);
}

void bootstrap();
