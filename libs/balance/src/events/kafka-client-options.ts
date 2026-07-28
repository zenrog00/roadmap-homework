import { KafkaOptions, Transport } from '@nestjs/microservices';

export function createSharedKafkaTransportOptions(
  host: string,
  port: number,
  clientId: string,
): KafkaOptions['options'] {
  const kafkaBroker = `${host}:${port}`;

  return {
    client: {
      clientId: clientId,
      brokers: [kafkaBroker],
    },
  };
}

export function createKafkaClientOptions(
  options: KafkaOptions['options'],
): KafkaOptions {
  return {
    transport: Transport.KAFKA,
    options,
  };
}
