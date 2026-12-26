import { Middleware, type MiddlewareTypes } from '~middleware/index';
import { PluginError } from './errors';
import type { GuardsTypes } from '~guards/types';
import type { UtilityTypes } from '~utility/types';
import type { PluginTypes } from './types';

export class Plugin {
  readonly #name: PluginTypes.Name;
  readonly #prefix: PluginTypes.Prefix;

  readonly #plugins: Map<PluginTypes.Name, Plugin> = new Map();
  readonly #middlewares: Map<MiddlewareTypes.Name, Middleware> = new Map();

  #status: PluginTypes.Status = 'pending';

  public constructor(init: PluginTypes.Init) {
    this.#name = init.name;
    this.#prefix = init.prefix;
  }

  public get name(): PluginTypes.Name {
    return this.#name;
  }

  public get prefix(): PluginTypes.Prefix {
    return this.#prefix;
  }

  public get status(): PluginTypes.Status {
    return this.#status;
  }

  public get view(): PluginTypes.View {
    return {
      name: this.#name,
      prefix: this.#prefix,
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
    this.#assertStatus('pending', 'use()');
    for (const middleware of middlewares) {
      this.#registerMiddleware(middleware);
    }
    return this;
  }

  public mount(...plugins: readonly Plugin[]): this {
    this.#assertStatus('pending', 'mount()');
    for (const plugin of plugins) {
      this.#registerPlugin(plugin);
    }
    return this;
  }

  public ready(): this {
    this.#assertStatus('pending', 'ready()');
    this.#status = 'ready';
    return this;
  }

  #assertStatus(expected: PluginTypes.Status, member: UtilityTypes.MembersOf<Plugin>): void {
    const actual: PluginTypes.Status = this.#status;
    if (actual === expected) {
      return;
    }
    const message = `"${this.#name}.${member}" expects ${expected}, got ${actual};`;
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

  #assertInstance(input: unknown, ExpectedClass: GuardsTypes.AnyConstructor): void {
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
