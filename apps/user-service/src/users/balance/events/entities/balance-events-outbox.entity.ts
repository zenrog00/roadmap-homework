import {
  BeforeInsert,
  Column,
  Entity,
  PrimaryColumn,
  CreateDateColumn,
  Check,
} from 'typeorm';
import { v7 as uuidv7 } from 'uuid';
import {
  BALANCE_EVENT_TYPE,
  type BalanceEventPayload,
  type BalanceEventType,
} from '../types';

function generateEventTypeCheckValues() {
  return `${Object.values(BALANCE_EVENT_TYPE)
    .map((eventType) => `'${eventType}'`)
    .join(',')}`;
}

@Entity({ name: 'balance_events_outbox' })
@Check(`"eventType" in (${generateEventTypeCheckValues()})`)
@Check(`"attempts" >= 0`)
export class BalanceEventsOutbox {
  @PrimaryColumn('uuid')
  id: string;

  @BeforeInsert()
  generateId() {
    if (!this.id) {
      this.id = uuidv7();
    }
  }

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

  @CreateDateColumn({ type: 'timestamp with time zone', select: false })
  createdAt: Date;

  @Column({ type: 'timestamp with time zone', nullable: true })
  publishedAt: Date | null;
}
