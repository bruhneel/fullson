// Error with an HTTP status; errorHandler turns it into { message, errors? }.
export class HttpError extends Error {
  constructor(status, message, errors) {
    super(message);
    this.status = status;
    if (errors) this.errors = errors;
  }
}

export const notFound = (what = 'Record') => new HttpError(404, `${what} not found.`);
