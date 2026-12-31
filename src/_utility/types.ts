import type { GuardsTypes } from '~guards/types';

export namespace UtilityTypes {
  export type MaybeResponse = Response | undefined;
  export type AnyConstructor = new (...args: never[]) => unknown;

  export type ValidationRulesOf<Entity> = [keyof Entity, RegExp][];

  export type MembersOf<Instance extends object> = {
    [Member in keyof Instance & string]: Instance[Member] extends GuardsTypes.AnyFunction
      ? `${Member}()`
      : Member;
  }[keyof Instance & string];
}
