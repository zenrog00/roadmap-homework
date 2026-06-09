import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  MongooseModuleOptions,
  MongooseOptionsFactory,
} from '@nestjs/mongoose';
import { EnvironmentVariables } from 'apps/notification-service/src/env';

@Injectable()
export class MongooseConfigService implements MongooseOptionsFactory {
  constructor(
    private readonly configService: ConfigService<EnvironmentVariables, true>,
  ) {}

  createMongooseOptions(): MongooseModuleOptions {
    const host = this.configService.get('MONGO_HOST', { infer: true });
    const port = this.configService.get('MONGO_PORT', { infer: true });
    const username = this.configService.get('MONGO_ROOT_USERNAME', {
      infer: true,
    });
    const password = this.configService.get('MONGO_ROOT_PASSWORD', {
      infer: true,
    });
    const dbName = this.configService.get('MONGO_DB_NAME', { infer: true });

    return {
      uri: `mongodb://${username}:${password}@${host}:${port}/`,
      dbName,
    };
  }
}
