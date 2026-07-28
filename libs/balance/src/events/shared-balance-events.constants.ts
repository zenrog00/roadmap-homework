// KAFKA_BALANCE_EVENTS_TOPIC env var is loaded through process.env
// so it can be used in consumer @EventPattern decorator;
// to be sure that process.env initialized before assigning it to KAFKA_BALANCE_EVENTS_TOPIC
// we need to load process.env with dotenv
import * as dotenv from 'dotenv';
dotenv.config();

// value is made constant and taken from process.env
// because in consumer it should be passed to decorator
// and therefore can't be injected
// env variable in validated on startup
export const KAFKA_BALANCE_EVENTS_TOPIC =
  process.env['KAFKA_BALANCE_EVENTS_TOPIC'];

export const KAFKA_BALANCE_EVENTS_DLQ_TOPIC =
  process.env['KAFKA_BALANCE_EVENTS_DLQ_TOPIC'];
