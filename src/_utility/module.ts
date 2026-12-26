import { Guards } from '~guards/module';
import type { CompilerTypes } from '~compiler/types';

export namespace Utility {
  export function routesToString(routes: CompilerTypes.ServeRoutes, path: string): string {
    if (typeof routes[path] === 'object' || typeof routes[path] === 'function') {
      return routes[path].toString();
    }
    throw new TypeError(`"${path}" must be a function or a plain object;`);
  }

  export function routeHandlerToString(
    routes: CompilerTypes.ServeRoutes,
    path: string,
    method: CompilerTypes.AllowedHandlerMethod
  ): string {
    Guards.assertPlainObject(routes[path], `"${path}" must be a plain object;`);
    Guards.assertFunction(routes[path][method], `"${method} ${path}" must be a function;`);
    return routes[path][method].toString();
  }
}
