import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { ConfigurableAuthModule } from './auth.module-definition';
import { UsersModule } from 'apps/user-service/src/users';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RefreshSession } from './entities';
import { LocalStrategy } from './strategies';
import { JwtStrategy } from '@app/auth/strategies';
import { RefreshSessionsService } from './refresh-sessions';
import { APP_GUARD } from '@nestjs/core';
import { JwtAuthGuard } from '@app/auth/guards';
import { RefreshSessionsRepository } from './refresh-sessions';
import { JwtAuthModule } from '@app/auth/jwt';

@Module({
  imports: [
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
    JwtStrategy,
    { provide: APP_GUARD, useClass: JwtAuthGuard },
  ],
})
export class AuthModule extends ConfigurableAuthModule {}
