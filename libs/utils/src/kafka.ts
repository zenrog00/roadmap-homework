import { KafkaContext } from '@nestjs/microservices';

export async function commitKafkaOffset(ctx: KafkaContext) {
  const { offset } = ctx.getMessage();
  const partition = ctx.getPartition();
  const topic = ctx.getTopic();
  const consumer = ctx.getConsumer();
  await consumer.commitOffsets([{ topic, partition, offset }]);
}
