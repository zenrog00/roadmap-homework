import { KafkaContext } from '@nestjs/microservices';

export interface KafkaContextMetadata {
  topic: string;
  partition: number;
  offset: string;
}

export function getKafkaContextMetadata(
  ctx: KafkaContext,
): KafkaContextMetadata {
  const { offset } = ctx.getMessage();
  const partition = ctx.getPartition();
  const topic = ctx.getTopic();

  return {
    topic,
    partition,
    offset,
  };
}

export async function commitKafkaOffset(ctx: KafkaContext) {
  const { topic, partition, offset } = getKafkaContextMetadata(ctx);
  const consumer = ctx.getConsumer();
  await consumer.commitOffsets([{ topic, partition, offset }]);
}
