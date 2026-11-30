import type { Middleware, MiddlewareTypes } from '~middleware/index';
import type { RequestContextTypes } from '~request-context/index';

export namespace CompilerTypes {
  export type ServeRoutes = Bun.Serve.Routes<
    RequestContextTypes.WebSocketData,
    MiddlewareTypes.Path
  >;

  export type ServeHandler = Bun.Serve.Handler<
    Bun.BunRequest,
    Bun.Server<RequestContextTypes.WebSocketData>,
    Response | undefined
  >;

  export interface Composer {
    readonly onRequest: Middleware[];
    readonly onResponse: Middleware[];
    readonly onError: Middleware[];
  }

  export interface Segments {
    readonly params: string[];
    readonly args: MiddlewareTypes.Handler[];
  }
}
