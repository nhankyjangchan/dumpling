import { Guards } from '~guards/module';
import { RequestContext } from '~request-context/module';
import { CompilerError } from './errors';
import type { Middleware, MiddlewareTypes } from '~middleware/index';
import type { Plugin } from '~plugin/module';
import type { CompilerTypes, $Types } from './types';

export namespace Compiler {
  const ALLOWED_METHODS = new Set(['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'HEAD', 'OPTIONS']);

  export function merge(
    ...serveRoutes: readonly CompilerTypes.ServeRoutes[]
  ): CompilerTypes.ServeRoutes {
    const merged: CompilerTypes.ServeRoutes = {};
    for (const routes of serveRoutes) {
      _mergeEachRoute(merged, routes);
    }
    return merged;
  }

  function _mergeEachRoute(
    merged: CompilerTypes.ServeRoutes,
    routes: CompilerTypes.ServeRoutes
  ): void {
    for (const [path, handlerOrObject] of Object.entries(routes)) {
      const existing = merged[path];
      if (existing === undefined) {
        merged[path] = handlerOrObject;
        continue;
      }
      if (!_isMethodMap(existing) || !_isMethodMap(handlerOrObject)) {
        throw new CompilerError(`"${path}" is registered both as ALL and as specific methods;`);
      }
      _mergeMethodsInto(existing, handlerOrObject, path);
    }
  }

  function _isMethodMap(input: unknown): input is CompilerTypes.RouteObject {
    return Guards.isPlainObject(input);
  }

  function _mergeMethodsInto(
    target: CompilerTypes.RouteObject,
    source: CompilerTypes.RouteObject,
    path: string
  ): void {
    for (const [method, handler] of Object.entries(source)) {
      if (Object.hasOwn(target, method)) {
        throw new CompilerError(`"${method} ${path}" already registered;`);
      }
      _isAllowedMethod(method);
      target[method] = handler;
    }
  }

  function _isAllowedMethod(
    input: string
  ): asserts input is Exclude<MiddlewareTypes.Method, 'ALL'> {
    if (ALLOWED_METHODS.has(input)) {
      return;
    }
    throw new CompilerError(`Middleware method "${input}" not allowed;`);
  }

  export function compile(plugin: Plugin): CompilerTypes.ServeRoutes {
    const pathMap: $Types.PathMap = _createPathMap(plugin);
    return _compileRoutes(pathMap, plugin);
  }

  function _createPathMap(plugin: Plugin): $Types.PathMap {
    const pathMap: $Types.PathMap = new Map();
    const pluginPrefix: string = _normalizePluginPrefix(plugin.prefix);
    for (const middleware of plugin.middlewares) {
      const fullPath: string = pluginPrefix + middleware.prefix;
      let list: Middleware[] | undefined = pathMap.get(fullPath);
      if (list === undefined) {
        pathMap.set(fullPath, (list = []));
      }
      list.push(middleware);
    }
    return pathMap;
  }

  function _normalizePluginPrefix(prefix: string): string {
    const trimmed: string = prefix.trim();
    if (trimmed === '/' || !trimmed.startsWith('/')) {
      return '';
    }
    return trimmed;
  }

  function _compileRoutes(pathMap: $Types.PathMap, plugin: Plugin): CompilerTypes.ServeRoutes {
    const routes: CompilerTypes.ServeRoutes = {};
    for (const [path, middlewares] of pathMap) {
      const [allList, methodMap] = _createMethodMaps(middlewares);
      if (allList.length > 0) {
        if (methodMap.size > 0) {
          throw new CompilerError(`"${path}" mixes ALL with specific methods;`);
        }
        routes[path] = _compileHandler(plugin, allList);
        continue;
      }
      const handlers: CompilerTypes.RouteObject = {};
      for (const [method, list] of methodMap) {
        handlers[method] = _compileHandler(plugin, list);
      }
      routes[path] = handlers;
    }
    return routes;
  }

  function _createMethodMaps(middlewares: readonly Middleware[]): $Types.MiddlewareMaps {
    const allList: Middleware[] = [];
    const methodMap: $Types.MiddlewareMap = new Map();
    for (const middleware of middlewares) {
      if (middleware.method === 'ALL') {
        allList.push(middleware);
        continue;
      }
      let list: Middleware[] | undefined = methodMap.get(middleware.method);
      if (list === undefined) {
        methodMap.set(middleware.method, (list = []));
      }
      list.push(middleware);
    }
    return [allList, methodMap] as const;
  }

  function _compileHandler(
    plugin: Plugin,
    middlewares: readonly Middleware[]
  ): CompilerTypes.RouteHandler {
    const composer: $Types.Composer = _composeMiddlewares(middlewares);
    const code: string = _generateCode(composer);
    const { params, args } = _createSegments(composer);
    // oxlint-disable-next-line typescript/no-unsafe-return typescript/no-unsafe-call
    return new Function(...params, code)(RequestContext, plugin, ...args);
  }

  function _composeMiddlewares(middlewares: readonly Middleware[]): $Types.Composer {
    const composer: $Types.Composer = { onRequest: [], onResponse: [], onError: [] };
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

  function _generateCode(composer: $Types.Composer): string {
    const isAsync: boolean = _isSomeMiddlewareAsync(composer);
    const body: string = _generateBody(composer);
    return `return ${isAsync ? 'async ' : ''}(request, server) => {\n${body}\n};\n`;
  }

  function _isSomeMiddlewareAsync(composer: $Types.Composer): boolean {
    const { onRequest, onResponse, onError } = composer;
    for (const middleware of [...onRequest, ...onResponse, ...onError]) {
      if (middleware.mode === 'async') {
        return true;
      }
    }
    return false;
  }

  function _generateBody({ onRequest, onResponse, onError }: $Types.Composer): string {
    const onResponseOffset: number = onRequest.length;
    const onErrorOffset: number = onResponseOffset + onResponse.length;
    const lines: string[] = [
      'const rc = new RequestContext({ app, request, server });',
      'try {',
      _generateCalls(onRequest, 0),
      _generateCalls(onResponse, onResponseOffset),
      'return rc.build({ status: 200 });',
      '} catch (e) {',
      'rc.caught = e;',
      _generateCalls(onError, onErrorOffset),
      `return rc.build({ status: 500 });`,
      '}'
    ];
    return lines.filter(Boolean).join('\n');
  }

  function _generateCalls(middlewares: readonly Middleware[], offset: number): string {
    return middlewares
      .map((middleware: Middleware, id: number): string => {
        return _generateCall(offset + id, middleware);
      })
      .join('\n');
  }

  function _generateCall(id: number, { mode, flow }: Middleware): string {
    const awaitPrefix: '' | 'await ' = mode === 'async' ? 'await ' : '';
    const name: string = `middleware${id}`;
    if (flow === 'pass') {
      return `${awaitPrefix}${name}(rc);`;
    }
    return (
      `const ${name}_r = ${awaitPrefix}${name}(rc);\n`
      + `if (${name}_r instanceof Response) return ${name}_r;`
    );
  }

  function _createSegments({ onRequest, onResponse, onError }: $Types.Composer): $Types.Segments {
    const params: string[] = ['RequestContext', 'app'];
    const args: MiddlewareTypes.Handler[] = [];
    for (const [id, middleware] of Object.entries([...onRequest, ...onResponse, ...onError])) {
      params.push(`middleware${id}`);
      args.push(middleware.handler);
    }
    return { params, args };
  }
}
