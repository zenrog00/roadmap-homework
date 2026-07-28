import {
  BadRequestException,
  ConflictException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { v7 as uuidv7 } from 'uuid';
import {
  BALANCE_OPERATION,
  type BalanceOperationInput,
  type BalanceTransferOperationInput,
  type ApplyBalanceOperationInput,
  type SuccessfulBalanceOperation,
  type IdempotentBalanceOperationResult,
} from '@app/balance/types';
import { BalanceRepository, BalanceOperationsRepository } from './repositories';
import { UsersService } from '../users.service';
import { Transactional } from 'typeorm-transactional';
import { BalanceResponseDto } from './dtos';
import { isDatabaseError, PostgresErrorCode } from '../../database/utils';
import { BalanceEventsService } from './events/balance-events.service';
import { BALANCE_EVENT_TYPE } from '@app/balance/events/types';

@Injectable()
export class BalanceService {
  private readonly logger = new Logger(BalanceService.name);

  constructor(
    private readonly balanceRepository: BalanceRepository,
    private readonly balanceOperationsRepository: BalanceOperationsRepository,
    private readonly balanceEventsService: BalanceEventsService,
    private readonly usersService: UsersService,
  ) {}

  async createDeposit(
    input: BalanceOperationInput & { transferId: string },
  ): Promise<IdempotentBalanceOperationResult>;
  async createDeposit(
    input: BalanceOperationInput,
  ): Promise<BalanceResponseDto>;

  @Transactional()
  async createDeposit({
    userId,
    amount,
    idempotencyKey,
    counterpartyUserId = userId,
    transferId,
  }: BalanceOperationInput): Promise<
    BalanceResponseDto | IdempotentBalanceOperationResult
  > {
    const balanceOperationResult = await this.applyIdempotentBalanceOperation({
      userId,
      counterpartyUserId,
      idempotencyKey,
      operationType: 'deposit',
      amount,
      transferId,
    });
    if (!balanceOperationResult) {
      this.logger.warn(`Deposit failed: user not found userId=${userId}`);
      throw new NotFoundException("User's not found!");
    }

    if (!balanceOperationResult.isReplay) {
      this.logger.log(
        `Deposit applied userId=${userId} amount=${amount} idempotencyKey=${idempotencyKey}`,
      );
    }

    if (transferId) {
      return balanceOperationResult;
    }
    return { balance: balanceOperationResult.operation.resultBalance };
  }

  async createWithdrawal(
    input: BalanceOperationInput & { transferId: string },
  ): Promise<IdempotentBalanceOperationResult>;
  async createWithdrawal(
    input: BalanceOperationInput,
  ): Promise<BalanceResponseDto>;

  @Transactional()
  async createWithdrawal({
    userId,
    amount,
    idempotencyKey,
    counterpartyUserId = userId,
    transferId,
  }: BalanceOperationInput): Promise<
    BalanceResponseDto | IdempotentBalanceOperationResult
  > {
    const balanceOperationResult = await this.applyIdempotentBalanceOperation({
      userId,
      counterpartyUserId,
      idempotencyKey,
      operationType: 'withdrawal',
      amount,
      transferId,
    });
    if (!balanceOperationResult) {
      const user = await this.usersService.findOneBy({ id: userId });
      if (!user) {
        this.logger.warn(`Withdrawal failed: user not found userId=${userId}`);
        throw new NotFoundException("User's not found!");
      }
      this.logger.warn(
        `Withdrawal rejected: insufficient balance userId=${userId} amount=${amount} idempotencyKey=${idempotencyKey}`,
      );
      throw new BadRequestException('Insufficient balance!');
    }

    if (!balanceOperationResult.isReplay) {
      this.logger.log(
        `Withdrawal applied userId=${userId} amount=${amount} idempotencyKey=${idempotencyKey} counterpartyUserId=${counterpartyUserId}`,
      );
    }

    if (transferId) {
      return balanceOperationResult;
    }

    return { balance: balanceOperationResult.operation.resultBalance };
  }

  @Transactional()
  async createTransfer({
    userId,
    counterpartyUserId,
    amount,
    idempotencyKey,
  }: BalanceTransferOperationInput): Promise<BalanceResponseDto> {
    if (userId === counterpartyUserId) {
      this.logger.warn(
        `Transfer rejected: sender and recipient are the same userId=${userId}`,
      );
      throw new BadRequestException('Cannot transfer to yourself!');
    }

    await this.lockTransferUsersForUpdate(userId, counterpartyUserId);

    const transferId = uuidv7();

    const senderWithdrawalResult = await this.createWithdrawal({
      userId,
      amount,
      idempotencyKey,
      counterpartyUserId,
      transferId,
    });

    let recipientDepositResult: IdempotentBalanceOperationResult;

    try {
      recipientDepositResult = await this.createDeposit({
        userId: counterpartyUserId,
        counterpartyUserId: userId,
        amount,
        idempotencyKey,
        transferId,
      });
    } catch (err) {
      if (err instanceof NotFoundException) {
        this.logger.warn(
          `Transfer failed: recipient not found senderUserId=${userId} counterpartyUserId=${counterpartyUserId} amount=${amount}`,
        );
        throw new NotFoundException('Recipient user not found!');
      }
      throw err;
    }

    const isReplayTransfer =
      senderWithdrawalResult.isReplay && recipientDepositResult.isReplay;
    if (isReplayTransfer) {
      this.logger.log(
        `Idempotency replay hit transfer fromUserId=${userId} toUserId=${counterpartyUserId} idempotencyKey=${idempotencyKey}`,
      );
    } else {
      this.logger.log(
        `Transfer completed fromUserId=${userId} toUserId=${counterpartyUserId} amount=${amount} idempotencyKey=${idempotencyKey}`,
      );
    }

    const resolvedTransferId =
      senderWithdrawalResult.operation.transferId ??
      recipientDepositResult.operation.transferId;
    if (!resolvedTransferId) {
      throw new InternalServerErrorException(
        'Transfer operations should always have transferId',
      );
    }

    await this.balanceEventsService.createBalanceEventOutbox({
      eventType: BALANCE_EVENT_TYPE.TRANSFER_SUCCESS,
      senderOperation: {
        ...senderWithdrawalResult.operation,
        transferId: resolvedTransferId,
      },
      recipientOperation: {
        ...recipientDepositResult.operation,
        transferId: resolvedTransferId,
      },
    });

    return { balance: senderWithdrawalResult.operation.resultBalance };
  }

  async getBalance(userId: string): Promise<BalanceResponseDto> {
    const balance = await this.balanceRepository.getBalance(userId);
    if (!balance) {
      throw new NotFoundException("User's not found!");
    }
    return balance;
  }

  private async applyIdempotentBalanceOperation({
    userId,
    counterpartyUserId,
    idempotencyKey,
    operationType,
    amount,
    transferId,
  }: ApplyBalanceOperationInput): Promise<
    IdempotentBalanceOperationResult | undefined
  > {
    const normalizedAmount = this.normalizeAmount(amount);
    const delta =
      operationType === BALANCE_OPERATION.WITHDRAWAL
        ? `-${normalizedAmount}`
        : normalizedAmount;

    await this.balanceOperationsRepository.acquireIdempotencyLock(
      userId,
      idempotencyKey,
    );

    const existingOperation = await this.balanceOperationsRepository.findOneBy({
      userId,
      idempotencyKey,
    });
    if (existingOperation) {
      const hasSamePayload =
        existingOperation.operationType === operationType &&
        this.normalizeAmount(existingOperation.amount) === normalizedAmount &&
        existingOperation.counterpartyUserId === counterpartyUserId;
      if (!hasSamePayload) {
        this.logger.warn(
          `Idempotency conflict userId=${userId} key=${idempotencyKey}: replay with different payload (existing type=${existingOperation.operationType})`,
        );
        throw new ConflictException(
          'Idempotency key already used with different payload!',
        );
      }

      this.logger.log(
        `Idempotency replay hit userId=${userId} key=${idempotencyKey} operationType=${operationType}`,
      );

      return {
        operation: {
          ...existingOperation,
          amount: normalizedAmount,
          transferId: existingOperation.transferId ?? undefined,
        },
        isReplay: true,
      };
    }

    const updatedBalance = await this.balanceRepository.changeBalance(
      userId,
      delta,
    );
    if (!updatedBalance) {
      return;
    }

    const successfulBalanceOperation: SuccessfulBalanceOperation = {
      userId,
      counterpartyUserId,
      idempotencyKey,
      operationType,
      amount: normalizedAmount,
      resultBalance: updatedBalance.balance,
      operationId: uuidv7(),
      transferId,
    };

    await this.saveSuccessfulBalanceOperation(successfulBalanceOperation);

    return {
      operation: successfulBalanceOperation,
      isReplay: false,
    };
  }

  // locking both users in deterministic order.
  // because without sorting, opposite transfers (A->B and B->A) can deadlock
  // tx1 locks A when updating balance in transaction and waits for B
  // while tx2 locks B and waits for A.
  private async lockTransferUsersForUpdate(
    senderUserId: string,
    counterpartyUserId: string,
  ) {
    const [firstUserId, secondUserId] = [senderUserId, counterpartyUserId].sort(
      (a, b) => a.localeCompare(b),
    );

    await this.usersService.lockUserForUpdate(firstUserId);
    await this.usersService.lockUserForUpdate(secondUserId);
  }

  private async saveSuccessfulBalanceOperation(
    operation: SuccessfulBalanceOperation,
  ) {
    try {
      await this.balanceOperationsRepository.save(operation);
    } catch (err) {
      if (
        isDatabaseError(err) &&
        err.code === PostgresErrorCode.UniqueViolation
      ) {
        // (userId, idempotencyKey) unique violation prevented in this.acquireIdempotencyLock
        // so we can safely assume that operationId unique violated
        this.logger.error(
          `Duplicate operationId while saving balance operation`,
        );
        throw new InternalServerErrorException();
      }
      const message = err instanceof Error ? err.message : 'Unknown error';
      throw new Error(
        `Unhandled error when saving balance operation: ${message}`,
        {
          cause: err,
        },
      );
    }
  }

  // preventing cases when first amount is 12 and second is 12.00
  private normalizeAmount(amount: string) {
    const [integer, fraction = ''] = amount.split('.');
    const normalizedInteger = BigInt(integer).toString();
    const normalizedFraction = `${fraction}00`.slice(0, 2);

    return `${normalizedInteger}.${normalizedFraction}`;
  }
}
