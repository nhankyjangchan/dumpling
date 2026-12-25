import type { Middleware } from '~middleware/module';
import type { Plugin } from './module';

export namespace PluginTypes {
  export interface View extends Init {
    readonly status: Status;
    readonly plugins: IterableIterator<Plugin>;
    readonly middlewares: IterableIterator<Middleware>;
  }

  export interface Init {
    readonly name: Name;
    readonly prefix: Prefix;
  }

  export type Name = `${string}@plugin`;
  export type Prefix = `/${string}`;
  export type Status = 'pending' | 'ready' | 'failed';
}
