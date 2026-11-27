import { Middleware, type MiddlewareTypes } from '~entities/middleware';
import { PluginError } from './errors';
import type { SharedTypes } from '~internal/shared/types';
import type { PluginTypes } from './types';

export class Plugin {
  readonly #name: PluginTypes.Name;
  readonly #scope: PluginTypes.Scope;

  readonly #plugins: Map<PluginTypes.Name, Plugin>;
  readonly #middlewares: Map<MiddlewareTypes.Name, Middleware>;

  #status: PluginTypes.Status = 'pending';

  public constructor(init: PluginTypes.Init) {
    this.#name = init.name;
    this.#scope = init.scope;
    this.#plugins = new Map();
    this.#middlewares = new Map();
  }

  public get name(): PluginTypes.Name {
    return this.#name;
  }

  public get scope(): PluginTypes.Scope {
    return this.#scope;
  }

  public get status(): PluginTypes.Status {
    return this.#status;
  }

  public get view(): PluginTypes.View {
    return {
      name: this.#name,
      scope: this.#scope,
      status: this.#status,
      plugins: this.#plugins.values(),
      middlewares: this.#middlewares.values()
    };
  }

  public get plugins(): IterableIterator<Plugin> {
    this.#assertStatus('ready', 'plugins');
    return this.#plugins.values();
  }

  public get middlewares(): IterableIterator<Middleware> {
    this.#assertStatus('ready', 'middlewares');
    return this.#middlewares.values();
  }

  public use(...middlewares: readonly Middleware[]): this {
    this.#assertStatus('pending', 'use');
    for (const middleware of middlewares) {
      this.#registerMiddleware(middleware);
    }
    return this;
  }

  public mount(...plugins: readonly Plugin[]): this {
    this.#assertStatus('pending', 'mount');
    for (const plugin of plugins) {
      this.#registerPlugin(plugin);
    }
    return this;
  }

  public ready(): this {
    this.#assertStatus('pending', 'ready');
    for (const plugin of this.#plugins.values()) {
      if (plugin.scope === 'global') {
        this.use(...plugin.middlewares);
      }
    }
    this.#status = 'ready';
    return this;
  }

  #assertStatus(expected: PluginTypes.Status, access: keyof Plugin): void {
    const actual: PluginTypes.Status = this.#status;
    if (actual === expected) {
      return;
    }
    const message = `"${this.#name}.${access}" expects ${expected}, got ${actual};`;
    throw new PluginError(message);
  }

  #registerMiddleware(middleware: Middleware): void {
    this.#assertInstance(middleware, Middleware);
    const name: MiddlewareTypes.Name = middleware.name;
    if (this.#middlewares.has(name)) {
      const error = new PluginError(`"${name}" already registered;`);
      this.#failWith(error);
    }
    this.#middlewares.set(name, middleware);
  }

  #registerPlugin(plugin: Plugin): void {
    this.#assertInstance(plugin, Plugin);
    const name: PluginTypes.Name = plugin.name;
    if (plugin.status !== 'ready') {
      const error = new PluginError(`Cannot mount "${name}", it's ${plugin.status};`);
      this.#failWith(error);
    }
    if (this.#plugins.has(name)) {
      const error = new PluginError(`"${name}" already registered;`);
      this.#failWith(error);
    }
    this.#plugins.set(name, plugin);
  }

  #assertInstance(input: unknown, ExpectedClass: SharedTypes.AnyConstructor): void {
    if (input instanceof ExpectedClass) {
      return;
    }
    const error = new PluginError(`Expected ${ExpectedClass.name} instance;`);
    this.#failWith(error);
  }

  #failWith(error: Error): never {
    this.#status = 'failed';
    throw error;
  }
}
