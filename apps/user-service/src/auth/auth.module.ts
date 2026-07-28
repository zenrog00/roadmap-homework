import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { ConfigurableAuthModule } from './auth.module-definition';
import { UsersModule } from 'apps/user-service/src/users';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RefreshSession } from './entities';
import { LocalStrategy } from './strategies';
import { RefreshSessionsService } from './refresh-sessions';
import { RefreshSessionsRepository } from './refresh-sessions';
import { JwtAuthModule } from '@app/auth/jwt';
import { AuthCoreModule } from '@app/auth';

@Module({
  imports: [
    AuthCoreModule,
    JwtAuthModule,
    TypeOrmModule.forFeature([RefreshSession]),
    UsersModule,
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    RefreshSessionsService,
    RefreshSessionsRepository,
    LocalStrategy,
  ],
})
export class AuthModule extends ConfigurableAuthModule {}
