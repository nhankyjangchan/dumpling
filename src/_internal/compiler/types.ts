import type { Middleware, MiddlewareTypes } from '~entities/middleware';
import type { RequestContextTypes } from '~runtime/request-context/types';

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
