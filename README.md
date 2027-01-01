# **@nhankyjangchan/dumpling**

A small and predictable TypeScript backend web framework for Bun.

[![github repo](https://img.shields.io/badge/github-repo-blue?logo=github&style=for-the-badge)](https://github.com/nhankyjangchan/dumpling)
[![bun version](https://img.shields.io/badge/bun-%3E%3Dv1.5-yellow?logo=bun&style=for-the-badge)](https://bun.com/)
[![license](https://img.shields.io/npm/l/%40nhankyjangchan%2Fkoa-cors?style=for-the-badge&color=orange)](https://github.com/nhankyjangchan/dumpling/blob/main/LICENSE)

## ℹ️ **Warning!**

The package has not been published yet — it does not exist on NPM. You are only reading the README.md plug.

## 📦 **Installation**

```bash
$ bun add @nhankyjangchan/dumpling
```

## 🛠️ **Example**

```ts
import { Factory } from '@nhankyjangchan/dumpling';

const onGreeting = Factory.defineMiddleware({
  name: 'onGreeting@middleware',
  hook: 'onRequest',
  mode: 'sync',
  flow: 'halt',
  prefix: '/user',
  method: 'GET',
  handler: (rc) => {
    if (rc.request.headers.get('x-hello') === 'Hi!') {
      return rc.build({ status: 200, body: 'Hi!' });
    }
    rc.raise({ status: 400, body: 'Woops!' });
  }
});

const onError = Factory.defineMiddleware({
  name: 'onError@middleware',
  hook: 'onError',
  mode: 'sync',
  flow: 'halt',
  prefix: '/user',
  method: 'GET',
  handler: (rc) => {
    if (rc.error !== undefined) {
      return rc.build(rc.error.response);
    }
    rc.shouldBuild = true;
  }
});

const app = Factory.definePlugin({ name: 'api@plugin', prefix: '/api' })
  .use(onGreeting)
  .use(onError)
  .ready();

const routes = Factory.compileRoutes(app);

Bun.serve({
  routes
});
```

## ⚙️ **API reference**

```ts
export declare class CompilerError extends Error {
  constructor(message?: string, options?: ErrorOptions);
}

export declare class MiddlewareError extends Error {
  constructor(message?: string, options?: ErrorOptions);
}

declare namespace RequestContextTypes {
  interface Init {
    readonly app: Plugin;
    readonly server: Bun.Server<WebSocketData>;
    readonly request: Bun.BunRequest<string>;
  }

  interface ResponseInit extends globalThis.ResponseInit {
    readonly body?: Bun.BodyInit | null;
  }

  interface StateRegistry {}
  type State = StateRegistry;

  interface WebSocketRegistry {}
  type WebSocketData = WebSocketRegistry;
}

export declare class RequestContextError extends Error {
  constructor(init?: RequestContextTypes.ResponseInit);

  get response(): Response;
}

export declare class RequestContext {
  shouldBuild: boolean;
  caught?: unknown;

  constructor(init: RequestContextTypes.Init);

  get app(): Plugin;
  get server(): Bun.Server<RequestContextTypes.WebSocketData>;
  get request(): Bun.BunRequest<string>;
  get error(): RequestContextError | undefined;
  get state(): RequestContextTypes.State;
  set state(state: RequestContextTypes.State);

  is(type: Lowercase<string>): boolean;
  raise(init?: RequestContextTypes.ResponseInit): never;
  build(init?: RequestContextTypes.ResponseInit): Response | undefined;
}

declare namespace GuardsTypes {
  type AnyFunction = (...args: never[]) => unknown;
  type PlainObject = Record<PropertyKey, unknown>;
}

declare namespace UtilityTypes {
  type MaybeResponse = Response | undefined;
  type AnyConstructor = new (...args: never[]) => unknown;

  type ValidationRulesOf<Entity> = [keyof Entity, RegExp][];

  type MembersOf<Instance extends object> = {
    [Member in keyof Instance & string]: Instance[Member] extends GuardsTypes.AnyFunction
      ? `${Member}()`
      : Member;
  }[keyof Instance & string];
}

declare namespace MiddlewareTypes {
  export type Init =
    | InitVariant<'async', 'halt'>
    | InitVariant<'async', 'pass'>
    | InitVariant<'sync', 'halt'>
    | InitVariant<'sync', 'pass'>;

  interface InitVariant<SelectedMode extends Mode, SelectedFlow extends Flow> extends CommonInit {
    readonly mode: SelectedMode;
    readonly flow: SelectedFlow;
    readonly handler: InitHandler<HandlerReturn<SelectedMode, SelectedFlow>>;
  }

  interface CommonInit {
    readonly name: Name;
    readonly hook: Hook;
    readonly prefix: Prefix;
    readonly method: Method;
  }

  type HandlerReturn<
    SelectedMode extends Mode,
    SelectedFlow extends Flow
  > = SelectedMode extends 'async'
    ? SelectedFlow extends 'halt'
      ? Promise<UtilityTypes.MaybeResponse>
      : Promise<undefined>
    : SelectedFlow extends 'halt'
      ? UtilityTypes.MaybeResponse
      : undefined;

  export type Name = `${string}@middleware`;
  export type Hook = 'onRequest' | 'onResponse' | 'onError';
  export type Mode = 'async' | 'sync';
  export type Flow = 'halt' | 'pass';

  export type Prefix = `/${string}`;
  export type Method = 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH' | 'HEAD' | 'OPTIONS' | 'ALL';

  export type Handler = InitHandler<
    UtilityTypes.MaybeResponse | Promise<UtilityTypes.MaybeResponse>
  >;

  type InitHandler<Out> = (rc: RequestContext) => Out;
}

export declare class Middleware {
  constructor(init: MiddlewareTypes.Init);

  get name(): MiddlewareTypes.Name;
  get hook(): MiddlewareTypes.Hook;
  get mode(): MiddlewareTypes.Mode;
  get flow(): MiddlewareTypes.Flow;
  get prefix(): MiddlewareTypes.Prefix;
  get method(): MiddlewareTypes.Method;
  get handler(): MiddlewareTypes.Handler;
}

export declare namespace MiddlewareValidator {
  function assertInstance(input: unknown): asserts input is Middleware;
  function assertInit(input: unknown): asserts input is MiddlewareTypes.Init;
}

declare namespace PluginTypes {
  interface View extends Init {
    readonly status: Status;
    readonly plugins: IterableIterator<Plugin>;
    readonly middlewares: IterableIterator<Middleware>;
  }

  interface Init {
    readonly name: Name;
    readonly prefix: Prefix;
  }

  type Name = `${string}@plugin`;
  type Prefix = `/${string}`;
  type Status = 'pending' | 'ready' | 'failed';
}

export declare class Plugin {
  constructor(init: PluginTypes.Init);

  get name(): PluginTypes.Name;
  get prefix(): PluginTypes.Prefix;
  get status(): PluginTypes.Status;
  get view(): PluginTypes.View;
  get plugins(): IterableIterator<Plugin>;
  get middlewares(): IterableIterator<Middleware>;

  use(...middlewares: readonly Middleware[]): this;
  mount(...plugins: readonly Plugin[]): this;
  ready(): this;
}

declare namespace CompilerTypes {
  type ServeRoutes = Record<string, RouteObject | RouteHandler>;
  type RouteObject = Partial<Record<AllowedHandlerMethod, RouteHandler>>;
  type RouteHandler = (
    request: Bun.BunRequest,
    server: Bun.Server<RequestContextTypes.WebSocketData>
  ) => UtilityTypes.MaybeResponse | Promise<UtilityTypes.MaybeResponse>;
  type AllowedHandlerMethod = Exclude<MiddlewareTypes.Method, 'ALL'>;
}

export declare namespace Compiler {
  function merge(...serveRoutes: readonly CompilerTypes.ServeRoutes[]): CompilerTypes.ServeRoutes;
  function compile(plugin: Plugin): CompilerTypes.ServeRoutes;
}

export declare namespace CompilerValidator {
  function assertServeRoutes(input: unknown): asserts input is CompilerTypes.ServeRoutes;
}

export declare class PluginError extends Error {
  constructor(message?: string, options?: ErrorOptions);
}

export declare namespace PluginValidator {
  function assertInstance(input: unknown): asserts input is Plugin;
  function assertInit(input: unknown): asserts input is PluginTypes.Init;
}

declare namespace FactoryTypes {
  type Attempt<Output> =
    | {
        readonly ok: true;
        readonly output: Output;
      }
    | {
        readonly ok: false;
        readonly caught: unknown;
      };
}

export declare namespace Factory {
  function defineMiddleware(init: MiddlewareTypes.Init): Middleware;
  function assertMiddleware(input: unknown): asserts input is Middleware;
  function assertMiddlewareInit(input: unknown): asserts input is MiddlewareTypes.Init;
  function isMiddleware(input: unknown): input is Middleware;
  function isMiddlewareInit(input: unknown): input is MiddlewareTypes.Init;

  function definePlugin(init: PluginTypes.Init): Plugin;
  function assertPlugin(input: unknown): asserts input is Plugin;
  function assertPluginInit(input: unknown): asserts input is PluginTypes.Init;
  function isPlugin(input: unknown): input is Plugin;
  function isPluginInit(input: unknown): input is PluginTypes.Init;

  function attempt<Output>(fn: () => Output): FactoryTypes.Attempt<Output>;

  function mergeRoutes(...routes: CompilerTypes.ServeRoutes[]): CompilerTypes.ServeRoutes;
  function compileRoutes(plugin: Plugin): CompilerTypes.ServeRoutes;

  function routeHandlerToString(
    routes: CompilerTypes.ServeRoutes,
    path: string,
    method?: CompilerTypes.AllowedHandlerMethod
  ): string;
}
```

## 📋 **Releases**

[CHANGELOG](./CHANGELOG.md)

## 📄 **Docs**

[DOCUMENTATION](https://github.com/nhankyjangchan/dumpling/tree/main/docs)

## 🪪 **License**

[MIT](./LICENSE)
