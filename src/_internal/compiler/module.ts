import { RequestContext } from '~runtime/request-context/module';
import { CompilerError } from './errors';
import type { Middleware, MiddlewareTypes } from '~entities/middleware';
import type { Plugin } from '~entities/plugin/module';
import type { CompilerTypes } from './types';

export namespace Compiler {
  export function merge(
    ...routes: readonly CompilerTypes.ServeRoutes[]
  ): CompilerTypes.ServeRoutes {
    const merged: CompilerTypes.ServeRoutes = {};
    for (const route of routes) {
      for (const [path, methods] of Object.entries(route)) {
        if (Object.hasOwn(merged, path)) {
          throw new CompilerError(`"${path}" already registered;`);
        }
        // @ts-expect-error Minor issues with type narrowing
        merged[path] = methods;
      }
    }
    return merged;
  }

  export function compile(plugin: Plugin): CompilerTypes.ServeRoutes {
    const routes: CompilerTypes.ServeRoutes = {};
    for (const middleware of plugin.middlewares) {
      // @ts-expect-error Minor issues with type narrowing
      (routes[middleware.path] ??= {})[middleware.method] = _compileRoute(plugin);
    }
    return routes;
  }

  function _compileRoute(plugin: Plugin): CompilerTypes.ServeHandler {
    const middlewares: Middleware[] = [...plugin.middlewares];
    const composer: CompilerTypes.Composer = _composeMiddlewares(middlewares);
    const code: string = _generateCode(composer);
    const { params, args } = _createSegments(composer);
    // oxlint-disable-next-line typescript/no-unsafe-return typescript/no-unsafe-call
    return new Function(...params, code)(RequestContext, plugin, ...args);
  }

  function _composeMiddlewares(middlewares: readonly Middleware[]): CompilerTypes.Composer {
    const composer: CompilerTypes.Composer = { onRequest: [], onResponse: [], onError: [] };
    for (const middleware of middlewares) {
      if (middleware.hook === 'onRequest') {
        composer.onRequest.push(middleware);
      } else if (middleware.hook === 'onResponse') {
        composer.onResponse.push(middleware);
      } else {
        composer.onError.push(middleware);
      }
    }
    return composer;
  }

  function _generateCode(composer: CompilerTypes.Composer): string {
    const isAsync: boolean = _isSomeMiddlewareAsync(composer);
    const body: string = _generateBody(composer);
    return `return ${isAsync ? 'async ' : ''}(request, server) => {\n${body}\n};\n`;
  }

  function _isSomeMiddlewareAsync({
    onRequest,
    onResponse,
    onError
  }: CompilerTypes.Composer): boolean {
    for (const middleware of [...onRequest, ...onResponse, ...onError]) {
      if (middleware.mode === 'async') {
        return true;
      }
    }
    return false;
  }

  function _generateBody({ onRequest, onResponse, onError }: CompilerTypes.Composer): string {
    const onResponseOffset: number = onRequest.length;
    const onErrorOffset: number = onResponseOffset + onResponse.length;
    const lines: string[] = [
      'const rc = new RC({ app, request, server });',
      'try {',
      _generateCalls(onRequest, 0),
      _generateCalls(onResponse, onResponseOffset),
      'return rc.build();',
      '} catch (e) {',
      'rc.caught = e;',
      _generateCalls(onError, onErrorOffset),
      `return rc.error.response.build();`,
      '}'
    ];
    return lines.filter(Boolean).join('\n');
  }

  function _generateCalls(middlewares: readonly Middleware[], offset: number): string {
    const calls: string[] = middlewares.map((middleware: Middleware, id: number): string =>
      _generateCall(offset + id, middleware)
    );
    return calls.join('\n');
  }

  function _generateCall(id: number, middleware: Middleware): string {
    const { mode, flow } = middleware;
    const awaitPrefix: '' | 'await ' = mode === 'async' ? 'await ' : '';
    const name = `middleware${id}`;
    if (flow === 'pass') {
      return `${awaitPrefix}${name}(rc);`;
    }
    return (
      `const ${name}_r = ${awaitPrefix}${name}(rc);\n`
      + `if (${name}_r instanceof Response) return ${name}_r;`
    );
  }

  function _createSegments({
    onRequest,
    onResponse,
    onError
  }: CompilerTypes.Composer): CompilerTypes.Segments {
    const segments: [string[], MiddlewareTypes.Handler[]] = [[], []];
    for (const [id, middleware] of Object.entries([...onRequest, ...onResponse, ...onError])) {
      segments[0].push(`middleware${id}`);
      segments[1].push(middleware.handler);
    }
    return { params: ['RC', 'app', ...segments[0]], args: segments[1] };
  }
}
