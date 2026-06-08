// KAFKA_BALANCE_EVENTS_TOPIC env var is loaded through process.env
// so it can be used in consumer @EventPattern decorator;
// to be sure that process.env initialized before assigning it to KAFKA_BALANCE_EVENTS_TOPIC
// we need to load process.env with dotenv
import * as dotenv from 'dotenv';
dotenv.config();

import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import {
  initializeTransactionalContext,
  StorageDriver,
} from 'typeorm-transactional';
import cookieParser from 'cookie-parser';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

async function bootstrap() {
  initializeTransactionalContext({ storageDriver: StorageDriver.AUTO });

  const app = await NestFactory.create(AppModule);

  app.enableShutdownHooks();

  const swaggerConfig = new DocumentBuilder()
    .setTitle('Roadmap homework')
    .setDescription('Roadmap homework API description')
    .setVersion('0.0.1')
    .addBasicAuth()
    .addCookieAuth(
      'refreshToken',
      {
        type: 'apiKey',
        in: 'cookie',
      },
      'RefreshSession',
    )
    .addBearerAuth()
    .build();
  const documentFactory = () =>
    SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api', app, documentFactory, {
    customSiteTitle: 'Roadmap homework API',
  });

  app.use(cookieParser());
  await app.listen(process.env.USER_SERVICE_APP_PORT ?? 3000);
}

void bootstrap();
