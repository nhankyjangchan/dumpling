import type { Middleware, MiddlewareTypes } from '~middleware/index';
import type { RequestContextTypes } from '~request-context/types';
import type { UtilityTypes } from '~utility/types';

export namespace CompilerTypes {
  export type ServeRoutes = Record<string, RouteObject | RouteHandler>;
  export type RouteObject = Partial<Record<AllowedHandlerMethod, RouteHandler>>;
  export type RouteHandler = (
    request: Bun.BunRequest,
    server: Bun.Server<RequestContextTypes.WebSocketData>
  ) => UtilityTypes.MaybeResponse | Promise<UtilityTypes.MaybeResponse>;

  export type AllowedHandlerMethod = Exclude<MiddlewareTypes.Method, 'ALL'>;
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

  export type PathMap = Map<string, Middleware[]>;
  export type MiddlewareMap = Map<CompilerTypes.AllowedHandlerMethod, Middleware[]>;
  export type MiddlewareMaps = [readonly Middleware[], $Types.MiddlewareMap];
}
