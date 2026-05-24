import { Module } from '@nestjs/common';
import { AvatarsController } from './avatars.controller';
import { AvatarsService } from './avatars.service';
import { FileStorageModule } from 'apps/user-service/src/file-storage';
import { ConfigService } from '@nestjs/config';
import { EnvironmentVariables } from 'apps/user-service/src/env';
import { v7 as uuidv7 } from 'uuid';
import { AuthRequest } from 'apps/user-service/src/auth/utils/types';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Avatar, UserAvatar } from './entities';
import { AvatarsRepository, UserAvatarsRepository } from './repositories';
import { UsersModule } from '../users.module';
import { AvatarsCleanupService } from './avatars-cleanup.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([Avatar, UserAvatar]),
    FileStorageModule.forFeature('users-avatars', 's3', {
      inject: [ConfigService],
      useFactory: (config: ConfigService<EnvironmentVariables, true>) => ({
        limits: { fileSize: 10 * 1024 * 1024 },
        storage: {
          bucket: config.get('MINIO_USERS_AVATARS_BUCKET', { infer: true }),
          filename: (req: AuthRequest, file, cb) => {
            const filename = `${req.user.id}/${uuidv7()}`;
            cb(null, filename);
          },
          filetypes: ['image/png', 'image/jpeg', 'image/jpg'],
        },
      }),
    }),
    UsersModule,
  ],
  controllers: [AvatarsController],
  providers: [
    AvatarsService,
    AvatarsCleanupService,
    AvatarsRepository,
    UserAvatarsRepository,
  ],
})
export class AvatarsModule {}
