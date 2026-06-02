import {
  Body,
  Controller,
  Get,
  ParseUUIDPipe,
  Post,
  ValidationPipe,
} from '@nestjs/common';
import { IdempotencyKey } from 'apps/user-service/src/common/decorators';
import { User } from '@app/auth/decorators';
import { BalanceOperationDto, BalanceTransferDto } from './dtos';
import { BalanceService } from './balance.service';

@Controller('my/balance')
export class BalanceController {
  constructor(private readonly balanceService: BalanceService) {}

  @Post('deposits')
  async createDeposit(
    @User('id') userId: string,
    @IdempotencyKey(new ParseUUIDPipe()) idempotencyKey: string,
    @Body(ValidationPipe) { amount }: BalanceOperationDto,
  ) {
    return await this.balanceService.createDeposit({
      userId,
      amount,
      idempotencyKey,
    });
  }

  @Post('withdrawals')
  async createWithdrawal(
    @User('id') userId: string,
    @IdempotencyKey(new ParseUUIDPipe()) idempotencyKey: string,
    @Body(ValidationPipe) { amount }: BalanceOperationDto,
  ) {
    return await this.balanceService.createWithdrawal({
      userId,
      amount,
      idempotencyKey,
    });
  }

  @Post('transfers')
  async createTransfer(
    @User('id') userId: string,
    @IdempotencyKey(new ParseUUIDPipe()) idempotencyKey: string,
    @Body(ValidationPipe)
    { counterpartyUserId, amount }: BalanceTransferDto,
  ) {
    return await this.balanceService.createTransfer({
      userId,
      counterpartyUserId,
      amount,
      idempotencyKey,
    });
  }

  @Get()
  async getBalance(@User('id') userId: string) {
    return await this.balanceService.getBalance(userId);
  }
}
