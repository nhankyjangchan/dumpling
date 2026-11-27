import type { Middleware } from '~entities/middleware/module';
import type { Plugin } from './module';

export namespace PluginTypes {
  export interface View extends Init {
    readonly status: Status;
    readonly plugins: IterableIterator<Plugin>;
    readonly middlewares: IterableIterator<Middleware>;
  }

  export interface Init {
    readonly name: Name;
    readonly scope: Scope;
  }

  export type Name = `${string}@plugin`;
  export type Scope = 'self' | 'global';
  export type Status = 'pending' | 'ready' | 'failed';
}
