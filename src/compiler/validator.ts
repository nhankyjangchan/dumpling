import { Guards } from '~guards/module';
import { CompilerError } from './errors';
import type { GuardsTypes } from '~guards/types';
import type { CompilerTypes } from './types';

export namespace CompilerValidator {
  const OK = '';
  const EOL = '~/e';
  const CODE = 'COMPILER::';
  const ALLOWED_METHODS = new Set(['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'HEAD', 'OPTIONS']);

  export function assertServeRoutes(input: unknown): asserts input is CompilerTypes.ServeRoutes {
    Guards.assertPlainObject(input, 'ServeRoutes must be a plain object');
    let messages: string = '';
    for (const path of Object.keys(input)) {
      messages += _checkEachRoute(input, path);
    }
    if (messages.length > 0) {
      const message: string = messages.split(EOL).join('\n');
      throw new CompilerError(message);
    }
  }

  function _checkEachRoute(route: GuardsTypes.PlainObject, path: string): string {
    if (!path.startsWith('/') || path.endsWith('/')) {
      return CODE + `Invalid path "${path}" format;` + EOL;
    }
    const handlerOrObject: unknown = route[path];
    if (typeof handlerOrObject === 'function') {
      return OK;
    }
    if (!Guards.isPlainObject(handlerOrObject)) {
      return CODE + 'ServeRoute must be a function or a plain object;' + EOL;
    }
    let messages: string = '';
    for (const method of Object.keys(handlerOrObject)) {
      messages += _checkEachMethod(handlerOrObject, method);
    }
    return messages;
  }

  function _checkEachMethod(routeObject: GuardsTypes.PlainObject, method: string): string {
    if (!ALLOWED_METHODS.has(method)) {
      return CODE + `Method "${method}" not supports;` + EOL;
    }
    if (typeof routeObject[method] !== 'function') {
      return CODE + 'RouteHandler must be a function;' + EOL;
    }
    return OK;
  }
}
