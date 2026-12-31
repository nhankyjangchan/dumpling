import { Guards } from '~guards/module';
import type { CompilerTypes } from '~compiler/types';

export namespace Utility {
  export function routeHandlerToString(
    routes: CompilerTypes.ServeRoutes,
    path: string,
    method?: CompilerTypes.AllowedHandlerMethod
  ): string {
    if (typeof routes[path] === 'function') {
      return routes[path].toString();
    }
    if (method) {
      return _handlerWithMethodToString(routes, path, method);
    }
    throw new TypeError(`"${path}" must be a function or a plain object;`);
  }

  function _handlerWithMethodToString(
    routes: CompilerTypes.ServeRoutes,
    path: string,
    method: CompilerTypes.AllowedHandlerMethod
  ): string {
    Guards.assertPlainObject(routes[path], `"${path}" must be a plain object;`);
    Guards.assertFunction(routes[path][method], `"${method} ${path}" must be a function;`);
    return routes[path][method].toString();
  }
}
