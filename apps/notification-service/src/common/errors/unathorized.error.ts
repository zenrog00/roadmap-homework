export class UnathorizedError extends Error {
  constructor(message = 'Unathorized') {
    super(message);
    this.name = 'UnathorizedError';
  }
}
