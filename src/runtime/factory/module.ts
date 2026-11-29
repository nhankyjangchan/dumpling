import { Middleware, MiddlewareValidator, type MiddlewareTypes } from '~entities/middleware';
import { Plugin, PluginValidator, type PluginTypes } from '~entities/plugin';
import { Compiler, type CompilerTypes } from '~internal/compiler';
import type { FactoryTypes } from './types';

export namespace Factory {
  export function defineMiddleware(init: MiddlewareTypes.Init): Middleware {
    MiddlewareValidator.assertInit(init);
    return new Middleware(init);
  }

  export function assertMiddleware(input: unknown): void {
    MiddlewareValidator.assertInstance(input);
  }

  export function assertMiddlewareInit(input: unknown): void {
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

  export function assertPlugin(input: unknown): void {
    PluginValidator.assertInstance(input);
  }

  export function assertPluginInit(input: unknown): void {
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

  export function mergeRoutes(...routes: CompilerTypes.ServeRoutes[]): CompilerTypes.ServeRoutes {
    return Compiler.merge(...routes);
  }

  export function compileRoutes(plugin: Plugin): CompilerTypes.ServeRoutes {
    const routes: CompilerTypes.ServeRoutes[] = [Compiler.compile(plugin)];
    _collectSelfRoutes(routes, plugin);
    return Compiler.merge(...routes);
  }

  function _collectSelfRoutes(routes: CompilerTypes.ServeRoutes[], plugin: Plugin): void {
    for (const child of plugin.plugins) {
      if (child.scope === 'self') {
        routes.push(Compiler.compile(child));
      }
      _collectSelfRoutes(routes, child);
    }
  }
}
