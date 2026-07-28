import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import {
  BALANCE_EVENTS_OUTBOX_STATUS,
  type BalanceEventPayload,
  type BalanceEventsOutboxStatus,
} from '@app/balance/events/types';
import { Document } from 'mongoose';

@Schema({
  collection: 'balance',
  timestamps: { createdAt: 'createdAt', updatedAt: false },
})
export class BalanceNotification {
  @Prop({ required: true, unique: true, index: true })
  notificationId: string;

  @Prop({ required: true, index: true })
  userId: string;

  @Prop({ type: Object, required: true })
  payload: BalanceEventPayload;

  @Prop({ required: true })
  message: string;

  @Prop({ type: Number, required: true, default: 0, min: 0 })
  attempts: number;

  @Prop({
    type: String,
    required: true,
    default: BALANCE_EVENTS_OUTBOX_STATUS.PENDING,
    enum: Object.values(BALANCE_EVENTS_OUTBOX_STATUS),
  })
  status: BalanceEventsOutboxStatus;

  @Prop({ type: Date, default: null })
  lockedAt: Date | null;

  @Prop({ type: Date, default: null })
  publishedAt: Date | null;

  createdAt: Date;
}

export type BalanceNotificationDocument = BalanceNotification & Document;
export const BalanceNotificationSchema =
  SchemaFactory.createForClass(BalanceNotification);

BalanceNotificationSchema.index({ status: 1, createdAt: 1 });
BalanceNotificationSchema.index({ status: 1, lockedAt: 1 });
