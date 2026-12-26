import { Compiler, type CompilerTypes } from '~compiler/index';
import { Middleware, MiddlewareValidator, type MiddlewareTypes } from '~middleware/index';
import { Plugin, PluginValidator, type PluginTypes } from '~plugin/index';
import { Utility } from '~utility/module';
import type { FactoryTypes } from './types';

export namespace Factory {
  export function defineMiddleware(init: MiddlewareTypes.Init): Middleware {
    MiddlewareValidator.assertInit(init);
    return new Middleware(init);
  }

  export function assertMiddleware(input: unknown): asserts input is Middleware {
    MiddlewareValidator.assertInstance(input);
  }

  export function assertMiddlewareInit(input: unknown): asserts input is MiddlewareTypes.Init {
    MiddlewareValidator.assertInit(input);
  }

  export function isMiddleware(input: unknown): input is Middleware {
    try {
      return MiddlewareValidator.assertInstance(input) === undefined;
    } catch {
      return false;
    }
  }

  export function isMiddlewareInit(input: unknown): input is MiddlewareTypes.Init {
    try {
      return MiddlewareValidator.assertInit(input) === undefined;
    } catch {
      return false;
    }
  }

  export function definePlugin(init: PluginTypes.Init): Plugin {
    PluginValidator.assertInit(init);
    return new Plugin(init);
  }

  export function assertPlugin(input: unknown): asserts input is Plugin {
    PluginValidator.assertInstance(input);
  }

  export function assertPluginInit(input: unknown): asserts input is PluginTypes.Init {
    PluginValidator.assertInit(input);
  }

  export function isPlugin(input: unknown): input is Plugin {
    try {
      return PluginValidator.assertInstance(input) === undefined;
    } catch {
      return false;
    }
  }

  export function isPluginInit(input: unknown): input is PluginTypes.Init {
    try {
      return PluginValidator.assertInit(input) === undefined;
    } catch {
      return false;
    }
  }

  export function attempt<Output>(fn: () => Output): FactoryTypes.Attempt<Output> {
    try {
      return { ok: true, output: fn() };
    } catch (error: unknown) {
      return { ok: false, caught: error };
    }
  }

  export function routesToString(routes: CompilerTypes.ServeRoutes, path: string): string {
    return Utility.routesToString(routes, path);
  }

  export function routeHandlerToString(
    routes: CompilerTypes.ServeRoutes,
    path: string,
    method: CompilerTypes.AllowedHandlerMethod
  ): string {
    return Utility.routeHandlerToString(routes, path, method);
  }

  export function mergeRoutes(...routes: CompilerTypes.ServeRoutes[]): CompilerTypes.ServeRoutes {
    return Compiler.merge(...routes);
  }

  export function compileRoutes(plugin: Plugin): CompilerTypes.ServeRoutes {
    const routes: CompilerTypes.ServeRoutes[] = [Compiler.compile(plugin)];
    _collectSelfRoutes(routes, plugin, '');
    return Compiler.merge(...routes);
  }

  function _collectSelfRoutes(
    routes: CompilerTypes.ServeRoutes[],
    plugin: Plugin,
    prefix: string
  ): void {
    const globalPrefix: string = prefix + plugin.prefix;
    for (const child of plugin.plugins) {
      const childRoutes: CompilerTypes.ServeRoutes = Compiler.compile(child);
      routes.push(_applyPrefix(childRoutes, globalPrefix));
      _collectSelfRoutes(routes, child, globalPrefix);
    }
  }

  function _applyPrefix(routes: CompilerTypes.ServeRoutes, prefix: string) {
    if (prefix === '') {
      return routes;
    }
    const result: CompilerTypes.ServeRoutes = {};
    for (const [path, handler] of Object.entries(routes)) {
      result[prefix + path] = handler;
    }
    return result;
  }
}
