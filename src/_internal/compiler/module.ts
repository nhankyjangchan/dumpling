import { Shared, type SharedTypes } from '~internal/shared';
import { RequestContext } from '~runtime/request-context/module';
import { CompilerError } from './errors';
import type { Middleware, MiddlewareTypes } from '~entities/middleware';
import type { Plugin } from '~entities/plugin/module';
import type { CompilerTypes } from './types';

export namespace Compiler {
  type Dictionary = SharedTypes.Dictionary;
  type ServeRoutes = CompilerTypes.ServeRoutes;
  type Composer = CompilerTypes.Composer;
  type ServeHandler = CompilerTypes.ServeHandler;
  type Segments = CompilerTypes.Segments;
  type MiddlewareMap = Map<string, Middleware[]>;
  type Middlewares = readonly Middleware[];

  export function merge(...routes: readonly ServeRoutes[]): ServeRoutes {
    const merged: Dictionary = {};
    for (const route of routes) {
      _mergeEachRoute(merged, route);
    }
    return merged as ServeRoutes;
  }

  function _mergeEachRoute(merged: Dictionary, route: ServeRoutes): void {
    for (const [path, routeValue] of Object.entries(route)) {
      const existing = merged[path];
      if (existing === undefined) {
        merged[path] = { ...routeValue };
        continue;
      }
      if (!_isMethodMap(existing) || !_isMethodMap(routeValue)) {
        throw new CompilerError(`"${path}" is registered both as ALL and as specific methods;`);
      }
      _mergeMethodsInto(existing, routeValue, path);
    }
  }

  function _isMethodMap(input: unknown): input is Dictionary {
    return typeof input !== 'function';
  }

  function _mergeMethodsInto(target: Dictionary, source: Dictionary, path: string): void {
    for (const [method, handler] of Object.entries(source)) {
      if (Shared.hasOwn(target, method)) {
        throw new CompilerError(`"${method} ${path}" already registered;`);
      }
      target[method] = handler;
    }
  }

  export function compile(plugin: Plugin): ServeRoutes {
    const pathMap: MiddlewareMap = _createPathMap(plugin);
    return _compileRoutes(pathMap, plugin);
  }

  function _createPathMap(plugin: Plugin): MiddlewareMap {
    const pathMap: MiddlewareMap = new Map();
    for (const middleware of plugin.middlewares) {
      let list: Middleware[] | undefined = pathMap.get(middleware.path);
      if (list === undefined) {
        pathMap.set(middleware.path, (list = []));
      }
      list.push(middleware);
    }
    return pathMap;
  }

  function _compileRoutes(pathMap: MiddlewareMap, plugin: Plugin): ServeRoutes {
    const routes: Dictionary = {};
    for (const [path, middlewares] of pathMap) {
      const [allList, methodMap] = _createMethodMaps(middlewares);
      if (allList.length > 0) {
        if (methodMap.size > 0) {
          throw new CompilerError(`"${path}" mixes ALL with specific methods;`);
        }
        routes[path] = _compileHandler(plugin, allList);
        continue;
      }
      const handlers: Dictionary = {};
      for (const [method, list] of methodMap) {
        handlers[method] = _compileHandler(plugin, list);
      }
      routes[path] = handlers;
    }
    return routes as ServeRoutes;
  }

  function _createMethodMaps(middlewares: Middlewares): [Middlewares, MiddlewareMap] {
    const allList: Middleware[] = [];
    const methodMap: MiddlewareMap = new Map();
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

  function _compileHandler(plugin: Plugin, middlewares: Middlewares): ServeHandler {
    const composer: Composer = _composeMiddlewares(middlewares);
    const code: string = _generateCode(composer);
    const { params, args } = _createSegments(composer);
    // oxlint-disable-next-line typescript/no-unsafe-return typescript/no-unsafe-call
    return new Function(...params, code)(RequestContext, plugin, ...args);
  }

  function _composeMiddlewares(middlewares: Middlewares): Composer {
    const composer: Composer = { onRequest: [], onResponse: [], onError: [] };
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

  function _generateCode(composer: Composer): string {
    const isAsync: boolean = _isSomeMiddlewareAsync(composer);
    const body: string = _generateBody(composer);
    return `return ${isAsync ? 'async ' : ''}(request, server) => {\n${body}\n};\n`;
  }

  function _isSomeMiddlewareAsync(composer: Composer): boolean {
    const { onRequest, onResponse, onError } = composer;
    for (const middleware of [...onRequest, ...onResponse, ...onError]) {
      if (middleware.mode === 'async') {
        return true;
      }
    }
    return false;
  }

  function _generateBody({ onRequest, onResponse, onError }: Composer): string {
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

  function _generateCalls(middlewares: Middlewares, offset: number): string {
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

  function _createSegments({ onRequest, onResponse, onError }: Composer): Segments {
    const params: string[] = ['RequestContext', 'app'];
    const args: MiddlewareTypes.Handler[] = [];
    for (const [id, middleware] of Object.entries([...onRequest, ...onResponse, ...onError])) {
      params.push(`middleware${id}`);
      args.push(middleware.handler);
    }
    return { params, args };
  }
}
