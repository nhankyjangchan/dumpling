import { OutgoingResponse, type OutgoingResponseTypes } from '~runtime/outgoing-response';
import { RequestContextError } from './errors';
import type { Plugin } from '~entities/plugin/module';
import type { RequestContextTypes } from './types';

export class RequestContext {
  readonly #app: Plugin;
  readonly #server: Bun.Server<RequestContextTypes.WebSocketData>;
  readonly #request: Bun.BunRequest<string>;

  #response?: OutgoingResponse;
  #error?: RequestContextError;
  #state?: RequestContextTypes.State;

  public shouldBuild: boolean = true;
  public caught?: unknown;

  public constructor(init: RequestContextTypes.Init) {
    this.#app = init.app;
    this.#server = init.server;
    this.#request = init.request;
  }

  public get app(): Plugin {
    return this.#app;
  }

  public get server(): Bun.Server<RequestContextTypes.WebSocketData> {
    return this.#server;
  }

  public get request(): Bun.BunRequest<string> {
    return this.#request;
  }

  public get response(): OutgoingResponse {
    return (this.#response ??= new OutgoingResponse());
  }

  public get error(): RequestContextError {
    return (this.#error ??= new RequestContextError());
  }

  public get state(): RequestContextTypes.State {
    return (this.#state ??= {});
  }

  public set state(state: RequestContextTypes.State) {
    this.#state = state;
  }

  public is(type: Lowercase<string>): boolean {
    const contentType: string | null = this.#request.headers.get('content-type');
    return contentType?.toLowerCase().includes(type) ?? false;
  }

  public raise(init?: OutgoingResponseTypes.Init): never {
    this.#error ??= new RequestContextError(init);
    throw this.#error;
  }

  public build(): Response | undefined {
    if (!this.shouldBuild) {
      return undefined;
    }
    return this.response.build();
  }
}
