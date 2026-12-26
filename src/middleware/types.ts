import type { RequestContext } from '~request-context/module';
import type { UtilityTypes } from '~utility/types';

export namespace MiddlewareTypes {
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
