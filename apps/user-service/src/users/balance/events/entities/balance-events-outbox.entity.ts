import {
  Column,
  Entity,
  PrimaryColumn,
  CreateDateColumn,
  Check,
} from 'typeorm';
import {
  BALANCE_EVENT_TYPE,
  BALANCE_EVENTS_OUTBOX_STATUS,
  type BalanceEventPayload,
  type BalanceEventType,
  type BalanceEventsOutboxStatus,
} from '@app/balance/events/types';

function generateEventTypeCheckValues() {
  return `${Object.values(BALANCE_EVENT_TYPE)
    .map((eventType) => `'${eventType}'`)
    .join(',')}`;
}

function generateOutboxStatusCheckValues() {
  return `${Object.values(BALANCE_EVENTS_OUTBOX_STATUS)
    .map((status) => `'${status}'`)
    .join(',')}`;
}

@Entity({ name: 'balance_events_outbox' })
@Check(`"eventType" in (${generateEventTypeCheckValues()})`)
@Check(`"attempts" >= 0`)
@Check(`"status" in (${generateOutboxStatusCheckValues()})`)
export class BalanceEventsOutbox {
  @PrimaryColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 32 })
  eventType: BalanceEventType;

  // id of related balance operation
  // could be either balance_operations.operationId for deposit/withdrawal
  // or balance_operation.transferId for transfers
  // current implementation supports only transfer notifications
  @Column()
  aggregateId: string;

  @Column('jsonb')
  payload: BalanceEventPayload;

  @Column({ default: 0 })
  attempts: number;

  @Column({
    type: 'varchar',
    length: 16,
    default: BALANCE_EVENTS_OUTBOX_STATUS.PENDING,
  })
  status: BalanceEventsOutboxStatus;

  @Column({ type: 'timestamp with time zone', nullable: true })
  lockedAt: Date | null;

  @CreateDateColumn({ type: 'timestamp with time zone', select: false })
  createdAt: Date;

  @Column({ type: 'timestamp with time zone', nullable: true })
  publishedAt: Date | null;
}
