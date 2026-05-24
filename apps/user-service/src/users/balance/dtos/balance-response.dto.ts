import { PickType } from '@nestjs/swagger';
import { UserMyResponseDto } from 'apps/user-service/src/users/dtos';

export class BalanceResponseDto extends PickType(UserMyResponseDto, [
  'balance',
] as const) {}
