import type { RequestContextTypes } from './types';

export class RequestContextError extends Error {
  readonly #response: Response;

  public constructor(init?: RequestContextTypes.ResponseInit) {
    const { status = 500, body = null, ...rest } = init ?? {};
    super(`Request context error with status ${status}`);
    this.name = 'RequestContextError';
    this.#response = new Response(body, { status, ...rest });
  }

  public get response(): Response {
    return this.#response;
  }
}
