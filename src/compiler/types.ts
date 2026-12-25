import type { Middleware, MiddlewareTypes } from '~middleware/index';
import type { RequestContextTypes } from '~request-context/index';

export namespace CompilerTypes {
  export type ServeRoutes = Record<string, RouteObject | RouteHandler>;
  export type RouteObject = Record<Exclude<MiddlewareTypes.Method, 'ALL'>, RouteHandler>;
  export type RouteHandler = (
    request: Bun.BunRequest,
    server: Bun.Server<RequestContextTypes.WebSocketData>
  ) => MaybeResponse | Promise<MaybeResponse>;

  type MaybeResponse = Response | undefined;
}

export namespace $Types {
  export interface Composer {
    readonly onRequest: Middleware[];
    readonly onResponse: Middleware[];
    readonly onError: Middleware[];
  }

  export interface Segments {
    readonly params: string[];
    readonly args: MiddlewareTypes.Handler[];
  }

  export type MiddlewareMap = Map<string, Middleware[]>;
}
