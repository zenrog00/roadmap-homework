// value is made constant and taken from process.env
// because in consumer it should be passed to decorator
// and therefore can't be injected
// env variable in validated on startup
export const KAFKA_BALANCE_EVENTS_TOPIC =
  process.env['KAFKA_BALANCE_EVENTS_TOPIC'];
