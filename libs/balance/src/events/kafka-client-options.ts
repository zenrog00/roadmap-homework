import { ClientProvider, KafkaOptions, Transport } from '@nestjs/microservices';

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

export function createKafkaClient(
  options: KafkaOptions['options'],
): ClientProvider {
  return {
    transport: Transport.KAFKA,
    options,
  };
}
