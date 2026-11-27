import { OutgoingResponse, type OutgoingResponseTypes } from '~runtime/outgoing-response';

export class RequestContextError extends Error {
  readonly #response: OutgoingResponse;

  public constructor(init: OutgoingResponseTypes.Init = {}) {
    super(init.statusText ?? 'Internal Server Error');
    this.name = 'RequestContextError';
    this.#response = new OutgoingResponse({ status: 500, ...init });
  }

  public get response(): OutgoingResponse {
    return this.#response;
  }
}
