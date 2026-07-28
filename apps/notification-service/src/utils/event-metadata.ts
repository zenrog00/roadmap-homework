export interface EventMetadata {
  eventType: string;
  eventId: string;
}

export function extractEventMetadata(payload: unknown): EventMetadata {
  if (typeof payload !== 'object' || payload === null) {
    return { eventType: 'unknown', eventId: 'unknown' };
  }

  const eventType =
    'eventType' in payload && typeof payload.eventType === 'string'
      ? payload.eventType
      : 'unknown';
  const eventId =
    'eventId' in payload && typeof payload.eventId === 'string'
      ? payload.eventId
      : 'unknown';

  return { eventType, eventId };
}
