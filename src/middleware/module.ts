import type { MiddlewareTypes } from './types';

export class Middleware {
  readonly #name: MiddlewareTypes.Name;
  readonly #hook: MiddlewareTypes.Hook;
  readonly #mode: MiddlewareTypes.Mode;
  readonly #flow: MiddlewareTypes.Flow;
  readonly #prefix: MiddlewareTypes.Prefix;
  readonly #method: MiddlewareTypes.Method;
  readonly #handler: MiddlewareTypes.Handler;

  public constructor(init: MiddlewareTypes.Init) {
    this.#name = init.name;
    this.#hook = init.hook;
    this.#mode = init.mode;
    this.#flow = init.flow;
    this.#prefix = init.prefix;
    this.#method = init.method;
    this.#handler = init.handler;
  }

  public get name(): MiddlewareTypes.Name {
    return this.#name;
  }

  public get hook(): MiddlewareTypes.Hook {
    return this.#hook;
  }

  public get mode(): MiddlewareTypes.Mode {
    return this.#mode;
  }

  public get flow(): MiddlewareTypes.Flow {
    return this.#flow;
  }

  public get prefix(): MiddlewareTypes.Prefix {
    return this.#prefix;
  }

  public get method(): MiddlewareTypes.Method {
    return this.#method;
  }

  public get handler(): MiddlewareTypes.Handler {
    return this.#handler;
  }
}
